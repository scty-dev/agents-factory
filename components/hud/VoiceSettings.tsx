'use client'

import { HoloPanel } from '@/components/holo'
import { VOICES, getSpeaker, greetingText, speakText } from '@/lib/voice'
import { useJarvisStore } from '@/lib/store'

const LANGS = [
  { id: 'en-US', label: 'English (US)' },
  { id: 'en-GB', label: 'English (UK)' },
  { id: 'ro-RO', label: 'Română' },
]

export function VoiceSettings() {
  const open = useJarvisStore((s) => s.voiceSettingsOpen)
  const setOpen = useJarvisStore((s) => s.setVoiceSettingsOpen)
  const voiceId = useJarvisStore((s) => s.voiceId)
  const setVoiceId = useJarvisStore((s) => s.setVoiceId)
  const voiceFx = useJarvisStore((s) => s.voiceFx)
  const setVoiceFx = useJarvisStore((s) => s.setVoiceFx)
  const voiceLang = useJarvisStore((s) => s.voiceLang)
  const setVoiceLang = useJarvisStore((s) => s.setVoiceLang)
  const voiceConfigured = useJarvisStore((s) => s.voiceConfigured)
  const voiceProvider = useJarvisStore((s) => s.voiceProvider)

  if (!open) return null

  const usVoices = VOICES.filter((v) => v.group === 'us')
  const ukVoices = VOICES.filter((v) => v.group === 'uk')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <HoloPanel className="w-full max-w-md p-4" title="Voice">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[11px] text-cyan-300/60">
            {voiceConfigured === false
              ? 'Kokoro offline — browser voice fallback'
              : voiceProvider === 'browser'
                ? 'Using browser voice'
                : 'Kokoro ready'}
          </p>
          <button className="text-xs text-cyan-300" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
        <p className="holo-label mb-2">US voices</p>
        <div className="grid grid-cols-2 gap-2">
          {usVoices.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`rounded border px-3 py-2 text-left text-sm ${
                voiceId === v.id ? 'border-cyan-300/50 bg-cyan-400/10' : 'border-cyan-400/20'
              }`}
              onClick={() => {
                setVoiceId(v.id)
                getSpeaker().setVoice(v.id)
              }}
            >
              {v.label}
            </button>
          ))}
        </div>

        <p className="holo-label mb-2 mt-4">British voices</p>
        <div className="grid grid-cols-2 gap-2">
          {ukVoices.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`rounded border px-3 py-2 text-left text-sm ${
                voiceId === v.id ? 'border-cyan-300/50 bg-cyan-400/10' : 'border-cyan-400/20'
              }`}
              onClick={() => {
                setVoiceId(v.id)
                getSpeaker().setVoice(v.id)
              }}
            >
              {v.label}
            </button>
          ))}
        </div>

        <p className="holo-label mb-2 mt-4">Recognition language</p>
        <div className="flex flex-wrap gap-2">
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              className={`rounded border px-2.5 py-1.5 text-xs ${
                voiceLang === l.id ? 'border-cyan-300/50 bg-cyan-400/10' : 'border-cyan-400/20'
              }`}
              onClick={() => setVoiceLang(l.id)}
            >
              {l.label}
            </button>
          ))}
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm text-cyan-100">
          <input
            type="checkbox"
            checked={voiceFx}
            onChange={(e) => {
              setVoiceFx(e.target.checked)
              getSpeaker().setFxEnabled(e.target.checked)
            }}
          />
          AI vocal effect (filter + light reverb)
        </label>

        <button
          type="button"
          className="mt-4 w-full cut-corner border border-cyan-400/40 px-3 py-2 text-xs uppercase tracking-[0.2em]"
          onClick={() => {
            const speaker = getSpeaker()
            speaker.stop()
            speaker.setVoice(voiceId)
            speaker.setFxEnabled(voiceFx)
            void speaker.warm()
            void speakText(greetingText())
          }}
        >
          Test voice
        </button>
      </HoloPanel>
    </div>
  )
}
