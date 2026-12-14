'use client'

import { useEffect, useState } from 'react'

const GLYPHS = '01<>[]|/\\#*+=ABCDEF'

export function DataStream({ lines = 4, active = false }: { lines?: number; active?: boolean }) {
  const [rows, setRows] = useState<string[]>(() => Array.from({ length: lines }, () => ''))

  useEffect(() => {
    if (!active) return
    const id = setInterval(() => {
      setRows((prev) =>
        prev.map(() =>
          Array.from({ length: 28 }, () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join(
            '',
          ),
        ),
      )
    }, 180)
    return () => clearInterval(id)
  }, [active, lines])

  return (
    <div className="font-mono text-[9px] leading-4 text-cyan-300/45 overflow-hidden h-[4.5rem]">
      {rows.map((row, i) => (
        <div key={i} className="truncate">
          {row || '····························'}
        </div>
      ))}
    </div>
  )
}
