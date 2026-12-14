'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AgentAvatar } from '@/components/hud/AgentAvatar'
import { TypewriterText } from '@/components/holo'
import { useJarvisStore } from '@/lib/store'
import type { FeedItem, RosterMember } from '@/lib/types'

function originTag(member?: RosterMember) {
  if (!member || member.origin === 'team') return null
  if (/\(hosting\)|\(extern\)/i.test(`${member.role} ${member.title || ''}`)) return null
  return '(hosting)'
}

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'discussion', label: 'Talk' },
  { id: 'handoff', label: 'Handoff' },
  { id: 'file', label: 'Files' },
] as const

function hexToRgba(hex: string, alpha: number) {
  const h = hex.replace('#', '')
  if (h.length !== 6) return `rgba(56, 189, 248, ${alpha})`
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function kindLabel(kind: FeedItem['kind']) {
  switch (kind) {
    case 'jarvis':
      return 'jarvis'
    case 'file':
      return 'file'
    case 'command':
      return 'cmd'
    case 'handoff':
      return 'handoff'
    case 'consult':
      return 'consult'
    case 'report':
      return 'report'
    case 'delegation':
      return 'delegate'
    case 'revision':
      return 'revision'
    case 'system':
      return 'system'
    default:
      return 'talk'
  }
}

function memberOf(roster: RosterMember[], id?: string) {
  if (!id) return undefined
  return roster.find((r) => r.id === id)
}

function FeedCard({
  item,
  roster,
}: {
  item: FeedItem
  roster: RosterMember[]
}) {
  const from = memberOf(roster, item.from)
  const to = memberOf(roster, item.to)
  const color = from?.color || (item.kind === 'jarvis' ? '#38bdf8' : '#64748b')
  const toColor = to?.color || '#94a3b8'

  if (item.kind === 'revision') {
    return (
      <div className="relative my-3 flex items-center gap-3 px-1">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
        <span className="shrink-0 rounded-full border border-cyan-300/40 bg-cyan-400/10 px-3 py-0.5 text-[10px] uppercase tracking-[0.2em] text-cyan-100">
          {item.text || 'Revision'}
        </span>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
      </div>
    )
  }

  if (item.kind === 'handoff') {
    return (
      <article
        className="rounded-lg border border-dashed px-3 py-2.5"
        style={{
          borderColor: hexToRgba(color, 0.45),
          background: `linear-gradient(90deg, ${hexToRgba(color, 0.12)}, ${hexToRgba(toColor, 0.12)})`,
        }}
      >
        <div className="mb-1.5 flex items-center gap-2">
          <AgentAvatar member={from || { name: item.from, color, avatar: undefined }} size={22} />
          <span className="text-xs font-semibold" style={{ color }}>
            {from?.name || item.from}
          </span>
          {originTag(from) && (
            <span className="text-[9px] text-cyan-400/45">{originTag(from)}</span>
          )}
          <span className="text-cyan-300/70">→</span>
          <AgentAvatar
            member={to || { name: item.to || 'team', color: toColor, avatar: undefined }}
            size={22}
          />
          <span className="text-xs font-semibold" style={{ color: toColor }}>
            {to?.name || item.to}
          </span>
          <span className="ml-auto text-[9px] uppercase tracking-wider text-cyan-400/50">
            handoff
          </span>
        </div>
        <p className="text-[12px] leading-relaxed text-cyan-100/90">
          <TypewriterText text={item.text} />
        </p>
      </article>
    )
  }

  if (item.kind === 'consult') {
    return (
      <article
        className="rounded-lg border px-3 py-2.5"
        style={{
          borderColor: hexToRgba(color, 0.4),
          background: hexToRgba(color, 0.08),
          boxShadow: `inset 3px 0 0 ${color}`,
        }}
      >
        <div className="mb-1 flex items-center gap-2">
          <span
            className="flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-slate-950"
            style={{ background: color }}
          >
            ?
          </span>
          <AgentAvatar member={from || { name: item.from, color, avatar: undefined }} size={20} />
          <span className="text-xs font-medium" style={{ color }}>
            {from?.name || item.from}
          </span>
          {originTag(from) && (
            <span className="text-[9px] text-cyan-400/45">{originTag(from)}</span>
          )}
          {item.to && item.to !== 'team' && (
            <span className="truncate text-[10px] text-cyan-300/45">→ {to?.name || item.to}</span>
          )}
          <span className="ml-auto text-[9px] uppercase tracking-wider text-cyan-400/45">
            consult
          </span>
        </div>
        <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-cyan-50/90">
          <TypewriterText text={item.text} />
        </p>
      </article>
    )
  }

  if (item.kind === 'file') {
    return (
      <article
        className="flex items-center gap-2 rounded border px-2.5 py-1.5"
        style={{
          borderColor: hexToRgba(color, 0.35),
          background: hexToRgba(color, 0.06),
        }}
      >
        <span className="text-[11px]" style={{ color }}>
          ▣
        </span>
        <span className="font-mono text-[11px] text-cyan-100/90">
          {item.meta?.path || item.text}
        </span>
        <span className="ml-auto truncate text-[10px]" style={{ color }}>
          {from?.name || item.from}
        </span>
      </article>
    )
  }

  if (item.kind === 'command') {
    const ok = item.meta?.ok
    return (
      <article
        className={`flex flex-wrap items-center gap-2 rounded-full border px-3 py-1.5 ${
          ok
            ? 'border-emerald-400/30 bg-emerald-500/10'
            : 'border-rose-400/30 bg-rose-500/10'
        }`}
      >
        <span
          className={`text-[10px] uppercase tracking-wider ${
            ok ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {ok ? '✓ cmd' : '✕ cmd'}
        </span>
        <span className="text-[11px] text-cyan-100/85">{item.meta?.label || item.text}</span>
        <span className="ml-auto text-[10px] text-cyan-300/50">{from?.name || item.from}</span>
      </article>
    )
  }

  if (item.kind === 'jarvis' || item.from === 'jarvis') {
    return (
      <article className="rounded-lg border border-cyan-300/25 bg-cyan-400/5 px-3 py-2.5 shadow-[inset_0_0_24px_rgba(56,189,248,0.06)]">
        <div className="mb-1 flex items-center justify-center gap-2">
          <span className="text-[9px] uppercase tracking-[0.25em] text-cyan-300/70">
            Jarvis · Mission Host (hosting)
          </span>
        </div>
        <p className="text-center text-[12px] leading-relaxed text-cyan-50">
          <TypewriterText text={item.text} cps={42} />
        </p>
      </article>
    )
  }

  const isAction = item.kind === 'delegation' || item.kind === 'report'
  const useType =
    item.kind === 'discussion' || item.kind === 'report' || item.kind === 'delegation'
  return (
    <article
      className="rounded-lg border px-2.5 py-2"
      style={{
        borderColor: hexToRgba(color, 0.35),
        background: hexToRgba(color, 0.09),
        boxShadow: `inset 3px 0 0 ${color}`,
      }}
    >
      <div className="mb-1 flex items-center gap-2">
        <AgentAvatar member={from || { name: item.from, color, avatar: undefined }} size={20} />
        <span className="text-xs font-medium" style={{ color }}>
          {from?.name || item.from}
        </span>
        {(from?.title || originTag(from)) && (
          <span className="truncate text-[10px] text-cyan-300/40">
            {from?.title || originTag(from)}
          </span>
        )}
        <span className="text-[9px] uppercase tracking-wider text-cyan-400/45">
          {kindLabel(item.kind)}
        </span>
        {item.to && item.to !== 'team' && (
          <span className="truncate text-[10px] text-cyan-300/40">→ {to?.name || item.to}</span>
        )}
        {isAction && (
          <span className="ml-auto rounded bg-slate-900/50 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-cyan-200/60">
            action
          </span>
        )}
      </div>
      <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-cyan-50/90">
        {useType ? <TypewriterText text={item.text} /> : item.text}
      </p>
    </article>
  )
}

export function TeamChannel() {
  const feed = useJarvisStore((s) => s.feed)
  const roster = useJarvisStore((s) => s.roster)
  const agentActivity = useJarvisStore((s) => s.agentActivity)
  const agentStatus = useJarvisStore((s) => s.agentStatus)
  const channelFilter = useJarvisStore((s) => s.channelFilter)
  const setChannelFilter = useJarvisStore((s) => s.setChannelFilter)
  const focusedAgentId = useJarvisStore((s) => s.focusedAgentId)
  const setFocusedAgentId = useJarvisStore((s) => s.setFocusedAgentId)

  const scroller = useRef<HTMLDivElement>(null)
  const [pinnedBottom, setPinnedBottom] = useState(true)

  const items = useMemo(() => {
    return feed.filter((item) => {
      if (item.kind === 'revision') return channelFilter === 'all' || !focusedAgentId
      if (focusedAgentId && item.from !== focusedAgentId && item.to !== focusedAgentId) {
        return false
      }
      if (channelFilter === 'all' || focusedAgentId) return true
      if (channelFilter === 'discussion') {
        return ['discussion', 'consult', 'report', 'jarvis', 'delegation'].includes(item.kind)
      }
      if (channelFilter === 'handoff') return item.kind === 'handoff'
      if (channelFilter === 'file') return item.kind === 'file' || item.kind === 'command'
      return item.from === channelFilter
    })
  }, [feed, channelFilter, focusedAgentId])

  useEffect(() => {
    if (!pinnedBottom || !scroller.current) return
    scroller.current.scrollTop = scroller.current.scrollHeight
  }, [items, pinnedBottom])

  const typing = Object.entries(agentActivity)
    .filter(([, a]) => a)
    .map(([id, activity]) => {
      const m = roster.find((r) => r.id === id)
      return { id, name: m?.name || id, activity, status: agentStatus[id] }
    })

  return (
    <section className="holo-panel flex h-full min-h-0 w-full flex-col overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-cyan-400/10 px-2 py-1.5 sm:px-3 sm:py-2">
        <div className="min-w-0">
          <p className="holo-label">Team channel</p>
          <p className="text-[10px] text-cyan-200/50 sm:text-[11px]">{items.length} events</p>
        </div>
        <div className="flex max-w-full flex-wrap justify-end gap-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFocusedAgentId(null)
                setChannelFilter(f.id)
              }}
              className={`rounded px-2 py-0.5 text-[10px] uppercase tracking-wider ${
                channelFilter === f.id && !focusedAgentId
                  ? 'bg-cyan-400/20 text-cyan-100'
                  : 'text-cyan-400/50 hover:text-cyan-200'
              }`}
            >
              {f.label}
            </button>
          ))}
          {focusedAgentId && (
            <button
              type="button"
              onClick={() => setFocusedAgentId(null)}
              className="rounded bg-cyan-400/20 px-2 py-0.5 text-[10px] uppercase tracking-wider text-cyan-100"
            >
              {roster.find((r) => r.id === focusedAgentId)?.name || focusedAgentId} ×
            </button>
          )}
        </div>
      </header>

      <div
        ref={scroller}
        className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3"
        onScroll={(e) => {
          const el = e.currentTarget
          const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48
          setPinnedBottom(nearBottom)
        }}
      >
        {items.map((item) => (
          <FeedCard key={item.id} item={item} roster={roster} />
        ))}
        {items.length === 0 && (
          <p className="px-2 text-xs text-cyan-400/40">Waiting for team traffic…</p>
        )}
      </div>

      {typing.length > 0 && (
        <footer className="shrink-0 border-t border-cyan-400/10 px-3 py-2">
          {typing.map((t) => (
            <p key={t.id} className="truncate text-[11px] text-cyan-300/70">
              <span className="text-cyan-200">{t.name}</span> — {t.activity}
            </p>
          ))}
        </footer>
      )}
    </section>
  )
}
