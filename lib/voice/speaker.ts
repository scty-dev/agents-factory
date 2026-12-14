'use client'

import { getApiBase } from './config'

export type AmplitudeListener = (level: number) => void
export type SpeakingListener = (speaking: boolean) => void

type QueueItem = {
  text: string
  cacheKey?: string
  resolve: () => void
  reject: (err: Error) => void
  prefetch?: Promise<AudioBuffer | null>
}

const CHUNK_TARGET = 220
const FIRST_CHUNK_TARGET = 110

/** Group sentences into chunks; keep the first chunk short so TTS can start sooner. */
export function splitSpeakChunks(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (!cleaned) return []
  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((p) => p.trim())
    .filter(Boolean)
  if (!sentences.length) return [cleaned]

  const chunks: string[] = []
  let current = ''
  let first = true
  const target = () => (first ? FIRST_CHUNK_TARGET : CHUNK_TARGET)

  for (const sentence of sentences) {
    const next = current ? `${current} ${sentence}` : sentence
    if (current && next.length > target()) {
      chunks.push(current)
      first = false
      current = sentence
    } else {
      current = next
    }
  }
  if (current) chunks.push(current)
  return chunks
}

/** @deprecated use splitSpeakChunks */
export function splitSentences(text: string): string[] {
  return splitSpeakChunks(text)
}

export class JarvisSpeaker {
  private queue: QueueItem[] = []
  private playing = false
  private ctx: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private fxEnabled = true
  private voice = 'am_michael'
  private ampListeners = new Set<AmplitudeListener>()
  private speakListeners = new Set<SpeakingListener>()
  private raf = 0
  private aborted = false
  private impulse: AudioBuffer | null = null
  private warmed = false
  private inFlight = new Map<string, Promise<AudioBuffer>>()

  setFxEnabled(enabled: boolean) {
    this.fxEnabled = enabled
  }

  setVoice(voice: string) {
    this.voice = voice
  }

  onAmplitude(listener: AmplitudeListener) {
    this.ampListeners.add(listener)
    return () => this.ampListeners.delete(listener)
  }

  onSpeaking(listener: SpeakingListener) {
    this.speakListeners.add(listener)
    return () => this.speakListeners.delete(listener)
  }

  /** Warm AudioContext + TTS path so the first real line starts faster. */
  async warm() {
    try {
      const ctx = this.ensureContext()
      if (ctx.state === 'suspended') await ctx.resume()
      if (this.warmed) return
      this.warmed = true
      // Tiny request to open TCP/TLS to agents → Kokoro; discard audio.
      void this.fetchAudio('Ready.').catch(() => undefined)
    } catch {
      // ignore
    }
  }

