'use client'

import { AgentAvatar } from '@/components/hud/AgentAvatar'
import { useJarvisStore } from '@/lib/store'

const COLUMNS = [
  { id: 'queued', label: 'Queued', match: ['queued'] },
  { id: 'active', label: 'Active', match: ['active', 'review'] },
  { id: 'done', label: 'Done', match: ['done', 'failed'] },
] as const

export function TaskBoard() {
  const tasks = useJarvisStore((s) => s.tasks)
  const roster = useJarvisStore((s) => s.roster)
  const setFocusedAgentId = useJarvisStore((s) => s.setFocusedAgentId)

  const total = tasks.length || 1
  const done = tasks.filter((t) => t.status === 'done').length
  const failed = tasks.filter((t) => t.status === 'failed').length
  const pct = Math.round((done / total) * 100)

  return (
    <section className="holo-panel flex h-full min-h-0 w-full flex-col overflow-hidden">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-cyan-400/10 px-2 py-1.5 sm:gap-3 sm:px-3 sm:py-2">
        <div className="min-w-0">
          <p className="holo-label">Tasks</p>
          <p className="truncate text-[10px] text-cyan-200/50 sm:text-[11px]">
            {done}/{tasks.length} done{failed ? ` · ${failed} failed` : ''}
          </p>
        </div>
        <div className="h-1.5 w-16 max-w-[40%] flex-1 overflow-hidden rounded-full bg-cyan-950/80 sm:w-28 md:w-36">
          <div
            className="h-full rounded-full bg-cyan-400/80 transition-[width] duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-3 gap-1 overflow-hidden p-1.5 sm:gap-2 sm:p-2">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) =>
            (col.match as readonly string[]).includes(t.status),
          )
          return (
            <div
              key={col.id}
              className="flex min-h-0 flex-col overflow-hidden rounded border border-cyan-400/10 bg-slate-950/30"
            >
              <p className="shrink-0 px-2 py-1.5 text-[10px] uppercase tracking-wider text-cyan-400/55">
                {col.label} · {colTasks.length}
              </p>
              <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-1.5 pb-2">
                {colTasks.map((task) => {
                  const owner = roster.find((r) => r.id === task.ownerId)
                  const failedTask = task.status === 'failed'
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => setFocusedAgentId(task.ownerId)}
                      className={`w-full rounded border px-2 py-1.5 text-left ${
                        failedTask
                          ? 'border-rose-400/30 bg-rose-950/30'
                          : 'border-cyan-400/15 bg-slate-950/50 hover:border-cyan-300/35'
                      }`}
                    >
                      <p className="line-clamp-2 text-[11px] text-cyan-50">{task.title}</p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <AgentAvatar member={owner} size={16} />
                        <span className="truncate text-[9px] text-cyan-300/60">
                          {owner?.name || task.ownerId}
                        </span>
                      </div>
                      {task.files && task.files.length > 0 && (
                        <p className="mt-1 truncate font-mono text-[9px] text-cyan-400/40">
                          {task.files.slice(0, 2).join(', ')}
                          {task.files.length > 2 ? '…' : ''}
                        </p>
                      )}
                      {task.dependsOn?.length > 0 && (
                        <p className="mt-0.5 text-[9px] text-cyan-500/35">
                          depends: {task.dependsOn.join(', ')}
                        </p>
                      )}
                    </button>
                  )
                })}
                {colTasks.length === 0 && (
                  <p className="px-1 text-[10px] text-cyan-500/30">Empty</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
