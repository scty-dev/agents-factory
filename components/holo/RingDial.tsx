'use client'

export function RingDial({
  value,
  label,
  size = 88,
  color = '#22d3ee',
}: {
  value: number
  label: string
  size?: number
  color?: string
}) {
  const clamped = Math.max(0, Math.min(100, value))
  const r = (size - 10) / 2
  const c = 2 * Math.PI * r
  const offset = c - (clamped / 100) * c

  return (
    <div className="flex flex-col items-center gap-1" style={{ width: size }}>
      <svg width={size} height={size} className="drop-shadow-[0_0_8px_rgba(34,211,238,0.35)]">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(34,211,238,0.12)"
          strokeWidth="3"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <text
          x="50%"
          y="50%"
          dominantBaseline="middle"
          textAnchor="middle"
          fill="#ecfeff"
          fontSize="14"
          fontFamily="var(--font-display)"
        >
          {Math.round(clamped)}
        </text>
      </svg>
      <span className="holo-label text-[9px]">{label}</span>
    </div>
  )
}
