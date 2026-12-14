'use client'

import { AnimatePresence, motion } from 'motion/react'
import { useJarvisStore, type RunMode } from '@/lib/store'

const MODES: { id: RunMode; label: string; hint: string }[] = [
  {
    id: 'auto',
    label: 'Auto',
    hint: 'Live when a model key is available, otherwise Rehearsal.',
  },
  {
    id: 'live',
    label: 'Live',
    hint: 'Agents construct the app for real using your model key.',
  },
  {
    id: 'rehearsal',
    label: 'Rehearsal',
    hint: 'Replays a recorded mission — no model required.',
  },
]

export function SettingsMenu() {
  const open = useJarvisStore((s) => s.settingsOpen)
  const setOpen = useJarvisStore((s) => s.setSettingsOpen)
  const mode = useJarvisStore((s) => s.mode)
  const setMode = useJarvisStore((s) => s.setMode)
  const backendLive = useJarvisStore((s) => s.backendLive)
  const setTeamEditorOpen = useJarvisStore((s) => s.setTeamEditorOpen)
  const setHistoryOpen = useJarvisStore((s) => s.setHistoryOpen)
  const setVoiceSettingsOpen = useJarvisStore((s) => s.setVoiceSettingsOpen)
  const presentMode = useJarvisStore((s) => s.presentMode)
  const setPresentMode = useJarvisStore((s) => s.setPresentMode)

  return (
    <div className="fixed bottom-3 right-3 z-[60] sm:bottom-5 sm:right-5">
      <div className="relative">
        <button
          type="button"
          aria-label="Settings"
          onClick={() => setOpen(!open)}
          className="holo-panel relative flex h-10 w-10 items-center justify-center sm:h-12 sm:w-12"
        >
          <span
            className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full"
            style={{
              background: backendLive ? '#34d399' : '#64748b',
              boxShadow: backendLive ? '0 0 10px #34d399' : undefined,
            }}
          />
          <svg width="18" height="18" viewBox="0 0 24 24" className="text-cyan-200">
            <path
              fill="currentColor"
              d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.07 7.07 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 2h-3.8a.5.5 0 0 0-.49.42l-.36 2.54c-.58.23-1.12.54-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.48a.5.5 0 0 0 .12.64L4.86 10.7c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.43.34.68.22l2.39-.96c.5.4 1.05.72 1.63.94l.36 2.54c.05.24.25.42.49.42h3.8c.24 0 .44-.18.49-.42l.36-2.54c.58-.22 1.13-.54 1.63-.94l2.39.96c.25.12.54.02.68-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"
            />
          </svg>
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              className="absolute bottom-12 right-0 w-[min(18rem,calc(100vw-1.5rem))] sm:bottom-14 sm:w-72"
              initial={{ opacity: 0, scale: 0.85, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 6 }}
            >
              <div className="holo-panel p-3">
                <p className="holo-label mb-3">Systems</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Team', action: () => setTeamEditorOpen(true) },
                    { label: 'History', action: () => setHistoryOpen(true) },
                    { label: 'Voice', action: () => setVoiceSettingsOpen(true) },
                    { label: 'Mode', action: () => undefined },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      className="cut-corner border border-cyan-400/25 bg-cyan-950/40 px-3 py-3 text-left text-xs uppercase tracking-[0.22em] text-cyan-100 hover:bg-cyan-400/10"
                      onClick={item.action}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="mt-3 space-y-2 border-t border-cyan-400/15 pt-3">
                  {MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`w-full rounded border px-3 py-2 text-left ${
                        mode === m.id
                          ? 'border-cyan-300/50 bg-cyan-400/10'
                          : 'border-cyan-400/15 bg-transparent'
                      }`}
                    >
                      <p className="text-xs uppercase tracking-[0.2em] text-cyan-100">{m.label}</p>
                      <p className="mt-1 text-[10px] leading-snug text-cyan-200/55">{m.hint}</p>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setPresentMode(!presentMode)}
                    className={`w-full rounded border px-3 py-2 text-left ${
                      presentMode
                        ? 'border-cyan-300/50 bg-cyan-400/10'
                        : 'border-cyan-400/15 bg-transparent'
                    }`}
                  >
                    <p className="text-xs uppercase tracking-[0.2em] text-cyan-100">
                      Present mode
                    </p>
                    <p className="mt-1 text-[10px] leading-snug text-cyan-200/55">
                      Fewer floating widgets for cleaner projection.
                    </p>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
