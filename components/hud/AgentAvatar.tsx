'use client'

import type { RosterMember } from '@/lib/types'
import clsx from 'clsx'

export function AgentAvatar({
  member,
  size = 40,
  className,
  ring,
}: {
  member?: Pick<RosterMember, 'name' | 'color' | 'avatar'> | null
  size?: number
  className?: string
  ring?: boolean
}) {
  const color = member?.color || '#22d3ee'
  const initial = (member?.name || '?').slice(0, 1).toUpperCase()

  return (
    <div
      className={clsx(
        'relative shrink-0 overflow-hidden rounded-full bg-slate-950/80',
        className,
      )}
      style={{
        width: size,
        height: size,
        boxShadow: ring ? `0 0 0 1px ${color}88, 0 0 12px ${color}55` : undefined,
        border: `1px solid ${color}66`,
      }}
    >
      {member?.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={member.avatar} alt={member.name} className="h-full w-full object-cover" />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center font-display text-sm"
          style={{ color, background: `${color}18` }}
        >
          {initial}
        </div>
      )}
    </div>
  )
}
