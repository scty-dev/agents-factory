import type { AgentDiscipline, RosterMember } from './types'

const STORAGE_KEY = 'jarvis.roster.v1'

export const DISCIPLINE_OPTIONS: Array<{ id: AgentDiscipline; label: string }> = [
  { id: 'orchestrator', label: 'Orchestrator' },
  { id: 'product', label: 'Product' },
  { id: 'design', label: 'Design' },
  { id: 'engineer', label: 'Engineer' },
  { id: 'qa', label: 'QA' },
  { id: 'other', label: 'Other' },
]

export const DEFAULT_ROSTER: RosterMember[] = [
  {
    id: 'jarvis',
    name: 'Jarvis',
    role: 'Mission Host (hosting)',
    title: 'Mission Host (hosting)',
    personality:
      'Calm, precise personal assistant. Confirms understanding, never panics, keeps the team aligned.',
    speakingStyle: 'Short polished sentences. Warm but efficient. Light dry wit.',
    exampleLines: [
      'Hello, how are you today? How can I help you?',
      'Got it — I will get the team started.',
      'Presenting the application now.',
    ],
    avoid: 'Long monologues, panic, slang.',
    language: 'en',
    focus: 'Briefing, orchestration, reveal',
    discipline: 'orchestrator',
    origin: 'hosting',
    color: '#38bdf8',
  },
  {
    id: 'nova',
    name: 'Nova',
    role: 'Lead Product Agent (hosting)',
    title: 'Lead Product Agent (hosting)',
    personality:
      'Decisive product thinker. Frames goals as user stories, cuts scope ruthlessly, keeps the team focused.',
    speakingStyle: 'Crisp. Names tradeoffs. Ends with a clear call.',
    exampleLines: [
      "Let's ship the thinnest lovable slice.",
      'If it is not in the brief, it is out of scope.',
    ],
    focus: 'Scope, user stories, acceptance criteria',
    discipline: 'product',
    origin: 'hosting',
    language: 'en',
    color: '#a78bfa',
  },
  {
    id: 'pixel',
    name: 'Pixel',
    role: 'Chief Design Agent (hosting)',
    title: 'Chief Design Agent (hosting)',
    personality:
      'Visual poet. Obsessed with hierarchy, contrast, and delight. Speaks in design metaphors.',
    speakingStyle: 'Sensory language. Mentions type, space, motion. One strong opinion per turn.',
    exampleLines: [
      'Give the primary action room to breathe.',
      'Contrast first — then chrome.',
    ],
    focus: 'Visual hierarchy, theme, motion',
    discipline: 'design',
    origin: 'hosting',
    language: 'en',
    color: '#f472b6',
  },
  {
    id: 'bolt',
    name: 'Bolt',
    role: 'Principal Frontend Agent (hosting)',
    title: 'Principal Frontend Agent (hosting)',
    personality: 'Pragmatic builder. Ships clean React components fast. Dry humor, zero fluff.',
    speakingStyle: 'Terse. File paths and component names. Occasional dry one-liner.',
    exampleLines: ['App shell first, polish later.', 'I will wire the state and keep it boring.'],
    focus: 'App shell, state, integrations',
    discipline: 'engineer',
    origin: 'hosting',
    language: 'en',
    color: '#34d399',
  },
  {
    id: 'spark',
    name: 'Spark',
    role: 'Interaction Engineer (hosting)',
    title: 'Interaction Engineer (hosting)',
    personality: 'Detail-oriented craftsman. Loves animations, accessibility, and edge cases.',
    speakingStyle: 'Curious, slightly nerdy. Mentions a11y and edge cases.',
    exampleLines: [
      'Keyboard path looks good — I will tighten focus rings.',
      'Motion should support meaning, not decorate.',
    ],
    focus: 'Components, motion, accessibility',
    discipline: 'engineer',
    origin: 'hosting',
    language: 'en',
    color: '#fbbf24',
  },
  {
    id: 'lens',
    name: 'Lens',
    role: 'Quality Assurance Agent (hosting)',
    title: 'Quality Assurance Agent (hosting)',
    personality:
      'Skeptical guardian. Breaks things on purpose, reports clearly, celebrates green builds.',
    speakingStyle: 'Checklist energy. Names failure modes. Celebrates green builds briefly.',
    exampleLines: [
      'I will try the empty state and a bad API key.',
      'Build is green — shipping with eyes open.',
    ],
    focus: 'Verification, edge cases, build health',
    discipline: 'qa',
    origin: 'hosting',
    language: 'en',
    color: '#fb7185',
  },
]

