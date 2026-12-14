'use client'

import { getApiBase } from './voice/config'

export type ServiceHealth = {
  agentsMs: number | null
  kokoroMs: number | null
  modelConfigured: boolean
  dockerAvailable: boolean
  voiceConfigured: boolean
  at: number
}

export type TelemetrySnapshot = {
  health: ServiceHealth
  micHistory: number[]
  voiceHistory: number[]
  log: string[]
}

type Listener = (snap: TelemetrySnapshot) => void

const micHistory: number[] = Array(48).fill(0)
const voiceHistory: number[] = Array(48).fill(0)
const log: string[] = []
let health: ServiceHealth = {
  agentsMs: null,
  kokoroMs: null,
  modelConfigured: false,
  dockerAvailable: false,
  voiceConfigured: false,
  at: 0,
}
const listeners = new Set<Listener>()
let pollTimer: ReturnType<typeof setInterval> | null = null
let started = false

function emit() {
  const snap = { health, micHistory: [...micHistory], voiceHistory: [...voiceHistory], log: [...log] }
  listeners.forEach((l) => l(snap))
}

function push(arr: number[], v: number) {
  arr.push(v)
  if (arr.length > 48) arr.shift()
}

export function pushMicLevel(level: number) {
  push(micHistory, Math.max(0, Math.min(1, level)))
}

export function pushVoiceLevel(level: number) {
  push(voiceHistory, Math.max(0, Math.min(1, level)))
}

export function pushLog(line: string) {
  log.push(`${new Date().toLocaleTimeString()} · ${line}`)
  if (log.length > 40) log.shift()
  emit()
}

async function ping(url: string): Promise<number | null> {
  const t0 = performance.now()
  try {
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(2500) })
    if (!res.ok) return null
    return Math.round(performance.now() - t0)
  } catch {
    return null
  }
}

export async function pollHealth() {
  const base = getApiBase()
  const agentsMs = await ping(`${base}/jarvis/status`)
  let status: {
    modelConfigured?: boolean
    dockerAvailable?: boolean
    voiceConfigured?: boolean
  } = {}
  try {
    if (agentsMs != null) {
      const res = await fetch(`${base}/jarvis/status`, { cache: 'no-store' })
      if (res.ok) status = await res.json()
    }
  } catch {
    // ignore
  }

  // Kokoro via agents speak is heavy; probe status voiceConfigured as proxy + optional direct
  const kokoroUrl = typeof window !== 'undefined'
    ? (process.env.NEXT_PUBLIC_KOKORO_URL || 'http://localhost:8880')
    : 'http://localhost:8880'
  const kokoroMs = await ping(`${kokoroUrl}/health`)

  health = {
    agentsMs,
    kokoroMs,
    modelConfigured: Boolean(status.modelConfigured),
    dockerAvailable: Boolean(status.dockerAvailable),
    voiceConfigured: Boolean(status.voiceConfigured) || kokoroMs != null,
    at: Date.now(),
  }
  emit()
  return health
}

export function startTelemetry() {
  if (started || typeof window === 'undefined') return
  started = true
  void pollHealth()
  pollTimer = setInterval(() => void pollHealth(), 8000)
  pushLog('Telemetry online')
}

export function stopTelemetry() {
  if (pollTimer) clearInterval(pollTimer)
  pollTimer = null
  started = false
}

export function subscribeTelemetry(listener: Listener): () => void {
  listeners.add(listener)
  listener({ health, micHistory: [...micHistory], voiceHistory: [...voiceHistory], log: [...log] })
  return () => {
    listeners.delete(listener)
  }
}

export function getTelemetrySnapshot(): TelemetrySnapshot {
  return { health, micHistory: [...micHistory], voiceHistory: [...voiceHistory], log: [...log] }
}
