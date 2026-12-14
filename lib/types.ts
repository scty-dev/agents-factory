export type {
  AgentStatus,
  JarvisEvent,
  JarvisStatus,
  MessageKind,
  MissionPhase,
  MissionRequest,
  MissionSummary,
  PlanTask,
  AgentDiscipline,
  RosterMember,
  TaskStatus,
} from '../../shared/events'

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
  status: 'queued' | 'active' | 'review' | 'done' | 'failed'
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
