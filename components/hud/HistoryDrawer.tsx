'use client'

import { useEffect, useState } from 'react'
import { useJarvisStore } from '@/lib/store'
import { fetchMissionEvents, fetchMissions } from '@/lib/sources/live'
import { replayEvents } from '@/lib/sources/demo'

export function HistoryDrawer() {
  const open = useJarvisStore((s) => s.historyOpen)
  const setOpen = useJarvisStore((s) => s.setHistoryOpen)
  const applyEvent = useJarvisStore((s) => s.applyEvent)
  const resetMission = useJarvisStore((s) => s.resetMission)
  const [items, setItems] = useState<Array<{ id: string; brief: string }>>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    fetchMissions()
      .then((data) => setItems(data.missions || []))
      .catch(() => setError('History unavailable (backend offline)'))
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex bg-slate-950/70 backdrop-blur-sm">
      <aside className="holo-panel h-full w-full max-w-md overflow-y-auto border-r border-cyan-400/20 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg tracking-wider">Mission History</h2>
          <button className="text-sm text-cyan-300/70" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
        {error && <p className="text-sm text-amber-300 mb-3">{error}</p>}
        <ul className="space-y-2">
          {items.map((m) => (
            <li key={m.id}>
              <button
                className="w-full text-left rounded-2xl border border-white/5 bg-slate-950/50 px-3 py-3 hover:border-cyan-400/30"
                onClick={async () => {
                  resetMission()
                  setOpen(false)
                  const data = await fetchMissionEvents(m.id)
                  await replayEvents(data.events, applyEvent)
                }}
              >
                <p className="text-sm font-medium line-clamp-2">{m.brief}</p>
                <p className="text-[10px] text-slate-500 mt-1">{m.id}</p>
              </button>
            </li>
          ))}
          {items.length === 0 && !error && (
            <li className="text-sm text-slate-500">No missions yet.</li>
          )}
        </ul>
      </aside>
    </div>
  )
}
