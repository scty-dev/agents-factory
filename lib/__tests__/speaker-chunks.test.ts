import { describe, expect, it } from 'vitest'
import { splitSpeakChunks, splitSentences } from '../voice/speaker'

describe('splitSpeakChunks', () => {
  it('keeps short text as one chunk', () => {
    expect(splitSpeakChunks('Hello there.')).toEqual(['Hello there.'])
    expect(splitSentences('One. Two! Three?')).toEqual(['One. Two! Three?'])
  })

  it('groups sentences under the character target', () => {
    const text = [
      'First sentence here with enough words to matter.',
      'Second follows quickly and adds more content for the splitter.',
      'Third adds still more words so we exceed the soft character budget.',
      'Fourth stands alone when the previous chunk is already full enough.',
    ].join(' ')
    const chunks = splitSpeakChunks(text)
    expect(chunks.length).toBeGreaterThan(1)
    expect(chunks[0]).toContain('First sentence here')
    expect(chunks[0].length).toBeLessThanOrEqual(160)
    expect(chunks.every((c) => c.length <= 320)).toBe(true)
  })
})

