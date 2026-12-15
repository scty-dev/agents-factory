export function getPresenterName() {
  return process.env.NEXT_PUBLIC_PRESENTER_NAME || 'Emil'
}

export function getApiBase() {
  const configured = process.env.NEXT_PUBLIC_JARVIS_API_URL
  if (configured) return configured.replace(/\/$/, '')
  return ''
}

export function greetingForHour(hour = new Date().getHours()): 'morning' | 'afternoon' | 'evening' {
  if (hour < 12) return 'morning'
  if (hour < 18) return 'afternoon'
  return 'evening'
}

/** Casual personal-assistant open line (spoken + Test voice). */
export function greetingText(presenter = getPresenterName()) {
  void presenter
  return 'Hello, how are you today? How can I help you?'
}

export const VOICES = [
  { id: 'am_michael', label: 'Michael (US male)', group: 'us' },
  { id: 'am_adam', label: 'Adam (US male)', group: 'us' },
  { id: 'am_eric', label: 'Eric (US male)', group: 'us' },
  { id: 'af_heart', label: 'Heart (US female)', group: 'us' },
  { id: 'bm_george', label: 'George (British male)', group: 'uk' },
  { id: 'bm_daniel', label: 'Daniel (British male)', group: 'uk' },
  { id: 'bm_fable', label: 'Fable (British male)', group: 'uk' },
  { id: 'bm_lewis', label: 'Lewis (British male)', group: 'uk' },
] as const

/** @deprecated use VOICES */
export const BRITISH_VOICES = VOICES.filter((v) => v.group === 'uk')
