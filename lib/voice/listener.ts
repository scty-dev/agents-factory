'use client'

type SpeechRecognitionLike = {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives?: number
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  onstart: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionEventLike = {
  resultIndex: number
  results: ArrayLike<{
    isFinal: boolean
    0: { transcript: string }
  }>
}

declare global {
  interface Window {
    webkitSpeechRecognition?: new () => SpeechRecognitionLike
    SpeechRecognition?: new () => SpeechRecognitionLike
  }
}

export function speechSupported(): boolean {
  if (typeof window === 'undefined') return false
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
}

export type VoiceMode = 'off' | 'wake' | 'listen'

/** Silence after last speech before committing the utterance (ChatGPT-like). */
const COMMIT_SILENCE_MS = 2200
/** Delay before restarting recognition after Jarvis finishes speaking. */
const RESUME_AFTER_SPEAK_MS = 280

function createRecognition(): SpeechRecognitionLike | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Ctor) return null
  const recognition = new Ctor()
  recognition.continuous = true
  recognition.interimResults = true
  recognition.maxAlternatives = 1
  recognition.lang = 'en-US'
  return recognition
}

// note: lang applied in JarvisVoice.ensureRecognition via setLang

/**
 * Persistent voice session (Gemini / ChatGPT style):
 * - one getUserMedia grant held for the whole session
 * - recognition kept alive and soft-restarted
 * - while Jarvis talks, results are ignored (no stop/start thrash)
 */
export class JarvisVoice {
  private recognition: SpeechRecognitionLike | null = null
  private holdStream: MediaStream | null = null
  private mode: VoiceMode = 'off'
  /** Soft mute: keep session, ignore transcripts (during TTS). */
  private muted = false
  private running = false
  private starting = false
  private destroyed = false

  private onWake?: () => void
  private onPartial?: (finalText: string, interim: string) => void
  private onCommit?: (text: string) => void
  private onStatus?: (status: { mode: VoiceMode; muted: boolean; listening: boolean }) => void

  private finalBuffer = ''
  private interimBuffer = ''
  private silenceTimer: ReturnType<typeof setTimeout> | null = null
  private resumeTimer: ReturnType<typeof setTimeout> | null = null
  private restartTimer: ReturnType<typeof setTimeout> | null = null
  private lang = 'en-US'

  setLang(lang: string) {
    this.lang = lang || 'en-US'
    if (this.recognition) {
      this.recognition.lang = this.lang
    }
  }

