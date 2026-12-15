import { getMission } from '@/lib/sandbox/missions'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const mission = getMission(id)
  if (!mission) return Response.json({ error: 'Mission not found' }, { status: 404 })
  return Response.json({ id: mission.id, events: mission.events })
}
