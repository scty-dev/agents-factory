'use client'

import type { JarvisEvent, MissionRequest } from '../types'
import { getApiBase } from '../voice'

export async function fetchStatus() {
  const base = getApiBase()
  const res = await fetch(`${base}/jarvis/status`, { cache: 'no-store' })
  if (!res.ok) throw new Error('status failed')
  return res.json() as Promise<{
    live: boolean
    modelConfigured: boolean
    dockerAvailable: boolean
    voiceConfigured: boolean
    model?: string
    local?: { reachable?: boolean; models?: string[]; error?: string } | null
  }>
}

export async function runLiveMission(
  request: MissionRequest,
  onEvent: (event: JarvisEvent) => void,
  signal?: AbortSignal,
) {
  const base = getApiBase()
  const res = await fetch(`${base}/jarvis/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal,
  })
  if (!res.ok || !res.body) {
    throw new Error(`Mission failed (${res.status})`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split('\n\n')
    buffer = parts.pop() || ''
    for (const part of parts) {
      const line = part
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l.startsWith('data:'))
      if (!line) continue
      const payload = line.slice(5).trim()
      if (payload === '[DONE]') return
      try {
        onEvent(JSON.parse(payload) as JarvisEvent)
      } catch {
        // ignore malformed
      }
    }
  }
}

export async function fetchMissions() {
  const base = getApiBase()
  const res = await fetch(`${base}/jarvis/missions`, { cache: 'no-store' })
  if (!res.ok) throw new Error('missions failed')
  return res.json() as Promise<{ missions: Array<{ id: string; brief: string }> }>
}

export async function fetchMissionEvents(id: string) {
  const base = getApiBase()
  const res = await fetch(`${base}/jarvis/missions/${id}`, { cache: 'no-store' })
  if (!res.ok) throw new Error('mission events failed')
  return res.json() as Promise<{ id: string; events: JarvisEvent[] }>
}

export type ChatMessage = { role: 'user' | 'assistant'; content: string }

export type ChatReply = {
  reply: string
  done: boolean
  brief?: string
}

export async function sendChat(
  messages: ChatMessage[],
  opts?: {
    presenterName?: string
    forceDone?: boolean
    mode?: 'build' | 'revision'
    appTitle?: string
    jarvis?: Record<string, unknown>
  },
): Promise<ChatReply> {
  const base = getApiBase()
  const res = await fetch(`${base}/jarvis/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages,
      presenterName: opts?.presenterName,
      forceDone: opts?.forceDone,
      mode: opts?.mode,
      appTitle: opts?.appTitle,
      jarvis: opts?.jarvis,
    }),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(err?.error || `Chat failed (${res.status})`)
  }
  return res.json() as Promise<ChatReply>
}
