'use client'

import { create } from 'zustand'
import { DEFAULT_ROSTER, loadRoster, saveRoster } from './roster'
import type {
  AgentStatus,
  ChatMessage,
  FeedItem,
  FileEntry,
  HandoffEdge,
  JarvisEvent,
  MissionPhase,
  MissionRevision,
  RosterMember,
  TaskState,
} from './types'

/** auto = Live when model ready, else Rehearsal */
export type RunMode = 'auto' | 'live' | 'rehearsal'
export type MissionView = 'mission' | 'preview'

const SETTINGS_KEY = 'jarvis.settings.v1'
const LAST_MISSION_KEY = 'jarvis.lastMission.v1'

function loadSettings(): Partial<{
  mode: RunMode
  voiceId: string
  voiceFx: boolean
  voiceLang: string
  hologramMode: 'hologram' | 'solid'
}> {
  if (typeof window === 'undefined') return {}
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
  } catch {
    return {}
  }
}

function persistSettings(patch: Record<string, unknown>) {
  if (typeof window === 'undefined') return
  try {
    const prev = loadSettings()
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...prev, ...patch }))
  } catch {
    // ignore
  }
}

interface JarvisState {
  mode: RunMode
  phase: MissionPhase
  missionId: string | null
  brief: string
  roster: RosterMember[]
  agentStatus: Record<string, AgentStatus>
  agentActivity: Record<string, string>
  messages: ChatMessage[]
  feed: FeedItem[]
  tasks: TaskState[]
  files: FileEntry[]
  handoffs: HandoffEdge[]
  appUrl: string | null
  appTitle: string | null
  jarvisLine: string | null
  userLine: string | null
  chatTurns: Array<{ role: 'jarvis' | 'user'; text: string }>
  summary: string | null
  error: string | null
  startedAt: number | null
  metrics: { messages: number; files: number; tasksDone: number }
  hologramMode: 'hologram' | 'solid'
  settingsOpen: boolean
  teamEditorOpen: boolean
  historyOpen: boolean
  voiceSettingsOpen: boolean
  channelFilter: 'all' | 'discussion' | 'handoff' | 'file' | string
  focusedAgentId: string | null
  backendLive: boolean | null
  dockerAvailable: boolean | null
  voiceConfigured: boolean | null
  voiceProvider: 'kokoro' | 'browser' | null
  voiceId: string
  voiceFx: boolean
  voiceLang: string
  voiceAmplitude: number
  jarvisSpeaking: boolean
  presentMode: boolean
  view: MissionView
  revisions: MissionRevision[]
  parentMissionId: string | null
  revisionPass: boolean

  setMode: (mode: RunMode) => void
  setRoster: (roster: RosterMember[]) => void
  setUserLine: (line: string | null) => void
  appendChatTurn: (role: 'jarvis' | 'user', text: string) => void
  clearChatTurns: () => void
  setBackendLive: (live: boolean) => void
  setDockerAvailable: (ok: boolean) => void
  setVoiceConfigured: (ok: boolean) => void
  setVoiceProvider: (p: 'kokoro' | 'browser' | null) => void
  setVoiceId: (id: string) => void
  setVoiceFx: (on: boolean) => void
  setVoiceLang: (lang: string) => void
  setVoiceAmplitude: (n: number) => void
  setJarvisSpeaking: (on: boolean) => void
  setHologramMode: (mode: 'hologram' | 'solid') => void
  setSettingsOpen: (open: boolean) => void
  setTeamEditorOpen: (open: boolean) => void
  setHistoryOpen: (open: boolean) => void
  setVoiceSettingsOpen: (open: boolean) => void
  setChannelFilter: (f: JarvisState['channelFilter']) => void
  setFocusedAgentId: (id: string | null) => void
  setPresentMode: (on: boolean) => void
  setView: (view: MissionView) => void
  beginRevisionPass: (label?: string) => void
  cancelMission: () => void
  resetMission: () => void
  persistLastMission: () => void
  restoreLastMission: () => boolean
  applyEvent: (event: JarvisEvent) => void
}

type MissionSnapshot = {
  missionId: string | null
  brief: string
  phase: MissionPhase
  feed: FeedItem[]
  tasks: TaskState[]
  files: FileEntry[]
  handoffs: HandoffEdge[]
  appUrl: string | null
  appTitle: string | null
  summary: string | null
  revisions: MissionRevision[]
  view: MissionView
  metrics: JarvisState['metrics']
}

