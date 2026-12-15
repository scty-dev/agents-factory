import type { JarvisEvent } from '@/lib/types'

export type StoredMission = {
  id: string
  brief: string
  events: JarvisEvent[]
  previewHtml: string
  previewUrl: string
  createdAt: number
}

const globalStore = globalThis as typeof globalThis & {
  __jarvisMissions?: Map<string, StoredMission>
}

function store(): Map<string, StoredMission> {
  if (!globalStore.__jarvisMissions) globalStore.__jarvisMissions = new Map()
  return globalStore.__jarvisMissions
}

export function saveMission(mission: StoredMission) {
  store().set(mission.id, mission)
}

export function getMission(id: string): StoredMission | undefined {
  return store().get(id)
}

export function listMissions(): Array<{ id: string; brief: string }> {
  return [...store().values()]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((mission) => ({ id: mission.id, brief: mission.brief }))
}
