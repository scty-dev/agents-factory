'use client'

/** Amplitude via CSS --voice-level — no React re-renders on audio frames. */
export function Waveform({ bars = 16 }: { bars?: number }) {
  return (
    <div className="flex h-9 items-end gap-[3px] px-1">
      {Array.from({ length: bars }, (_, i) => {
        const floor = 4 + (i % 5) * 2
        return (
          <span
            key={i}
            className="w-[3px] rounded-full bg-cyan-300/80 shadow-[0_0_6px_rgba(34,211,238,0.4)]"
            style={{
              height: `max(${floor}px, calc(${floor}px + var(--voice-level) * ${18 + (i % 4) * 4}px))`,
            }}
          />
        )
      })}
    </div>
  )
}
