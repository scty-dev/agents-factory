import { describe, expect, it } from 'vitest'
import { nextDemoChat } from '../sources/demo'

describe('nextDemoChat', () => {
  it('asks about layout on first user turn', () => {
    const reply = nextDemoChat([
      { role: 'user', content: 'Build a technical bureaucracy translator' },
    ])
    expect(reply.done).toBe(false)
    expect(reply.reply.toLowerCase()).toMatch(/layout/)
  })

  it('finishes with a brief when forced', () => {
    const reply = nextDemoChat(
      [{ role: 'user', content: 'Translator with blue palette' }],
      { forceDone: true, presenterName: 'Emil' },
    )
    expect(reply.done).toBe(true)
    expect(reply.brief).toMatch(/OpenAI|Settings|Translator/i)
    expect(reply.reply).toMatch(/team started|Got it/i)
  })

  it('suggests Settings by the third answer', () => {
    const reply = nextDemoChat([
      { role: 'user', content: 'translator' },
      { role: 'assistant', content: 'layout?' },
      { role: 'user', content: 'recommend one' },
      { role: 'assistant', content: 'colours?' },
      { role: 'user', content: 'blue is fine' },
    ])
    expect(reply.done).toBe(false)
    expect(reply.reply).toMatch(/OpenAI|Settings/i)
  })
})
