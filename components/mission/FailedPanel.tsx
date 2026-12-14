'use client'

import { HoloPanel } from '@/components/holo'
import { useJarvisStore } from '@/lib/store'

export function FailedPanel({
  onRetry,
  onRehearsal,
}: {
  onRetry?: () => void
  onRehearsal?: () => void
}) {
  const error = useJarvisStore((s) => s.error)
  const summary = useJarvisStore((s) => s.summary)
  const resetMission = useJarvisStore((s) => s.resetMission)
  const setMode = useJarvisStore((s) => s.setMode)

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <HoloPanel className="w-full max-w-md p-5" title="Mission failed">
        <p className="text-sm text-rose-200/90">{error || summary || 'Unknown failure'}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {onRetry && (
            <button
              type="button"
              className="cut-corner border border-cyan-400/40 px-3 py-2 text-xs uppercase tracking-wider"
              onClick={onRetry}
            >
              Retry
            </button>
          )}
          <button
            type="button"
            className="cut-corner border border-cyan-400/40 px-3 py-2 text-xs uppercase tracking-wider"
            onClick={() => {
              setMode('rehearsal')
              onRehearsal?.()
              resetMission()
            }}
          >
            Switch to Rehearsal
          </button>
          <button
            type="button"
            className="cut-corner border border-cyan-400/25 px-3 py-2 text-xs uppercase tracking-wider text-cyan-300/70"
            onClick={() => resetMission()}
          >
            Back to HUD
          </button>
        </div>
      </HoloPanel>
    </div>
  )
}
