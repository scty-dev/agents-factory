'use client'

import type { JarvisEvent, RosterMember } from '../types'
import type { ChatMessage, ChatReply } from './live'
import demoEvents from '../../public/demo/events.json'
import revisionEvents from '../../public/demo/revision-events.json'
import recordedScenario from './recorded-scenario.json'

/** Scripted pre-build conversation for Rehearsal (no model key). */
export function nextDemoChat(
  messages: ChatMessage[],
  opts?: {
    forceDone?: boolean
    presenterName?: string
    mode?: 'build' | 'revision'
    appTitle?: string
  },
): ChatReply {
  const presenter = opts?.presenterName || 'Emil'
  const userTurns = messages.filter((m) => m.role === 'user')
  const lastUser = userTurns[userTurns.length - 1]?.content?.trim() || ''
  const n = userTurns.length

  if (opts?.mode === 'revision') {
    if (opts.forceDone || n >= 1) {
      return {
        reply: `${presenter}, understood — applying dark mode now.`,
        done: true,
        brief: `Add a polished dark mode to ${opts.appTitle || 'the existing application'}: dark backgrounds, light text, preserve layout and features.`,
      }
    }
    return {
      reply: `Would you like any changes to ${opts.appTitle || 'the application'}?`,
      done: false,
    }
  }

  const defaultBrief = `Translator Tehnic ↔ Birocrație ↔ Executiv — a Vite + React + Tailwind SPA for consultants who mediate between technical teams and institutional decision-makers.

Layout: clean three-mode workspace with a large paste area, mode switcher (three primary actions), and result panel. Recommendation: calm institutional blue/slate palette with crisp typography, light cards, no neon HUD clutter.

Modes:
1) Tech → Executiv: paste a dry technical message (tickets, APIs, bugs); output a polite, clear update suitable for a ministry director (no IT jargon).
2) Birocrație → Bullets: paste a long wooden institutional email; return 3 bullet points of what the client actually wants.
3) Executiv → Tech: paste executive/admin language; return a concise technical brief for engineers.

AI: call https://api.openai.com/v1/chat/completions from the browser. Mandatory Settings page to enter/save/delete OpenAI API key in localStorage['openai_api_key'], masked input, and a banner linking to Settings when the key is missing.

Extra features from conversation: ${lastUser || 'as discussed'}.`

  if (opts?.forceDone || n >= 4) {
    return {
      reply: `Got it — I will get the team started.`,
      done: true,
      brief: defaultBrief,
    }
  }

  const lower = lastUser.toLowerCase()
  if (n <= 1) {
    if (/how are you|hello|hi\b|bună|salut/i.test(lower) && !/build|app|translator|make/i.test(lower)) {
      return {
        reply: `I am well, thank you. What can I help you with today?`,
        done: false,
      }
    }
    return {
      reply: `Sounds useful — a technical–bureaucracy translator. Want a specific layout, or shall I recommend one?`,
      done: false,
    }
  }
  if (n === 2) {
    return {
      reply: `I would go with calm institutional blue and slate — clear hierarchy, nothing flashy. Does that work?`,
      done: false,
    }
  }
  if (n === 3) {
    return {
      reply: `I will also add a Settings page for your OpenAI key. Anything else before we build?`,
      done: false,
    }
  }

  return {
    reply: `Ready when you are — shall I start?`,
    done: false,
  }
}

function delay(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('aborted'))
      return
    }
    const t = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t)
        reject(new Error('aborted'))
      },
      { once: true },
    )
  })
}

const DEFAULT_ROLE_BY_ID: Record<string, string> = {
  jarvis: 'orchestrator',
  nova: 'product',
  pixel: 'design',
  bolt: 'engineer',
  spark: 'engineer',
  lens: 'qa',
}

function roleKey(role: string) {
  const r = role.toLowerCase()
  if (/orchestr|jarvis/.test(r)) return 'orchestrator'
  if (/product|lead/.test(r)) return 'product'
  if (/design/.test(r)) return 'design'
  if (/qa|quality|test/.test(r)) return 'qa'
  if (/engineer|frontend|dev/.test(r)) return 'engineer'
  return r
}

/** Remap demo agent ids onto the current roster by role when ids diverge. */
function remapAgentId(id: string, roster: RosterMember[]): string {
  if (roster.some((m) => m.id === id)) return id
  const wanted = DEFAULT_ROLE_BY_ID[id] || roleKey(id)
  const match = roster.find((m) => roleKey(m.role) === wanted)
  return match?.id || id
}

function remapEvent(event: JarvisEvent, roster: RosterMember[]): JarvisEvent {
  const remap = (id: string) => remapAgentId(id, roster)
  switch (event.type) {
    case 'agent.status':
    case 'agent.activity':
    case 'file.changed':
    case 'command.run':
      return { ...event, agentId: remap(event.agentId) }
    case 'message':
      return { ...event, from: remap(event.from), to: event.to === 'team' ? 'team' : remap(event.to) }
    case 'task.handoff':
      return { ...event, from: remap(event.from), to: remap(event.to) }
    case 'plan.ready':
      return {
        ...event,
        tasks: event.tasks.map((t) => ({ ...t, ownerId: remap(t.ownerId) })),
      }
    default:
      return event
  }
}

export async function runDemoMission(
  brief: string,
  roster: RosterMember[],
  onEvent: (event: JarvisEvent) => void,
  signal?: AbortSignal,
  opts?: { parentMissionId?: string },
) {
  const isRevision = Boolean(opts?.parentMissionId)
  const source = (
    isRevision
      ? revisionEvents
      : recordedScenario.events?.length
        ? recordedScenario.events
        : demoEvents
  ) as Array<JarvisEvent & { t?: number }>
  const missionId = `rehearsal-${isRevision ? 'rev-' : ''}${Date.now()}`
  let lastT = 0

  for (const raw of source) {
    if (signal?.aborted) throw new Error('aborted')
    let event = remapEvent({ ...raw, at: Date.now() } as JarvisEvent, roster)

    if (event.type === 'mission.started') {
      event = { ...event, missionId, brief }
    }
    if (event.type === 'jarvis.say' && event.text.includes('{{brief}}')) {
      event = { ...event, text: event.text.replaceAll('{{brief}}', brief) }
    }
    if (event.type === 'app.ready' && !String(event.url).startsWith('http')) {
      if (isRevision) {
        event = {
          ...event,
          url: String(event.url).includes('theme=dark')
            ? event.url
            : '/demo/app/index.html?theme=dark',
        }
      } else {
        event = {
          ...event,
          url: String(event.url).startsWith('/jarvis') ? event.url : '/demo/app/index.html',
        }
      }
    }

    const t = raw.t
    if (typeof t === 'number') {
      const wait = Math.max(0, Math.min(t - lastT, 2500))
      lastT = t
      if (wait > 0) await delay(wait, signal)
      onEvent(event)
      continue
    }

    onEvent(event)

    const wait =
      event.type === 'message'
        ? Math.min(40 + event.delta.length * 8, 900)
        : event.type === 'phase.changed'
          ? 700
          : event.type === 'task.updated'
            ? 450
            : event.type === 'file.changed'
              ? 280
              : event.type === 'agent.activity'
                ? 200
                : 500
    await delay(wait, signal)
  }
}

export async function replayEvents(
  events: JarvisEvent[],
  onEvent: (event: JarvisEvent) => void,
  signal?: AbortSignal,
) {
  for (const event of events) {
    if (signal?.aborted) throw new Error('aborted')
    onEvent(event)
    await delay(120, signal)
  }
}
