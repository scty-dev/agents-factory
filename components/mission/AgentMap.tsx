'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AgentAvatar } from '@/components/hud/AgentAvatar'
import { useJarvisStore } from '@/lib/store'

function ellipsePos(index: number, total: number, rx: number, ry: number) {
  const angle = (index / Math.max(total, 1)) * Math.PI * 2 - Math.PI / 2
  return { x: Math.cos(angle) * rx, y: Math.sin(angle) * ry, angle }
}

export function AgentMap() {
  const roster = useJarvisStore((s) => s.roster)
  const agentStatus = useJarvisStore((s) => s.agentStatus)
  const agentActivity = useJarvisStore((s) => s.agentActivity)
  const handoffs = useJarvisStore((s) => s.handoffs)
  const messages = useJarvisStore((s) => s.messages)
  const tasks = useJarvisStore((s) => s.tasks)
  const focusedAgentId = useJarvisStore((s) => s.focusedAgentId)
  const setFocusedAgentId = useJarvisStore((s) => s.setFocusedAgentId)

  const wrapRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 400, h: 260 })

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect
      if (!r) return
      setSize({ w: Math.max(1, r.width), h: Math.max(1, r.height) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const agents = useMemo(() => roster.filter((m) => m.id !== 'jarvis'), [roster])
  const jarvis = roster.find((m) => m.id === 'jarvis')

  const nodeW = Math.round(Math.min(120, Math.max(72, size.w * 0.18)))
  const avatarOuter = Math.round(Math.min(64, Math.max(36, Math.min(size.w, size.h) * 0.14)))
  const avatarCenter = Math.round(avatarOuter * 1.2)
  const showDetails = size.w >= 360 && size.h >= 220

  // Keep node labels + rings inside the panel (extra top pad so avatars aren't clipped)
  const padX = Math.max(nodeW / 2 + 8, size.w * 0.16)
  const padY = Math.max(showDetails ? 64 : 48, size.h * 0.26, avatarOuter / 2 + 20)
  const rx = Math.max(24, size.w / 2 - padX)
  const ry = Math.max(24, size.h / 2 - padY)
  const cx = size.w / 2
  const cy = size.h / 2

  const positions = useMemo(
    () =>
      Object.fromEntries(
        agents.map((a, i) => [a.id, ellipsePos(i, agents.length, rx, ry)]),
      ) as Record<string, { x: number; y: number; angle: number }>,
    [agents, rx, ry],
  )

  const recentHandoffs = handoffs.slice(-3)
  const lastMsg = messages[messages.length - 1]
  const speakingId = lastMsg?.from

  return (
    <section ref={wrapRef} className="holo-panel relative h-full min-h-0 w-full overflow-hidden">
      <header className="absolute left-2 top-1.5 z-10 sm:left-3 sm:top-2">
        <p className="holo-label">Agent map</p>
      </header>

      <svg className="pointer-events-none absolute inset-0 h-full w-full">
        <ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill="none"
          stroke="rgba(34,211,238,0.12)"
          strokeDasharray="4 8"
        />
        {agents.map((a) => {
          const p = positions[a.id]
          if (!p) return null
          return (
            <line
              key={`spoke-${a.id}`}
              x1={cx}
              y1={cy}
              x2={cx + p.x}
              y2={cy + p.y}
              stroke="rgba(34,211,238,0.08)"
              strokeWidth="1"
            />
          )
        })}
        {recentHandoffs.map((h) => {
          const from = positions[h.from]
          const to = positions[h.to]
          if (!from || !to) return null
          const x1 = cx + from.x
          const y1 = cy + from.y
          const x2 = cx + to.x
          const y2 = cy + to.y
          return (
            <g key={h.id}>
              <path
                d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                fill="none"
                stroke="rgba(103,232,249,0.45)"
                strokeWidth="1.5"
                strokeDasharray="5 5"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="40"
                  to="0"
                  dur="1.2s"
                  repeatCount="indefinite"
                />
              </path>
            </g>
          )
        })}
      </svg>

      <button
        type="button"
        className="absolute left-1/2 top-1/2 z-[2] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
        style={{ width: nodeW + 8 }}
        onClick={() => setFocusedAgentId(focusedAgentId === 'jarvis' ? null : 'jarvis')}
      >
        <div className={speakingId === 'jarvis' ? 'rounded-full ring-2 ring-cyan-300/70' : ''}>
          <AgentAvatar member={jarvis} size={avatarCenter} ring />
        </div>
        {showDetails && (
          <>
            <p className="mt-1 truncate text-[10px] text-cyan-50 sm:text-xs">Jarvis</p>
            <p className="text-[8px] uppercase tracking-wider text-cyan-300/60 sm:text-[9px]">
              Mission Host (hosting)
            </p>
          </>
        )}
      </button>

      {agents.map((agent) => {
        const pos = positions[agent.id]
        if (!pos) return null
        const status = agentStatus[agent.id] || 'idle'
        const activity = agentActivity[agent.id]
        const task = tasks.find((t) => t.ownerId === agent.id && t.status === 'active')
        const busy = status === 'working' || status === 'thinking'
        const focused = focusedAgentId === agent.id
        const speaking = speakingId === agent.id

        return (
          <button
            key={agent.id}
            type="button"
            className={`absolute z-[2] -translate-x-1/2 -translate-y-1/2 text-center ${
              focused ? 'opacity-100' : focusedAgentId ? 'opacity-45' : 'opacity-100'
            }`}
            style={{ left: cx + pos.x, top: cy + pos.y, width: nodeW }}
            onClick={() => setFocusedAgentId(focused ? null : agent.id)}
          >
            <div className="relative mx-auto w-fit">
              {busy && (
                <div
                  className="spin-slow absolute -inset-0.5 rounded-full border border-cyan-300/35 sm:-inset-1"
                  style={{ borderTopColor: agent.color }}
                />
              )}
              <div className={speaking ? 'rounded-full ring-2 ring-cyan-200/80' : ''}>
                <AgentAvatar member={agent} size={avatarOuter} ring />
              </div>
            </div>
            {showDetails && (
              <>
                <p className="mt-0.5 truncate text-[10px] text-cyan-50 sm:mt-1 sm:text-[11px]">
                  {agent.name}
                </p>
                <p className="truncate text-[8px] text-cyan-300/50 sm:text-[9px]">
                  {agent.title || agent.role}
                  {agent.origin !== 'team' &&
                  !/\(hosting\)/i.test(`${agent.title || ''} ${agent.role}`)
                    ? ' (hosting)'
                    : ''}
                </p>
                <p
                  className="text-[8px] uppercase tracking-wider sm:text-[9px]"
                  style={{ color: agent.color }}
                >
                  {status}
                </p>
                {(activity || task) && size.h > 260 && (
                  <p className="mt-0.5 line-clamp-1 text-[8px] text-cyan-200/55 sm:line-clamp-2 sm:text-[9px]">
                    {activity || task?.title}
                  </p>
                )}
              </>
            )}
          </button>
        )
      })}
    </section>
  )
}
