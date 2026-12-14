'use client'

import { useEffect, useRef, useState } from 'react'
import { useJarvisStore } from '@/lib/store'
import {
  startTelemetry,
  subscribeTelemetry,
  type TelemetrySnapshot,
} from '@/lib/telemetry'

function Sparkline({ data, color = '#22d3ee' }: { data: number[]; color?: string }) {
  const w = 100
  const h = 32
  const max = Math.max(0.01, ...data)
  const pts = data
    .map((v, i) => {
      const x = (i / Math.max(1, data.length - 1)) * w
      const y = h - (v / max) * (h - 4) - 2
      return `${x},${y}`
    })
    .join(' ')
  return (
    <svg width={w} height={h} className="max-w-full overflow-visible">
      <polyline fill="none" stroke={color} strokeWidth="1.5" points={pts} />
    </svg>
  )
}

export function FloatingWidgets({ mouse }: { mouse: { x: number; y: number } }) {
  const backendLive = useJarvisStore((s) => s.backendLive)
  const dockerAvailable = useJarvisStore((s) => s.dockerAvailable)
  const voiceConfigured = useJarvisStore((s) => s.voiceConfigured)
  const [snap, setSnap] = useState<TelemetrySnapshot | null>(null)
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    startTelemetry()
    const off = subscribeTelemetry(setSnap)
    return () => {
      off()
    }
  }, [])

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [snap?.log.length])

  const health = snap?.health
  const parallax = (factor: number) => ({
    transform: `translate3d(${mouse.x * factor}px, ${mouse.y * factor}px, 0)`,
  })

  return (
    <div className="pointer-events-none absolute inset-0 overflow-visible">
      <div
        className="absolute left-[max(0.75rem,4%)] top-[clamp(5.5rem,18vh,9rem)] max-w-[28vw] float-drift"
        style={{ ...parallax(-4), animationDelay: '0s' }}
      >
        <div className="rounded border border-cyan-400/20 bg-slate-950/55 px-2.5 py-1.5">
          <p className="holo-label mb-1">Mic level</p>
          <Sparkline data={snap?.micHistory || []} color="#67e8f9" />
        </div>
      </div>

      <div
        className="absolute right-[max(0.75rem,4%)] top-[clamp(5.5rem,20vh,9.5rem)] max-w-[28vw] float-drift"
        style={{ ...parallax(5), animationDelay: '1.1s' }}
      >
        <div className="rounded border border-cyan-400/20 bg-slate-950/55 px-2.5 py-1.5">
          <p className="holo-label mb-1">Voice spectrum</p>
          <Sparkline data={snap?.voiceHistory || []} color="#a78bfa" />
        </div>
      </div>

      <div
        className="absolute bottom-[clamp(6rem,22vh,10rem)] left-[max(0.75rem,3%)] max-w-[30vw] float-drift"
        style={{ ...parallax(-3), animationDelay: '0.6s' }}
      >
        <div className="rounded border border-cyan-400/20 bg-slate-950/55 px-2.5 py-1.5">
          <p className="holo-label mb-1">Link latency</p>
          <p className="truncate text-[11px] text-cyan-100">
            Agents{' '}
            <span className="text-cyan-300">
              {health?.agentsMs != null ? `${health.agentsMs}ms` : '—'}
            </span>
          </p>
          <p className="truncate text-[11px] text-cyan-100">
            Kokoro{' '}
            <span className="text-cyan-300">
              {health?.kokoroMs != null ? `${health.kokoroMs}ms` : '—'}
            </span>
          </p>
        </div>
      </div>

      <div
        className="absolute bottom-[clamp(6rem,24vh,11rem)] right-[max(0.75rem,3%)] max-w-[30vw] float-drift"
        style={{ ...parallax(4), animationDelay: '1.6s' }}
      >
        <div className="rounded border border-cyan-400/20 bg-slate-950/55 px-2.5 py-1.5">
          <p className="holo-label mb-1">Services</p>
          {[
            ['Model', backendLive || health?.modelConfigured],
            ['Docker', dockerAvailable ?? health?.dockerAvailable],
            ['Voice', voiceConfigured ?? health?.voiceConfigured],
          ].map(([label, ok]) => (
            <p key={String(label)} className="flex items-center gap-2 text-[11px] text-cyan-100/80">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: ok ? '#34d399' : '#64748b' }}
              />
              {label as string}
            </p>
          ))}
        </div>
      </div>

      <div
        className="absolute right-[max(1rem,8%)] top-[clamp(14rem,52vh,22rem)] w-[min(11rem,24vw)] float-drift"
        style={{ ...parallax(2), animationDelay: '2s' }}
      >
        <div className="rounded border border-cyan-400/20 bg-slate-950/55 px-2 py-1.5">
          <p className="holo-label mb-1 px-1">System log</p>
          <div ref={logRef} className="h-14 overflow-hidden text-[9px] leading-4 text-cyan-300/45">
            {(snap?.log || []).slice(-6).map((line, i) => (
              <p key={`${line}-${i}`} className="truncate px-1">
                {line}
              </p>
            ))}
          </div>
        </div>
      </div>

    </div>
  )
}