function inferDiscipline(member: Partial<RosterMember>): AgentDiscipline {
  if (member.discipline) return member.discipline
  if (member.id === 'jarvis') return 'orchestrator'
  const hay = `${member.role || ''} ${member.title || ''} ${member.focus || ''} ${member.id || ''}`.toLowerCase()
  if (/orchestr|jarvis|mission host/.test(hay)) return 'orchestrator'
  if (/product|lead|pm/.test(hay)) return 'product'
  if (/design|ui|ux/.test(hay)) return 'design'
  if (/qa|quality|test/.test(hay)) return 'qa'
  if (/engineer|frontend|dev|build|interaction/.test(hay)) return 'engineer'
  return 'other'
}

export function normalizeMember(
  raw: Partial<RosterMember>,
  fallbackId?: string,
  opts?: { asTeam?: boolean },
): RosterMember {
  const id = (raw.id || fallbackId || `agent-${Date.now()}`).trim()
  const exampleLines = Array.isArray(raw.exampleLines)
    ? raw.exampleLines
    : typeof raw.exampleLines === 'string'
      ? raw.exampleLines
      : undefined

  const stock = DEFAULT_ROSTER.find((d) => d.id === id)
  let origin = raw.origin
  if (opts?.asTeam) origin = 'team'
  else if (!origin) origin = stock ? 'hosting' : 'team'

  return {
    id,
    name: (raw.name || stock?.name || 'Agent').trim() || 'Agent',
    role: (raw.role || stock?.role || 'Specialist').trim() || 'Specialist',
    personality: (raw.personality || stock?.personality || 'Helpful, concise, collaborative.').trim(),
    color: raw.color || stock?.color || '#94a3b8',
    tools: raw.tools,
    avatar: raw.avatar,
    title: raw.title?.trim() || stock?.title || undefined,
    focus: raw.focus?.trim() || stock?.focus || undefined,
    speakingStyle: raw.speakingStyle?.trim() || stock?.speakingStyle || undefined,
    exampleLines: exampleLines ?? stock?.exampleLines,
    avoid: raw.avoid?.trim() || stock?.avoid || undefined,
    language: raw.language?.trim() || stock?.language || undefined,
    discipline: inferDiscipline({ ...stock, ...raw, id }),
    origin,
  }
}

export function normalizeRoster(list: Partial<RosterMember>[]): RosterMember[] {
  const normalized = list.map((m, i) => normalizeMember(m, `agent-${i}`))
  if (!normalized.some((m) => m.id === 'jarvis' || m.discipline === 'orchestrator')) {
    return [DEFAULT_ROSTER[0], ...normalized]
  }
  return normalized
}

/** Strip heavy/local-only fields before sending roster to the agents API. */
export function rosterForApi(roster: RosterMember[]): RosterMember[] {
  return roster.map(({ avatar: _a, ...m }) => normalizeMember(m))
}

export function jarvisForChat(roster: RosterMember[]) {
  const j =
    roster.find((m) => m.id === 'jarvis') ||
    roster.find((m) => m.discipline === 'orchestrator') ||
    DEFAULT_ROSTER[0]
  return {
    name: j.name,
    role: j.role,
    title: j.title,
    personality: j.personality,
    speakingStyle: j.speakingStyle,
    exampleLines: j.exampleLines,
    avoid: j.avoid,
    language: j.language,
  }
}

export function loadRoster(): RosterMember[] {
  if (typeof window === 'undefined') return DEFAULT_ROSTER
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_ROSTER
    const parsed = JSON.parse(raw) as Partial<RosterMember>[]
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_ROSTER
    return normalizeRoster(parsed)
  } catch {
    return DEFAULT_ROSTER
  }
}

export function saveRoster(roster: RosterMember[]) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeRoster(roster)))
}

export function memberById(roster: RosterMember[], id: string) {
  return roster.find((m) => m.id === id)
}

export function exportRosterJson(roster: RosterMember[]): string {
  const clean = roster.map(({ avatar, ...m }) => ({
    ...m,
    ...(avatar ? { avatar } : {}),
  }))
  return JSON.stringify(clean, null, 2)
}

export function importRosterJson(text: string): RosterMember[] {
  const parsed = JSON.parse(text) as Partial<RosterMember>[]
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Roster JSON must be a non-empty array')
  }
  return normalizeRoster(parsed)
}
