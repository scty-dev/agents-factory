import { beforeEach, describe, expect, it } from 'vitest'
import { useJarvisStore } from '../store'
import { splitSentences } from '../voice/speaker'

describe('applyEvent feed', () => {
  beforeEach(() => {
    useJarvisStore.getState().resetMission()
  })

  it('puts jarvis.say, files and commands into the unified feed', () => {
    const { applyEvent } = useJarvisStore.getState()
    applyEvent({ type: 'mission.started', missionId: 'm1', brief: 'demo' })
    applyEvent({ type: 'jarvis.say', text: 'Hello team' })
    applyEvent({
      type: 'message',
      id: 'm-1',
      from: 'bolt',
      to: 'team',
      kind: 'discussion',
      delta: 'Building shell',
    })
    applyEvent({ type: 'file.changed', agentId: 'bolt', path: 'src/App.tsx' })
    applyEvent({ type: 'command.run', agentId: 'lens', label: 'npm run build', ok: true })

    const feed = useJarvisStore.getState().feed
    expect(feed.some((f) => f.kind === 'jarvis' && f.text.includes('Hello'))).toBe(true)
    expect(feed.some((f) => f.kind === 'discussion')).toBe(true)
    expect(feed.some((f) => f.kind === 'file' && f.meta?.path === 'src/App.tsx')).toBe(true)
    expect(feed.some((f) => f.kind === 'command' && f.meta?.ok)).toBe(true)
  })

  it('keeps task files from plan.ready', () => {
    useJarvisStore.getState().applyEvent({
      type: 'plan.ready',
      tasks: [
        {
          id: 't1',
          title: 'Shell',
          ownerId: 'bolt',
          dependsOn: [],
          files: ['src/App.tsx'],
        },
      ],
    })
    expect(useJarvisStore.getState().tasks[0]?.files).toEqual(['src/App.tsx'])
  })
})

describe('splitSentences', () => {
  it('chunks short multi-sentence text together', () => {
    expect(splitSentences('One. Two! Three?')).toEqual(['One. Two! Three?'])
    expect(splitSentences('No stop')).toEqual(['No stop'])
  })
})
