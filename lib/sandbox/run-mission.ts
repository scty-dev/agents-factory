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
  const notes = /note/i.test(brief)
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; background: #070b14; color: #e2e8f0; }
    main { max-width: 56rem; margin: 0 auto; padding: 0 1.25rem 4rem; }
    .hero { padding: 5.5rem 0 3rem; }
    .eyebrow { margin: 0 0 0.8rem; letter-spacing: 0.16em; text-transform: uppercase; font-size: 0.75rem; color: #67e8f9; }
    h1 { margin: 0; max-width: 16ch; font-size: clamp(2.4rem, 6vw, 4.2rem); line-height: 0.95; letter-spacing: -0.04em; }
    .lead, p.brief { max-width: 38rem; color: #94a3b8; line-height: 1.6; font-size: 1.05rem; }
    .cta { display: inline-block; margin-top: 1.5rem; background: #22d3ee; color: #082f49; text-decoration: none; font-weight: 700; border-radius: 999px; padding: 0.8rem 1.2rem; }
    .points { display: grid; gap: 0.8rem; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); }
    article { background: #111827; border: 1px solid #1e293b; border-radius: 0.9rem; padding: 1rem 1.1rem; }
    article h2 { margin: 0 0 0.4rem; font-size: 1rem; }
    article p { margin: 0; color: #cbd5e1; line-height: 1.5; }
    form { display: flex; gap: 0.5rem; margin: 1.5rem 0; }
    input { flex: 1; border: 1px solid #334155; background: #111827; color: #f8fafc; border-radius: 0.6rem; padding: 0.75rem 0.9rem; }
    button { border: 0; border-radius: 0.6rem; background: #22d3ee; color: #082f49; font-weight: 650; padding: 0 1rem; cursor: pointer; }
    ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 0.5rem; }
    li { background: #111827; border: 1px solid #1e293b; border-radius: 0.7rem; padding: 0.8rem 0.9rem; }
  </style>
</head>
<body>
  <main>
    <h1>${escapeHtml(title)}</h1>
    <p class="brief">${escapeHtml(brief)}</p>
    ${
      notes
        ? `<form id="add">
      <input id="text" placeholder="Write a note" autocomplete="off" />
      <button type="submit">Add</button>
    </form>
    <ul id="list"></ul>
    <script>
      const key = 'jarvis-notes'
      const list = document.getElementById('list')
      const input = document.getElementById('text')
      const read = () => { try { return JSON.parse(localStorage.getItem(key) || '[]') } catch { return [] } }
      const paint = (items) => { list.innerHTML = items.map((item) => '<li>' + item.replace(/[&<>]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])) + '</li>').join('') }
      paint(read())
      document.getElementById('add').addEventListener('submit', (event) => {
        event.preventDefault()
        const value = input.value.trim()
        if (!value) return
        const items = [value, ...read()]
        localStorage.setItem(key, JSON.stringify(items))
        input.value = ''
        paint(items)
      })
    </script>`
        : `<section class="hero">
      <p class="eyebrow">Exported preview</p>
      <h1>${escapeHtml(title)}</h1>
      <p class="lead">${escapeHtml(brief)}</p>
      <a class="cta" href="#start">Get started</a>
    </section>
    <section class="points" id="start">
      <article><h2>Clear offer</h2><p>The page states what this product is in one sentence.</p></article>
      <article><h2>One action</h2><p>Visitors have a single next step instead of a form buried in the copy.</p></article>
      <article><h2>Ready to share</h2><p>This file is the exported landing page behind the preview URL.</p></article>
    </section>`
    }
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
  if (await sandboxConfigured()) {
    try {
      previewUrl = await bootSandboxPreview(`jarvis-${id}`, brief)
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
