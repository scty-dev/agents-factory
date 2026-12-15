import { describe, expect, it } from 'vitest'
import { localChat } from '../sandbox/chat'

describe('localChat', () => {
  it('asks for a build when the user has not said what to make', () => {
    const reply = localChat([{ role: 'user', content: 'Hi' }])
    expect(reply.done).toBe(false)
    expect(reply.reply).toMatch(/build/i)
  })

  it('starts a mission once the request is specific', () => {
    const reply = localChat([{ role: 'user', content: 'Build a notes app with a dark page' }])
    expect(reply.done).toBe(true)
    expect(reply.brief).toMatch(/notes app/)
  })
})