function upsertMessage(
  messages: ChatMessage[],
  event: Extract<JarvisEvent, { type: 'message' }>,
): ChatMessage[] {
  const at = event.at || Date.now()
  const existing = messages.find((m) => m.id === event.id)
  if (existing) {
    return messages.map((m) =>
      m.id === event.id ? { ...m, text: m.text + event.delta, at } : m,
    )
  }
  return [
    ...messages,
    {
      id: event.id,
      from: event.from,
      to: event.to,
      kind: event.kind,
      text: event.delta,
      at,
    },
  ]
}

function upsertFeedMessage(
  feed: FeedItem[],
  event: Extract<JarvisEvent, { type: 'message' }>,
): FeedItem[] {
  const at = event.at || Date.now()
  const existing = feed.find((f) => f.id === event.id)
  if (existing) {
    return feed.map((f) =>
      f.id === event.id ? { ...f, text: f.text + event.delta, at } : f,
    )
  }
  return [
    ...feed,
    {
      id: event.id,
      kind: (event.kind as FeedItem['kind']) || 'discussion',
      from: event.from,
      to: event.to,
      text: event.delta,
      at,
    },
  ]
}

const saved = typeof window !== 'undefined' ? loadSettings() : {}

export const useJarvisStore = create<JarvisState>((set, get) => ({
  mode: saved.mode || 'auto',
  phase: 'standby',
  missionId: null,
  brief: '',
  roster: DEFAULT_ROSTER,
  agentStatus: Object.fromEntries(DEFAULT_ROSTER.map((m) => [m.id, 'idle' as AgentStatus])),
  agentActivity: {},
  messages: [],
  feed: [],
  tasks: [],
  files: [],
  handoffs: [],
  appUrl: null,
  appTitle: null,
  jarvisLine: null,
  userLine: null,
  chatTurns: [],
  summary: null,
  error: null,
  startedAt: null,
  metrics: { messages: 0, files: 0, tasksDone: 0 },
  hologramMode: saved.hologramMode || 'hologram',
  settingsOpen: false,
  teamEditorOpen: false,
  historyOpen: false,
  voiceSettingsOpen: false,
  channelFilter: 'all',
  focusedAgentId: null,
  backendLive: null,
  dockerAvailable: null,
  voiceConfigured: null,
  voiceProvider: null,
  voiceId: saved.voiceId || 'am_michael',
  voiceFx: saved.voiceFx ?? true,
  voiceLang: saved.voiceLang || 'en-US',
  voiceAmplitude: 0,
  jarvisSpeaking: false,
  presentMode: false,
  view: 'mission',
  revisions: [],
  parentMissionId: null,
  revisionPass: false,

  setMode: (mode) => {
    persistSettings({ mode })
    set({ mode })
  },
  setRoster: (roster) => {
    saveRoster(roster)
    set({
      roster,
      agentStatus: Object.fromEntries(
        roster.map((m) => [m.id, get().agentStatus[m.id] || 'idle']),
      ),
    })
  },
  setUserLine: (line) => set({ userLine: line }),
  appendChatTurn: (role, text) => {
    const trimmed = text.trim()
    if (!trimmed) return
    set((s) => ({
      chatTurns: [...s.chatTurns, { role, text: trimmed }].slice(-12),
      jarvisLine: role === 'jarvis' ? trimmed : s.jarvisLine,
      userLine: role === 'user' ? trimmed : s.userLine,
    }))
  },
  clearChatTurns: () => set({ chatTurns: [], jarvisLine: null, userLine: null }),
  setBackendLive: (live) => set({ backendLive: live }),
  setDockerAvailable: (ok) => set({ dockerAvailable: ok }),
  setVoiceConfigured: (ok) => set({ voiceConfigured: ok }),
  setVoiceProvider: (p) => set({ voiceProvider: p }),
  setVoiceId: (id) => {
    persistSettings({ voiceId: id })
    set({ voiceId: id })
  },
  setVoiceFx: (on) => {
    persistSettings({ voiceFx: on })
    set({ voiceFx: on })
  },
  setVoiceLang: (lang) => {
    persistSettings({ voiceLang: lang })
    set({ voiceLang: lang })
  },
  setVoiceAmplitude: (n) => set({ voiceAmplitude: n }),
  setJarvisSpeaking: (on) => set({ jarvisSpeaking: on }),
  setHologramMode: (mode) => {
    persistSettings({ hologramMode: mode })
    set({ hologramMode: mode })
  },
  setSettingsOpen: (open) => set({ settingsOpen: open }),
  setTeamEditorOpen: (open) => set({ teamEditorOpen: open, settingsOpen: false }),
  setHistoryOpen: (open) => set({ historyOpen: open, settingsOpen: false }),
  setVoiceSettingsOpen: (open) => set({ voiceSettingsOpen: open, settingsOpen: false }),
  setChannelFilter: (f) => set({ channelFilter: f }),
  setFocusedAgentId: (id) => set({ focusedAgentId: id, channelFilter: id || 'all' }),
  setPresentMode: (on) => set({ presentMode: on }),
  setView: (view) => {
    set({ view })
    get().persistLastMission()
  },
  beginRevisionPass: (label) => {
    const n = get().revisions.length + 2
    set((s) => ({
      revisionPass: true,
      parentMissionId: s.missionId,
      view: 'mission',
      feed: [
        ...s.feed,
        {
          id: `revision-${Date.now()}`,
          kind: 'revision',
          from: 'system',
          text: label || `Revision ${n}`,
          at: Date.now(),
        },
      ],
    }))
  },

  cancelMission: () => {
    set({
      phase: 'failed',
      error: 'Mission cancelled',
      summary: 'Cancelled by operator',
      revisionPass: false,
    })
  },

  resetMission: () => {
    set({
      phase: 'standby',
      missionId: null,
      brief: '',
      messages: [],
      feed: [],
      tasks: [],
      files: [],
      handoffs: [],
      appUrl: null,
      appTitle: null,
      jarvisLine: null,
      userLine: null,
      chatTurns: [],
      summary: null,
      error: null,
      startedAt: null,
      metrics: { messages: 0, files: 0, tasksDone: 0 },
      agentStatus: Object.fromEntries(get().roster.map((m) => [m.id, 'idle' as AgentStatus])),
      agentActivity: {},
      hologramMode: get().hologramMode,
      channelFilter: 'all',
      focusedAgentId: null,
      view: 'mission',
      revisions: [],
      parentMissionId: null,
      revisionPass: false,
    })
    try {
      localStorage.removeItem(LAST_MISSION_KEY)
    } catch {
      // ignore
    }
  },

  persistLastMission: () => {
    if (typeof window === 'undefined') return
    const s = get()
    if (!s.missionId && !s.appUrl) return
    const snap: MissionSnapshot = {
      missionId: s.missionId,
      brief: s.brief,
      phase: s.phase === 'standby' ? 'done' : s.phase,
      feed: s.feed,
      tasks: s.tasks,
      files: s.files,
      handoffs: s.handoffs,
      appUrl: s.appUrl,
      appTitle: s.appTitle,
      summary: s.summary,
      revisions: s.revisions,
      view: s.view,
      metrics: s.metrics,
    }
    try {
      localStorage.setItem(LAST_MISSION_KEY, JSON.stringify(snap))
    } catch {
      // ignore
    }
  },

  restoreLastMission: () => {
    if (typeof window === 'undefined') return false
    try {
      const raw = localStorage.getItem(LAST_MISSION_KEY)
      if (!raw) return false
      const snap = JSON.parse(raw) as MissionSnapshot
      if (!snap.appUrl && !snap.missionId) return false
      set({
        missionId: snap.missionId,
        brief: snap.brief || '',
        phase: snap.phase === 'failed' ? 'failed' : snap.phase || 'done',
        feed: snap.feed || [],
        tasks: snap.tasks || [],
        files: snap.files || [],
        handoffs: snap.handoffs || [],
        appUrl: snap.appUrl,
        appTitle: snap.appTitle,
        summary: snap.summary,
        revisions: snap.revisions || [],
        view: snap.view || (snap.appUrl ? 'preview' : 'mission'),
        metrics: snap.metrics || { messages: 0, files: 0, tasksDone: 0 },
        startedAt: Date.now(),
      })
      return true
    } catch {
      return false
    }
  },

  applyEvent: (event) => {
    switch (event.type) {
      case 'mission.started': {
        const revising = get().revisionPass
        if (revising) {
          set({
            missionId: event.missionId,
            brief: event.brief,
            startedAt: event.at || Date.now(),
            phase: 'briefing',
            messages: [],
            tasks: [],
            files: [],
            handoffs: [],
            summary: null,
            error: null,
            agentActivity: {},
            view: 'mission',
            revisionPass: false,
          })
        } else {
          set({
            missionId: event.missionId,
            brief: event.brief,
            startedAt: event.at || Date.now(),
            phase: 'briefing',
            messages: [],
            feed: [],
            tasks: [],
            files: [],
            handoffs: [],
            appUrl: null,
            appTitle: null,
            summary: null,
            error: null,
            agentActivity: {},
            channelFilter: 'all',
            focusedAgentId: null,
            view: 'mission',
            revisions: [],
            parentMissionId: null,
            revisionPass: false,
          })
        }
        break
      }
      case 'phase.changed':
        set({ phase: event.phase })
        if (event.phase === 'done' || event.phase === 'failed') {
          get().persistLastMission()
        }
        break
      case 'jarvis.say':
        set((s) => ({
          jarvisLine: event.text,
          feed: [
            ...s.feed,
            {
              id: `jarvis-${event.at || Date.now()}-${s.feed.length}`,
              kind: 'jarvis',
              from: 'jarvis',
              text: event.text,
              at: event.at || Date.now(),
            },
          ],
        }))
        break
      case 'agent.status':
        set({
          agentStatus: { ...get().agentStatus, [event.agentId]: event.status },
        })
        break
      case 'agent.activity':
        set({
          agentActivity: { ...get().agentActivity, [event.agentId]: event.activity },
        })
        break
      case 'message':
        set((s) => ({
          messages: upsertMessage(s.messages, event),
          feed: upsertFeedMessage(s.feed, event),
          metrics: { ...s.metrics, messages: s.metrics.messages + 1 },
        }))
        break
      case 'plan.ready':
        set({
          tasks: event.tasks.map((t) => ({
            id: t.id,
            title: t.title,
            ownerId: t.ownerId,
            dependsOn: t.dependsOn || [],
            status: 'queued' as const,
            files: t.files,
            exports: t.exports,
            imports: t.imports,
            notes: t.notes,
          })),
        })
        break
      case 'task.updated':
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === event.taskId ? { ...t, status: event.status } : t,
          ),
          metrics: {
            ...s.metrics,
            tasksDone:
              event.status === 'done' ? s.metrics.tasksDone + 1 : s.metrics.tasksDone,
          },
        }))
        break
      case 'task.handoff':
        set((s) => ({
          handoffs: [
            ...s.handoffs,
            {
              id: `${event.taskId}-${event.from}-${event.to}-${event.at || Date.now()}`,
              taskId: event.taskId,
              from: event.from,
              to: event.to,
              note: event.note,
              at: event.at || Date.now(),
            },
          ],
          feed: [
            ...s.feed,
            {
              id: `handoff-${event.taskId}-${event.at || Date.now()}`,
              kind: 'handoff',
              from: event.from,
              to: event.to,
              text: event.note,
              at: event.at || Date.now(),
            },
          ],
        }))
        break
      case 'file.changed':
        set((s) => ({
          files: [
            ...s.files,
            { path: event.path, agentId: event.agentId, at: event.at || Date.now() },
          ],
          feed: [
            ...s.feed,
            {
              id: `file-${event.path}-${event.at || Date.now()}`,
              kind: 'file',
              from: event.agentId,
              text: `Wrote ${event.path}`,
              at: event.at || Date.now(),
              meta: { path: event.path },
            },
          ],
          metrics: { ...s.metrics, files: s.metrics.files + 1 },
        }))
        break
      case 'command.run':
        set((s) => ({
          feed: [
            ...s.feed,
            {
              id: `cmd-${event.label}-${event.at || Date.now()}-${s.feed.length}`,
              kind: 'command',
              from: event.agentId,
              text: event.label,
              at: event.at || Date.now(),
              meta: { ok: event.ok, label: event.label },
            },
          ],
        }))
        break
      case 'app.ready':
        set((s) => {
          const revision: MissionRevision = {
            missionId: s.missionId || `app-${Date.now()}`,
            appUrl: event.url,
            title: event.title,
            at: event.at || Date.now(),
          }
          return {
            appUrl: event.url,
            appTitle: event.title,
            view: 'preview' as const,
            revisions: [...s.revisions.filter((r) => r.appUrl !== event.url), revision],
          }
        })
        get().persistLastMission()
        break
      case 'mission.completed':
        set({ summary: event.summary })
        get().persistLastMission()
        break
      case 'error':
        set((s) => ({
          error: event.message,
          feed: [
            ...s.feed,
            {
              id: `err-${event.at || Date.now()}`,
              kind: 'system',
              from: 'system',
              text: event.message,
              at: event.at || Date.now(),
            },
          ],
        }))
        break
      default:
        break
    }
  },
}))

export function hydrateRoster() {
  const roster = loadRoster()
  useJarvisStore.getState().setRoster(roster)
}

export function effectiveMode(): 'live' | 'rehearsal' {
  const { mode, backendLive } = useJarvisStore.getState()
  if (mode === 'live') return 'live'
  if (mode === 'rehearsal') return 'rehearsal'
  return backendLive ? 'live' : 'rehearsal'
}
