'use client'

export function Reticle({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className="text-cyan-300/70">
      <circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="20" cy="20" r="3" fill="currentColor" />
      <path d="M20 2v6M20 32v6M2 20h6M32 20h6" stroke="currentColor" strokeWidth="1" />
    </svg>
  )
}