  async say(text: string, opts?: { cacheKey?: string }): Promise<void> {
    if (!text.trim()) return

    const ctx = this.ensureContext()
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume()
      } catch {
        // ignore
      }
    }

    if (opts?.cacheKey) {
      await new Promise<void>((resolve, reject) => {
        this.queue.push({
          text,
          cacheKey: opts.cacheKey,
          prefetch: this.fetchAudio(text, opts.cacheKey).catch(() => null),
          resolve,
          reject,
        })
        void this.pump()
      })
      return
    }

    const chunks = splitSpeakChunks(text)
    if (!chunks.length) return

    // Prefetch every chunk immediately (Kokoro handles short parallel requests well enough)
    const items: QueueItem[] = chunks.map((chunk) => ({
      text: chunk,
      prefetch: this.fetchAudio(chunk).catch(() => null),
      resolve: () => undefined,
      reject: () => undefined,
    }))

    const waiters = items.map(
      (item) =>
        new Promise<void>((resolve, reject) => {
          item.resolve = resolve
          item.reject = reject
        }),
    )

    for (const item of items) this.queue.push(item)
    void this.pump()
    await Promise.all(waiters)
  }

  stop() {
    this.aborted = true
    this.queue.splice(0).forEach((item) => item.resolve())
    this.inFlight.clear()
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined)
      this.ctx = null
      this.analyser = null
      this.impulse = null
    }
    this.setSpeaking(false)
    this.playing = false
    this.aborted = false
    this.warmed = false
  }

  private setSpeaking(speaking: boolean) {
    this.speakListeners.forEach((l) => l(speaking))
  }

  private ensureContext() {
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioContext()
      this.analyser = this.ctx.createAnalyser()
      this.analyser.fftSize = 256
      this.impulse = null
    }
    return this.ctx
  }

  private startAmpLoop() {
    if (!this.analyser) return
    const data = new Uint8Array(this.analyser.frequencyBinCount)
    const tick = () => {
      if (!this.analyser) return
      this.analyser.getByteTimeDomainData(data)
      let sum = 0
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128
        sum += v * v
      }
      const level = Math.min(1, Math.sqrt(sum / data.length) * 4)
      this.ampListeners.forEach((l) => l(level))
      this.raf = requestAnimationFrame(tick)
    }
    cancelAnimationFrame(this.raf)
    this.raf = requestAnimationFrame(tick)
  }

  private async pump() {
    if (this.playing) return
    this.playing = true
    this.setSpeaking(true)
    this.startAmpLoop()

    while (this.queue.length && !this.aborted) {
      const item = this.queue.shift()!
      try {
        await this.playItem(item)
        item.resolve()
      } catch (err) {
        item.reject(err instanceof Error ? err : new Error(String(err)))
      }
    }

    cancelAnimationFrame(this.raf)
    this.ampListeners.forEach((l) => l(0))
    this.setSpeaking(false)
    this.playing = false
  }

  private async playItem(item: QueueItem) {
    let buffer: AudioBuffer
    if (item.prefetch) {
      const prefetched = await item.prefetch
      buffer =
        prefetched && prefetched.length
          ? prefetched
          : await this.fetchAudio(item.text, item.cacheKey)
    } else {
      buffer = await this.fetchAudio(item.text, item.cacheKey)
    }

    const ctx = this.ensureContext()
    if (ctx.state === 'suspended') await ctx.resume()

    const source = ctx.createBufferSource()
    source.buffer = buffer

    let node: AudioNode = source
    if (this.fxEnabled) {
      const filter = ctx.createBiquadFilter()
      filter.type = 'highshelf'
      filter.frequency.value = 2800
      filter.gain.value = 1.2

      const wet = ctx.createGain()
      wet.gain.value = 0.04
      const dry = ctx.createGain()
      dry.gain.value = 0.98

      const convolver = ctx.createConvolver()
      convolver.buffer = this.getImpulse(ctx)

      node.connect(filter)
      filter.connect(dry)
      filter.connect(convolver)
      convolver.connect(wet)
      const merge = ctx.createGain()
      dry.connect(merge)
      wet.connect(merge)
      node = merge
    }

    if (this.analyser) node.connect(this.analyser)
    node.connect(ctx.destination)

    const durationMs = Math.ceil((buffer.duration || 0.5) * 1000) + 40
    await new Promise<void>((resolve) => {
      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        resolve()
      }
      const timer = window.setTimeout(done, durationMs)
      source.onended = done
      try {
        source.start()
      } catch {
        done()
      }
    })
  }

  private getImpulse(ctx: AudioContext) {
    if (this.impulse && this.impulse.sampleRate === ctx.sampleRate) return this.impulse
    const duration = 0.06
    const decay = 2.4
    const rate = ctx.sampleRate
    const length = Math.floor(rate * duration)
    const impulse = ctx.createBuffer(2, length, rate)
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch)
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay)
      }
    }
    this.impulse = impulse
    return impulse
  }

  private async fetchAudio(text: string, cacheKey?: string): Promise<AudioBuffer> {
    const key = cacheKey ? `cache:${cacheKey}` : `tts:${this.voice}:${text}`
    const existing = this.inFlight.get(key)
    if (existing) return existing

    const job = this.fetchAudioUncached(text, cacheKey).finally(() => {
      this.inFlight.delete(key)
    })
    this.inFlight.set(key, job)
    return job
  }

  private async fetchAudioUncached(text: string, cacheKey?: string): Promise<AudioBuffer> {
    const ctx = this.ensureContext()

    if (cacheKey) {
      try {
        const local = await fetch(`/voice/${cacheKey}.mp3`, { cache: 'force-cache' })
        if (local.ok) {
          const arr = await local.arrayBuffer()
          return ctx.decodeAudioData(arr.slice(0))
        }
      } catch {
        // continue
      }
    }

    const apiBase = getApiBase()
    try {
      const res = await fetch(`${apiBase}/jarvis/speak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: this.voice }),
      })
      const type = res.headers.get('content-type') || ''
      if (res.ok && type.includes('audio')) {
        try {
          const { useJarvisStore } = await import('../store')
          useJarvisStore.getState().setVoiceProvider('kokoro')
        } catch {
          // ignore
        }
        const arr = await res.arrayBuffer()
        return ctx.decodeAudioData(arr.slice(0))
      }
    } catch {
      // browser fallback
    }

    try {
      const { useJarvisStore } = await import('../store')
      useJarvisStore.getState().setVoiceProvider('browser')
    } catch {
      // ignore
    }
    return this.synthesizeBrowser(text)
  }

  private async synthesizeBrowser(text: string): Promise<AudioBuffer> {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      await new Promise<void>((resolve) => {
        const utter = new SpeechSynthesisUtterance(text)
        utter.lang = 'en-US'
        utter.rate = 1.08
        utter.pitch = 0.98
        const voices = window.speechSynthesis.getVoices()
        const preferred =
          voices.find((v) => /en-us|american/i.test(`${v.name} ${v.lang}`)) ||
          voices.find((v) => /en/i.test(v.lang))
        if (preferred) utter.voice = preferred
        const done = () => {
          clearTimeout(timer)
          resolve()
        }
        const timer = window.setTimeout(done, Math.min(10_000, 600 + text.length * 35))
        utter.onend = done
        utter.onerror = done
        try {
          window.speechSynthesis.cancel()
          window.speechSynthesis.speak(utter)
        } catch {
          done()
        }
      })
    }
    const ctx = this.ensureContext()
    return ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate)
  }
}

let speakerSingleton: JarvisSpeaker | null = null

export function getSpeaker() {
  if (!speakerSingleton) speakerSingleton = new JarvisSpeaker()
  return speakerSingleton
}

export async function speakText(text: string, _apiBase?: string, opts?: { cacheKey?: string }) {
  return getSpeaker().say(text, opts)
}
