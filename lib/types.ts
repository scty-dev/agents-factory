export type AgentStatus = 'idle' | 'thinking' | 'working' | 'active' | 'done'

export type TaskStatus =
  | 'queued'
  | 'active'
  | 'review'
  | 'running'
  | 'working'
  | 'done'
  | 'failed'

export type MissionPhase =
  | 'standby'
  | 'conversation'
  | 'briefing'
  | 'planning'
  | 'building'
  | 'verifying'
  | 'launching'
  | 'done'
  | 'failed'

export type MessageKind =
  | 'discussion'
  | 'handoff'
  | 'consult'
  | 'delegation'
  | 'report'
  | 'revision'
  | 'system'

export type AgentDiscipline = 'orchestrator' | 'product' | 'design' | 'engineer' | 'qa' | 'other'

export interface RosterMember {
  id: string
  name: string
  role: string
  personality: string
  color: string
  tools?: string[]
  avatar?: string
  title?: string
  focus?: string
  speakingStyle?: string
  exampleLines?: string[] | string
  avoid?: string
  language?: string
  discipline: AgentDiscipline
  origin?: 'hosting' | 'team'
}

export interface PlanTask {
  id: string
  title: string
  ownerId: string
  dependsOn?: string[]
  files?: string[]
  exports?: string
  imports?: string
  notes?: string
}

export type JarvisEvent =
  | { type: 'mission.started'; missionId: string; brief: string; at?: number }
  | { type: 'phase.changed'; phase: MissionPhase; at?: number }
  | { type: 'jarvis.say'; text: string; at?: number }
  | { type: 'agent.status'; agentId: string; status: AgentStatus; at?: number }
  | { type: 'agent.activity'; agentId: string; activity: string; at?: number }
  | { type: 'message'; id: string; from: string; to: string; kind: MessageKind; delta: string; at?: number }
  | { type: 'plan.ready'; tasks: PlanTask[]; at?: number }
  | { type: 'task.updated'; taskId: string; status: TaskStatus; at?: number }
  | { type: 'task.handoff'; taskId: string; from: string; to: string; note: string; at?: number }
  | { type: 'file.changed'; path: string; agentId: string; at?: number }
  | { type: 'command.run'; agentId: string; label: string; ok?: boolean; at?: number }
  | { type: 'app.ready'; url: string; title: string; at?: number }
  | { type: 'mission.completed'; summary: string; at?: number }
  | { type: 'error'; message: string; at?: number }

export interface MissionRequest {
  brief: string
  roster: RosterMember[]
  presenterName?: string
  parentMissionId?: string
}

export interface JarvisStatus {
  live: boolean
  modelConfigured: boolean
  dockerAvailable: boolean
  voiceConfigured: boolean
  model?: string
}

export type MissionSummary = string

export type FeedKind =
  | 'discussion'
  | 'handoff'
  | 'consult'
  | 'delegation'
  | 'report'
  | 'jarvis'
  | 'file'
  | 'command'
  | 'system'
  | 'revision'

export interface MissionRevision {
  missionId: string
  appUrl: string
  title: string
  at: number
}

export interface ChatMessage {
  id: string
  from: string
  to: string
  kind: string
  text: string
  at: number
}

/** Unified timeline for TeamChannel (messages + jarvis + files + commands). */
export interface FeedItem {
  id: string
  kind: FeedKind
  from: string
  to?: string
  text: string
  at: number
  meta?: { path?: string; ok?: boolean; label?: string }
}

export interface TaskState {
  id: string
  title: string
  ownerId: string
  dependsOn: string[]
  status: TaskStatus
  files?: string[]
  exports?: string
  imports?: string
  notes?: string
}

export interface FileEntry {
  path: string
  agentId: string
  at: number
}

export interface HandoffEdge {
  id: string
  taskId: string
  from: string
  to: string
  note: string
  at: number
}
