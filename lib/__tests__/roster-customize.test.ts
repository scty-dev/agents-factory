import { describe, expect, it } from 'vitest'
import { normalizeMember, normalizeRoster, rosterForApi } from '../roster'

describe('roster customization', () => {
  it('normalizes legacy members and infers discipline', () => {
    const m = normalizeMember({
      id: 'ana',
      name: 'Ana',
      role: 'Product Lead',
      personality: 'Directă, tăie scope.',
      color: '#a78bfa',
      speakingStyle: 'Scurt, pe română.',
      exampleLines: 'Hai să tăiem.\nNu e în brief = out.',
    })
    expect(m.discipline).toBe('product')
    expect(typeof m.exampleLines === 'string' || Array.isArray(m.exampleLines)).toBe(true)
  })

  it('strips avatar for API payload', () => {
    const api = rosterForApi([
      normalizeMember({
        id: 'bolt',
        name: 'Bolt',
        role: 'Engineer',
        personality: 'Fast',
        color: '#34d399',
        avatar: 'data:image/jpeg;base64,xxx',
        discipline: 'engineer',
      }),
    ])
    expect(api[0].avatar).toBeUndefined()
    expect(api[0].discipline).toBe('engineer')
  })

  it('ensures an orchestrator exists', () => {
    const roster = normalizeRoster([
      { id: 'x', name: 'X', role: 'Dev', personality: 'ok', color: '#fff' },
    ])
    expect(roster.some((m) => m.id === 'jarvis' || m.discipline === 'orchestrator')).toBe(true)
  })
})
