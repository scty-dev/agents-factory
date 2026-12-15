import type { JarvisEvent, MissionRequest } from '@/lib/types'
import { sandboxConfigured } from './auth'
import { saveMission, type StoredMission } from './missions'
import { bootSandboxPreview } from './session'

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function previewHtml(brief: string, title: string) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { margin: 0; font-family: Georgia, serif; background: #0f172a; color: #e2e8f0; }
    main { max-width: 40rem; margin: 0 auto; padding: 4rem 1.5rem; }
    h1 { font-weight: 500; letter-spacing: -0.03em; }
    p { line-height: 1.6; color: #cbd5e1; }
  </style>
</head>
<body>
  <main>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(brief)}</p>
  </main>
</body>
</html>`
}

export async function runMission(
  request: MissionRequest,
  send: (event: JarvisEvent) => void,
): Promise<StoredMission> {
  const id = `m${Date.now().toString(36)}`
  const brief = request.brief?.trim() || 'A small web app'
  const title = brief.split('\n')[0]?.slice(0, 80) || 'Jarvis app'
  const owner = request.roster?.find((member) => member.id !== 'jarvis')?.id || 'nova'
  const html = previewHtml(brief, title)
  const events: JarvisEvent[] = []

  const emit = (event: JarvisEvent) => {
    const stamped = { ...event, at: event.at ?? Date.now() }
    events.push(stamped)
    send(stamped)
  }

  emit({ type: 'mission.started', missionId: id, brief })
  emit({ type: 'phase.changed', phase: 'briefing' })
  emit({ type: 'jarvis.say', text: 'Brief locked. Construction is underway.' })
  emit({ type: 'phase.changed', phase: 'planning' })
  emit({
    type: 'plan.ready',
    tasks: [
      { id: 'shell', title: 'Build the page', ownerId: owner, dependsOn: [] },
      { id: 'preview', title: 'Publish the preview', ownerId: owner, dependsOn: ['shell'] },
    ],
  })
  emit({ type: 'phase.changed', phase: 'building' })
  emit({ type: 'agent.status', agentId: owner, status: 'working' })
  emit({ type: 'task.updated', taskId: 'shell', status: 'active' })
  emit({ type: 'file.changed', path: 'index.html', agentId: owner })
  emit({ type: 'task.updated', taskId: 'shell', status: 'done' })
  emit({ type: 'phase.changed', phase: 'launching' })
  emit({ type: 'command.run', agentId: owner, label: 'Start preview server', ok: true })

  let previewUrl = `/preview/${id}`
  if (sandboxConfigured()) {
    try {
      previewUrl = await bootSandboxPreview(`jarvis-${id}`, html)
    } catch (error) {
      emit({
        type: 'error',
        message: error instanceof Error ? error.message : 'Sandbox preview failed',
      })
      previewUrl = `/preview/${id}`
    }
  }

  emit({ type: 'app.ready', url: previewUrl, title })
  emit({ type: 'agent.status', agentId: owner, status: 'done' })
  emit({ type: 'phase.changed', phase: 'done' })
  emit({ type: 'mission.completed', summary: `Preview ready for ${title}` })

  const mission: StoredMission = {
    id,
    brief,
    events,
    previewHtml: html,
    previewUrl,
    createdAt: Date.now(),
  }
  saveMission(mission)
  return mission
}
