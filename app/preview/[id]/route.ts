import { getMission } from '@/lib/sandbox/missions'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const mission = getMission(id)
  if (!mission) return new Response('Preview not found', { status: 404 })
  return new Response(mission.previewHtml, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}
