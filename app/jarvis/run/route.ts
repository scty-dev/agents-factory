import type { JarvisEvent, MissionRequest } from '@/lib/types'
import { runMission } from '@/lib/sandbox/run-mission'

export const maxDuration = 300

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as MissionRequest | null
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: JarvisEvent) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
      }
      try {
        await runMission(
          {
            brief: body?.brief || '',
            roster: body?.roster || [],
            presenterName: body?.presenterName,
            parentMissionId: body?.parentMissionId,
          },
          send,
        )
        controller.enqueue(encoder.encode('data: [DONE]\n\n'))
      } catch (error) {
        send({
          type: 'error',
          message: error instanceof Error ? error.message : 'Mission failed',
        })
        send({ type: 'phase.changed', phase: 'failed' })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  })
}
