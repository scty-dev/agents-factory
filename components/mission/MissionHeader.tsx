'use client'

import { useEffect, useState } from 'react'
import { useJarvisStore } from '@/lib/store'
import type { MissionPhase } from '@/lib/types'

const STEPS: { id: MissionPhase; label: string; short: string }[] = [
  { id: 'briefing', label: 'Brief', short: 'Br' },
  { id: 'planning', label: 'Plan', short: 'Pl' },
  { id: 'building', label: 'Build', short: 'Bd' },
  { id: 'verifying', label: 'Verify', short: 'V' },
  { id: 'launching', label: 'Launch', short: 'L' },
  { id: 'done', label: 'Done', short: '✓' },
]

function stepIndex(phase: MissionPhase) {
  if (phase === 'failed') return -1
  const i = STEPS.findIndex((s) => s.id === phase)
  return i >= 0 ? i : 0
}

export function MissionHeader({ onCancel }: { onCancel?: () => void }) {
  const brief = useJarvisStore((s) => s.brief)
  const phase = useJarvisStore((s) => s.phase)
  const startedAt = useJarvisStore((s) => s.startedAt)
  const appUrl = useJarvisStore((s) => s.appUrl)
  const setView = useJarvisStore((s) => s.setView)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (!startedAt) return
    const tick = () => setElapsed(Math.max(0, Math.round((Date.now() - startedAt) / 1000)))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [startedAt])

  const active = stepIndex(phase)
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0')
  const ss = String(elapsed % 60).padStart(2, '0')

  return (
    <div className="holo-panel flex flex-wrap items-center gap-x-3 gap-y-2 px-2.5 py-2 sm:px-4 sm:py-2.5">
      <div className="min-w-0 flex-1 basis-[min(100%,12rem)]">
        <p className="holo-label">Mission</p>
        <p className="truncate text-xs text-cyan-50 sm:text-sm">{brief || '—'}</p>
      </div>

      <div className="flex max-w-full flex-wrap items-center gap-1 overflow-x-auto sm:gap-1.5">
        {STEPS.map((s, i) => {
          const done = active > i || phase === 'done'
          const current = active === i
          return (
            <div key={s.id} className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              {i > 0 && <span className="text-cyan-500/40">›</span>}
              <span
                className={`rounded px-1.5 py-0.5 text-[9px] uppercase tracking-wider sm:px-2 sm:text-[10px] ${
                  current
                    ? 'bg-cyan-400/20 text-cyan-100 ring-1 ring-cyan-300/50'
                    : done
                      ? 'text-cyan-300/80'
                      : 'text-cyan-500/40'
                }`}
              >
                <span className="sm:hidden">{s.short}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </span>
            </div>
          )
        })}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
        <span className="font-display text-xs tracking-widest text-cyan-200/80 sm:text-sm">
          {mm}:{ss}
        </span>
        {appUrl && (phase === 'done' || phase === 'launching') && (
          <button
            type="button"
            onClick={() => setView('preview')}
            className="cut-corner border border-cyan-400/40 px-2 py-1 text-[9px] uppercase tracking-wider text-cyan-100 hover:bg-cyan-400/10 sm:px-2.5 sm:text-[10px]"
          >
            Open preview
          </button>
        )}
        {onCancel && phase !== 'done' && phase !== 'failed' && (
          <button
            type="button"
            onClick={onCancel}
            className="cut-corner border border-rose-400/40 px-2 py-1 text-[9px] uppercase tracking-wider text-rose-200/90 hover:bg-rose-500/10 sm:px-2.5 sm:text-[10px]"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  )
}
