import { describe, expect, it } from 'vitest'
import { nextDemoChat } from '../sources/demo'

describe('nextDemoChat revision mode', () => {
  it('asks for changes then finishes on dark mode', () => {
    const ask = nextDemoChat([], {
      mode: 'revision',
      appTitle: 'Translator',
      presenterName: 'Emil',
    })
    expect(ask.done).toBe(false)
    expect(ask.reply.toLowerCase()).toContain('changes')

    const done = nextDemoChat([{ role: 'user', content: 'dark mode please' }], {
      mode: 'revision',
      appTitle: 'Translator',
      presenterName: 'Emil',
    })
    expect(done.done).toBe(true)
    expect(done.brief?.toLowerCase()).toContain('dark')
  })
})
