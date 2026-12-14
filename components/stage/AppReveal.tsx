'use client'

import { motion } from 'motion/react'
import { useJarvisStore } from '@/lib/store'
import { getApiBase } from '@/lib/voice'

function resolvePreviewUrl(appUrl: string): { iframe: string; openTab: string } {
  const api = getApiBase().replace(/\/$/, '')

  if (appUrl.includes('/demo/app')) {
    return { iframe: appUrl, openTab: appUrl }
  }

  if (appUrl.startsWith('/jarvis')) {
    return { iframe: `${api}${appUrl}`, openTab: `${api}${appUrl}` }
  }
  if (appUrl.startsWith('http')) {
    return { iframe: appUrl, openTab: appUrl }
  }
  return { iframe: appUrl, openTab: appUrl }
}

export function AppReveal() {
  const appUrl = useJarvisStore((s) => s.appUrl)
  const appTitle = useJarvisStore((s) => s.appTitle)
  const mode = useJarvisStore((s) => s.hologramMode)
  const setHologramMode = useJarvisStore((s) => s.setHologramMode)
  const resetMission = useJarvisStore((s) => s.resetMission)
  const setView = useJarvisStore((s) => s.setView)
  const view = useJarvisStore((s) => s.view)
  const phase = useJarvisStore((s) => s.phase)

  if (!appUrl || view !== 'preview') return null
  if (phase !== 'launching' && phase !== 'done' && phase !== 'failed') return null

  const { iframe: resolved, openTab } = resolvePreviewUrl(appUrl)

  return (
    <div className="fixed inset-0 z-50 max-w-[100vw] overflow-hidden bg-[#01040c]">
      <motion.div
        className="pointer-events-none absolute left-1/2 top-0 h-full w-10 -translate-x-1/2 bg-gradient-to-b from-cyan-300/0 via-cyan-300/35 to-cyan-300/0 blur-xl sm:w-16"
        initial={{ opacity: 0, scaleY: 0.2 }}
        animate={{ opacity: [0, 1, 0.25], scaleY: 1 }}
        transition={{ duration: 0.9 }}
      />

      <motion.div
        className="absolute inset-x-2 top-[4.5rem] bottom-2 overflow-hidden border border-cyan-400/30 bg-black shadow-[0_0_60px_rgba(34,211,238,0.15)] sm:inset-x-4 sm:top-20 sm:bottom-4 md:inset-x-6 md:bottom-6"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
      >
        {mode === 'hologram' && (
          <div className="pointer-events-none absolute inset-0 z-[1] bg-[linear-gradient(rgba(34,211,238,0.06)_1px,transparent_1px)] bg-[size:100%_4px] mix-blend-screen" />
        )}
        <iframe
          title={appTitle || 'Jarvis App'}
          src={resolved}
          className={`absolute inset-0 h-full w-full border-0 ${
            mode === 'hologram' ? 'contrast-125 saturate-125' : ''
          }`}
        />
      </motion.div>

      <div className="absolute left-2 right-2 top-2 z-10 flex flex-wrap items-start justify-between gap-2 sm:left-4 sm:right-4 sm:top-3 md:left-5 md:right-5 md:top-4 md:gap-3">
        <div className="holo-panel min-w-0 max-w-full px-3 py-2 sm:px-4 sm:py-3">
          <p className="holo-label">Reveal</p>
          <h2 className="truncate font-display text-sm glow-text sm:text-lg">
            {appTitle || 'Application Ready'}
          </h2>
          {phase === 'done' && (
            <p className="mt-1 text-[10px] text-cyan-300/55 sm:text-[11px]">
              Say “Jarvis” for changes · or Space / Request changes
            </p>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-1.5 sm:gap-2">
          <button
            type="button"
            className="holo-panel px-2.5 py-1.5 text-[10px] sm:px-3 sm:py-2 sm:text-xs"
            onClick={() => setHologramMode(mode === 'hologram' ? 'solid' : 'hologram')}
          >
            {mode === 'hologram' ? 'Solid' : 'Hologram'}
          </button>
          <a
            className="holo-panel px-2.5 py-1.5 text-[10px] sm:px-3 sm:py-2 sm:text-xs"
            href={openTab}
            target="_blank"
            rel="noreferrer"
          >
            Open tab
          </a>
          <button
            type="button"
            className="holo-panel px-2.5 py-1.5 text-[10px] sm:px-3 sm:py-2 sm:text-xs"
            onClick={() => setView('mission')}
          >
            Back to agents
          </button>
          {phase === 'done' && (
            <button
              type="button"
              className="holo-panel border border-cyan-300/40 px-2.5 py-1.5 text-[10px] text-cyan-100 sm:px-3 sm:py-2 sm:text-xs"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('jarvis:request-revision'))
              }}
              title="Or say Jarvis"
            >
              Request changes
            </button>
          )}
          <button
            type="button"
            className="holo-panel px-2.5 py-1.5 text-[10px] text-rose-200/80 sm:px-3 sm:py-2 sm:text-xs"
            onClick={() => {
              resetMission()
              useJarvisStore.setState({ phase: 'standby' })
            }}
          >
            New mission
          </button>
        </div>
      </div>
    </div>
  )
}
