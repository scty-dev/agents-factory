'use client'

import { AnimatePresence, motion } from 'motion/react'
import { JarvisCore } from '@/components/hud/JarvisCore'
import { HoloPanel } from '@/components/holo'
import { AmbientHud } from '@/components/stage/AmbientHud'
import { MissionHeader } from '@/components/mission/MissionHeader'
import { TeamChannel } from '@/components/mission/TeamChannel'
import { AgentMap } from '@/components/mission/AgentMap'
import { TaskBoard } from '@/components/mission/TaskBoard'
import { useJarvisStore } from '@/lib/store'
import { useViewport } from '@/lib/useViewport'

type Step = 'idle' | 'greeting' | 'listening' | 'confirming' | 'running'

export function Stage({
  step,
  micLive = false,
  onActivate,
  onSubmitBrief,
  onForceBuild,
  onCancelMission,
}: {
  step: Step
  micLive?: boolean
  onActivate: () => void
  onSubmitBrief: (brief: string) => void
  onForceBuild?: () => void
  onCancelMission?: () => void
}) {
  const phase = useJarvisStore((s) => s.phase)
  const userLine = useJarvisStore((s) => s.userLine)
  const chatTurns = useJarvisStore((s) => s.chatTurns)
  const setUserLine = useJarvisStore((s) => s.setUserLine)
  const appUrl = useJarvisStore((s) => s.appUrl)
  const view = useJarvisStore((s) => s.view)
  const presentMode = useJarvisStore((s) => s.presentMode)
  const { h: vh, w: vw, isMd } = useViewport()

  const missionView =
    phase === 'planning' ||
    phase === 'building' ||
    phase === 'verifying' ||
    phase === 'briefing' ||
    phase === 'failed' ||
    (phase === 'launching' && view === 'mission') ||
    (phase === 'done' && view === 'mission') ||
    (phase === 'launching' && !appUrl) ||
    (phase === 'done' && !appUrl)

  const conversationView =
    !missionView &&
    (phase === 'standby' ||
      phase === 'conversation' ||
      step === 'listening' ||
      step === 'greeting' ||
      step === 'confirming')

  const idle = step === 'idle' || phase === 'standby'
  const coreSize = Math.round(
    idle
      ? Math.min(420, Math.max(280, Math.min(vh * 0.42, vw * 0.55)))
      : Math.min(220, Math.max(140, vh * 0.22)),
  )
  const recentTurns = chatTurns.slice(-6)

  return (
    <div className="relative h-full w-full min-h-0 overflow-hidden">
      {!missionView && <AmbientHud compact={presentMode || isMd} />}

      <div className="relative z-10 flex h-full min-h-0 flex-col overflow-hidden">
        {missionView ? (
          <div className="flex h-full min-h-0 flex-col gap-1.5 overflow-hidden p-1.5 sm:gap-2 sm:p-2 md:p-3">
            <div className="shrink-0">
              <MissionHeader onCancel={onCancelMission} />
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-1.5 overflow-hidden sm:gap-2 xl:grid-cols-[minmax(0,34%)_minmax(0,1fr)]">
              <div className="min-h-0 max-xl:h-[min(38vh,320px)] xl:h-full">
                <TeamChannel />
              </div>
              <div className="grid min-h-0 grid-rows-[minmax(0,1.2fr)_minmax(0,0.85fr)] gap-1.5 overflow-hidden sm:gap-2 max-xl:min-h-0 max-xl:flex-1">
                <div className="min-h-0 overflow-hidden">
                  <AgentMap />
                </div>
                <div className="min-h-0 overflow-hidden max-xl:min-h-[140px]">
                  <TaskBoard />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
            <div className="pointer-events-none shrink-0" style={{ height: 'clamp(1rem, 8vh, 5.5rem)' }} />
            <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto overflow-x-visible px-3 py-3 sm:px-4">
              <AnimatePresence mode="wait">
                {conversationView && (
                  <motion.div
                    key="conversation"
                    className="flex w-full max-w-3xl flex-col items-center gap-6 sm:gap-10"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    <JarvisCore
                      size={coreSize}
                      bargeIn
                      onActivate={
                        step === 'idle' || phase === 'standby' ? onActivate : undefined
                      }
                    />

                    {(step === 'idle' || phase === 'standby') && (
                      <div className="px-2 text-center">
                        <p className="font-display text-2xl tracking-[0.28em] glow-text sm:text-3xl sm:tracking-[0.35em]">
                          JARVIS
                        </p>
                        <p className="mt-2 text-xs text-cyan-200/60 sm:text-sm">
                          Say “Jarvis” or tap the core to begin
                        </p>
                      </div>
                    )}

                    {recentTurns.length > 0 && (
                      <div className="w-full max-w-full space-y-2">
                        {recentTurns.map((turn, i) => (
                          <HoloPanel
                            key={`${turn.role}-${i}-${turn.text.slice(0, 12)}`}
                            className="px-3 py-2 sm:px-4 sm:py-3"
                            title={turn.role === 'jarvis' ? 'Jarvis' : 'You'}
                          >
                            <p className="text-xs text-cyan-50 sm:text-sm">{turn.text}</p>
                          </HoloPanel>
                        ))}
                      </div>
                    )}

                    {(step === 'listening' || step === 'confirming') && (
                      <form
                        className="holo-panel flex w-full max-w-full flex-col gap-2 px-2 py-2 sm:gap-3 sm:px-3 sm:py-3"
                        onSubmit={(e) => {
                          e.preventDefault()
                          const input = e.currentTarget.elements.namedItem(
                            'brief',
                          ) as HTMLInputElement | null
                          const typed = input?.value.trim() || ''
                          const value = typed || userLine?.trim() || ''
                          if (!value) return
                          onSubmitBrief(value)
                        }}
                      >
                        <div className="flex w-full items-center gap-2 sm:gap-3">
                          <span
                            className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cyan-300/40 sm:h-9 sm:w-9"
                            title={micLive ? 'Microphone on' : 'Waiting for mic'}
                          >
                            {micLive && (
                              <span className="absolute inset-0 animate-ping rounded-full bg-cyan-400/25" />
                            )}
                            <span
                              className="relative h-2.5 w-2.5 rounded-full"
                              style={{
                                background: micLive ? '#22d3ee' : '#64748b',
                                boxShadow: micLive ? '0 0 10px #22d3ee' : undefined,
                              }}
                            />
                          </span>
                          <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <span className="truncate text-[9px] uppercase tracking-[0.2em] text-cyan-300/70 sm:text-[10px] sm:tracking-[0.25em]">
                              {step === 'confirming'
                                ? 'Jarvis is thinking…'
                                : micLive
                                  ? 'Listening — pause when finished'
                                  : 'Starting microphone…'}
                            </span>
                            <input
                              name="brief"
                              value={userLine || ''}
                              onChange={(e) => setUserLine(e.target.value)}
                              placeholder="Describe the app, layout, colours…"
                              className="w-full min-w-0 bg-transparent text-sm text-cyan-50 outline-none placeholder:text-slate-500"
                              autoComplete="off"
                              autoFocus
                              disabled={step === 'confirming'}
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={step === 'confirming'}
                            className="shrink-0 rounded bg-cyan-400 px-2.5 py-1.5 text-xs font-medium text-slate-950 disabled:opacity-50 sm:px-3"
                          >
                            Send
                          </button>
                        </div>
                        {onForceBuild && chatTurns.length > 0 && (
                          <button
                            type="button"
                            onClick={onForceBuild}
                            disabled={step === 'confirming'}
                            className="self-end text-[10px] uppercase tracking-[0.18em] text-cyan-300/80 hover:text-cyan-100 disabled:opacity-50"
                          >
                            Start the build now
                          </button>
                        )}
                      </form>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="pointer-events-none shrink-0" style={{ height: 'clamp(0.75rem, 8vh, 5.5rem)' }} />
          </div>
        )}
      </div>
    </div>
  )
}
