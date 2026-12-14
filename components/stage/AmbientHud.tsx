'use client'

import { useEffect, useState } from 'react'
import { ArcGauge, RingDial, TickRuler, Waveform } from '@/components/holo'
import { AmbientCanvas } from '@/components/ambient/AmbientCanvas'
import { FloatingWidgets } from '@/components/ambient/FloatingWidgets'
import { useJarvisStore } from '@/lib/store'
import { pushMicLevel, pushVoiceLevel } from '@/lib/telemetry'
import { useViewport } from '@/lib/useViewport'

export function AmbientHud({ compact = false }: { compact?: boolean }) {
  // null until mount — avoids SSR/client clock & locale hydration mismatches
  const [now, setNow] = useState<Date | null>(null)
  const [mouse, setMouse] = useState({ x: 0, y: 0 })
  const { isMd, isLg } = useViewport()
  const agentStatus = useJarvisStore((s) => s.agentStatus)
  const metrics = useJarvisStore((s) => s.metrics)
  const phase = useJarvisStore((s) => s.phase)
  const backendLive = useJarvisStore((s) => s.backendLive)
  const voiceAmplitude = useJarvisStore((s) => s.voiceAmplitude)
  const jarvisSpeaking = useJarvisStore((s) => s.jarvisSpeaking)

  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      setMouse({
        x: (e.clientX / window.innerWidth - 0.5) * 16,
        y: (e.clientY / window.innerHeight - 0.5) * 12,
      })
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  useEffect(() => {
    if (jarvisSpeaking) pushVoiceLevel(voiceAmplitude)
    else pushMicLevel(voiceAmplitude)
  }, [voiceAmplitude, jarvisSpeaking])

  const activeAgents = Object.values(agentStatus).filter(
    (s) => s === 'thinking' || s === 'working',
  ).length

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <AmbientCanvas active={!compact} />
      {!compact && <FloatingWidgets mouse={mouse} />}

      <div className="absolute left-2 top-2 z-20 max-w-[42vw] sm:left-4 sm:top-4 sm:max-w-none md:left-5 md:top-5">
        <div className="holo-panel px-2.5 py-2 sm:min-w-[140px] sm:px-4 sm:py-3">
          <p className="holo-label mb-0.5 hidden sm:block">Chronometer</p>
          <p className="font-display text-sm tracking-widest glow-text sm:text-xl">
            {now
              ? now.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: isMd ? undefined : '2-digit',
                })
              : '\u00a0'}
          </p>
          <p className="mt-0.5 hidden text-[10px] text-cyan-200/50 sm:mt-1 sm:block">
            {now
              ? now.toLocaleDateString(undefined, {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })
              : '\u00a0'}
          </p>
        </div>
      </div>

      <div className="absolute right-2 top-2 z-20 max-w-[46vw] sm:right-4 sm:top-4 md:right-5 md:top-5">
        <div className="holo-panel px-2 py-1.5 sm:px-3 sm:py-2">
          <p className="holo-label mb-1 hidden sm:mb-2 sm:block">Signal</p>
          <div className="hidden sm:block">
            <Waveform bars={isLg ? 10 : 16} />
          </div>
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{
                background: backendLive ? '#34d399' : '#64748b',
                boxShadow: backendLive ? '0 0 8px #34d399' : undefined,
              }}
            />
            <span className="truncate text-[9px] uppercase tracking-widest text-cyan-200/60 sm:text-[10px]">
              {backendLive ? 'Link live' : 'Offline / rehearsal'}
            </span>
          </div>
        </div>
      </div>

      <div className="absolute bottom-2 left-2 z-20 max-w-[min(100%-1rem,420px)] sm:bottom-4 sm:left-4 md:bottom-5 md:left-5">
        <div className="holo-panel flex items-end gap-2 px-2 py-2 sm:gap-3 sm:px-3 sm:py-3">
          {!isMd && <RingDial value={Math.min(100, activeAgents * 20)} label="Crew" size={56} />}
          {!isLg && (
            <ArcGauge
              value={metrics.files}
              max={Math.max(8, metrics.files)}
              label="Files"
              width={88}
            />
          )}
          <div className="min-w-0 pb-0.5">
            <p className="holo-label mb-0.5">Phase</p>
            <p className="truncate font-display text-xs uppercase tracking-[0.14em] text-cyan-100 sm:text-sm sm:tracking-[0.18em]">
              {phase}
            </p>
            <p className="mt-0.5 text-[9px] text-cyan-300/50 sm:mt-1 sm:text-[10px]">
              Msgs {metrics.messages} · Done {metrics.tasksDone}
            </p>
          </div>
        </div>
      </div>

      <div className="absolute bottom-4 right-14 z-10 hidden w-40 opacity-50 lg:block xl:right-20 xl:w-48">
        <TickRuler marks={18} />
      </div>
    </div>
  )
}
