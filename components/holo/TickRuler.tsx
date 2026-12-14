'use client'

export function TickRuler({ marks = 30 }: { marks?: number }) {
  return (
    <div className="flex items-end justify-between px-2 h-6 border-b border-cyan-400/15">
      {Array.from({ length: marks }, (_, i) => (
        <div key={i} className="flex flex-col items-center gap-0.5">
          <span
            className="w-px bg-cyan-300/50"
            style={{ height: i % 5 === 0 ? 10 : 5, opacity: i % 5 === 0 ? 0.9 : 0.4 }}
          />
          {i % 5 === 0 && (
            <span className="text-[8px] text-cyan-300/50 leading-none">
              {String(i + 1).padStart(2, '0')}
            </span>
          )}
        </div>
      ))}
    </div>
  )
}