  /** Hold mic permission open so the browser doesn't re-prompt. */
  async warmMic(): Promise<boolean> {
    if (this.holdStream) return true
    try {
      this.holdStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      })
      return true
    } catch {
      return false
    }
  }

  onListeningStatus(
    cb: (status: { mode: VoiceMode; muted: boolean; listening: boolean }) => void,
  ) {
    this.onStatus = cb
    this.emitStatus()
    return () => {
      if (this.onStatus === cb) this.onStatus = undefined
    }
  }

  /** Always-on wake word while idle. */
  async startWake(onWake: () => void) {
    this.onWake = onWake
    this.mode = 'wake'
    this.muted = false
    this.finalBuffer = ''
    this.interimBuffer = ''
    this.clearSilence()
    await this.warmMic()
    this.ensureRecognition()
    this.emitStatus()
  }

  /** Capture the user's request until a natural pause. */
  async startListening(
    onPartial: (finalText: string, interim: string) => void,
    onCommit: (text: string) => void,
  ) {
    this.onPartial = onPartial
    this.onCommit = onCommit
    this.mode = 'listen'
    this.muted = false
    this.finalBuffer = ''
    this.interimBuffer = ''
    this.clearSilence()
    await this.warmMic()
    this.ensureRecognition()
    this.emitStatus()
  }

  /** Ignore mic while Jarvis speaks — keep permission + session warm. */
  muteWhileSpeaking() {
    this.muted = true
    this.clearSilence()
    this.clearResume()
    // Soft-stop recognition so TTS isn't transcribed, but keep holdStream.
    this.softStop()
    this.emitStatus()
  }

  /** Resume listening after Jarvis finishes speaking. */
  unmuteAfterSpeaking() {
    this.muted = false
    this.clearResume()
    this.resumeTimer = setTimeout(() => {
      if (this.destroyed || this.muted) return
      if (this.mode === 'wake' || this.mode === 'listen') {
        this.ensureRecognition()
      }
      this.emitStatus()
    }, RESUME_AFTER_SPEAK_MS)
  }

  /** Force-commit current buffer (e.g. user pressed Build). */
  commitNow() {
    this.clearSilence()
    const text = this.compose().trim()
    this.finalBuffer = ''
    this.interimBuffer = ''
    if (text && this.mode === 'listen') {
      this.onCommit?.(text)
    }
  }

  stopListening() {
    this.mode = 'off'
    this.onPartial = undefined
    this.onCommit = undefined
    this.finalBuffer = ''
    this.interimBuffer = ''
    this.clearSilence()
    this.softStop()
    this.emitStatus()
  }

  destroy() {
    this.destroyed = true
    this.mode = 'off'
    this.clearSilence()
    this.clearResume()
    this.clearRestart()
    try {
      this.recognition?.abort()
    } catch {
      // ignore
    }
    this.recognition = null
    this.running = false
    this.starting = false
    if (this.holdStream) {
      this.holdStream.getTracks().forEach((t) => t.stop())
      this.holdStream = null
    }
    this.emitStatus()
  }

  private compose() {
    return `${this.finalBuffer} ${this.interimBuffer}`.replace(/\s+/g, ' ').trim()
  }

  private emitStatus() {
    this.onStatus?.({
      mode: this.mode,
      muted: this.muted,
      listening: this.running && !this.muted && this.mode !== 'off',
    })
  }

  private clearSilence() {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer)
      this.silenceTimer = null
    }
  }

  private clearResume() {
    if (this.resumeTimer) {
      clearTimeout(this.resumeTimer)
      this.resumeTimer = null
    }
  }

  private clearRestart() {
    if (this.restartTimer) {
      clearTimeout(this.restartTimer)
      this.restartTimer = null
    }
  }

  private armCommit() {
    this.clearSilence()
    this.silenceTimer = setTimeout(() => {
      if (this.mode !== 'listen' || this.muted) return
      const text = this.compose()
      if (!text) return
      this.finalBuffer = ''
      this.interimBuffer = ''
      this.onCommit?.(text)
    }, COMMIT_SILENCE_MS)
  }

  private softStop() {
    this.clearRestart()
    try {
      this.recognition?.stop()
    } catch {
      // ignore
    }
    this.running = false
    this.starting = false
  }

  private ensureRecognition() {
    if (this.destroyed || this.muted || this.mode === 'off') return

    if (!this.recognition) {
      this.recognition = createRecognition()
      if (!this.recognition) return
      this.recognition.lang = this.lang

      this.recognition.onstart = () => {
        this.running = true
        this.starting = false
        this.emitStatus()
      }

      this.recognition.onresult = (event) => this.handleResult(event)

      this.recognition.onerror = (event) => {
        this.running = false
        this.starting = false
        // Benign — just keep the session alive
        if (
          event.error === 'no-speech' ||
          event.error === 'aborted' ||
          event.error === 'network'
        ) {
          this.scheduleRestart(150)
          return
        }
        if (event.error === 'not-allowed') {
          this.mode = 'off'
          this.emitStatus()
        }
      }

      this.recognition.onend = () => {
        this.running = false
        this.starting = false
        this.emitStatus()
        if (!this.destroyed && !this.muted && this.mode !== 'off') {
          this.scheduleRestart(120)
        }
      }
    }

    this.start()
  }

  private scheduleRestart(delayMs: number) {
    this.clearRestart()
    this.restartTimer = setTimeout(() => {
      if (this.destroyed || this.muted || this.mode === 'off') return
      this.start()
    }, delayMs)
  }

  private start() {
    if (!this.recognition || this.running || this.starting || this.muted || this.mode === 'off') {
      return
    }
    this.starting = true
    try {
      this.recognition.start()
    } catch {
      // InvalidStateError when already started — treat as running
      this.starting = false
      this.running = true
    }
  }

  private handleResult(event: SpeechRecognitionEventLike) {
    if (this.muted || this.mode === 'off') return

    let interim = ''
    let finalChunk = ''
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i]
      const text = result[0].transcript
      if (result.isFinal) finalChunk += text
      else interim += text
    }

    if (this.mode === 'wake') {
      const haystack = `${finalChunk} ${interim}`.toLowerCase()
      if (/\bjarvis\b/.test(haystack)) {
        this.mode = 'off'
        this.clearSilence()
        this.onWake?.()
        this.emitStatus()
      }
      return
    }

    if (this.mode === 'listen') {
      if (finalChunk) {
        this.finalBuffer = `${this.finalBuffer} ${finalChunk}`.replace(/\s+/g, ' ').trim()
      }
      this.interimBuffer = interim.trim()
      this.onPartial?.(this.finalBuffer, this.interimBuffer)
      // Commit after a natural pause once we have any speech
      if (this.finalBuffer || this.interimBuffer) {
        this.armCommit()
      }
    }
  }
}
