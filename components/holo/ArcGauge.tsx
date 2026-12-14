'use client'

export function ArcGauge({
  value,
  max = 100,
  label,
  width = 120,
}: {
  value: number
  max?: number
  label: string
  width?: number
}) {
  const pct = Math.max(0, Math.min(1, value / max))
  const r = 46
  const circ = Math.PI * r
  const dash = circ * pct

  return (
    <div className="flex flex-col items-center">
      <svg width={width} height={70} viewBox="0 0 120 70">
        <path
          d="M 14 62 A 46 46 0 0 1 106 62"
          fill="none"
          stroke="rgba(34,211,238,0.15)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M 14 62 A 46 46 0 0 1 106 62"
          fill="none"
          stroke="#22d3ee"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          className="drop-shadow-[0_0_6px_#22d3ee]"
        />
        <text x="60" y="58" textAnchor="middle" fill="#a5f3fc" fontSize="12">
          {Math.round(value)}
        </text>
      </svg>
      <span className="holo-label text-[9px] -mt-1">{label}</span>
    </div>
  )
}
