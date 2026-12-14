'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Stage } from '@/components/stage/Stage'
import { AppReveal } from '@/components/stage/AppReveal'
import { SettingsMenu } from '@/components/hud/SettingsMenu'
import { TeamEditor } from '@/components/hud/TeamEditor'
import { HistoryDrawer } from '@/components/hud/HistoryDrawer'
import { VoiceSettings } from '@/components/hud/VoiceSettings'
import { FailedPanel } from '@/components/mission/FailedPanel'
import { effectiveMode, hydrateRoster, useJarvisStore } from '@/lib/store'
import { jarvisForChat, rosterForApi } from '@/lib/roster'
import { nextDemoChat, runDemoMission } from '@/lib/sources/demo'
import { fetchStatus, runLiveMission, sendChat, type ChatMessage } from '@/lib/sources/live'
import { pushLog } from '@/lib/telemetry'
import {
  getApiBase,
  getPresenterName,
  getSpeaker,
  greetingForHour,
  greetingText,
  JarvisVoice,
  speakText,
  speechSupported,
} from '@/lib/voice'

type ConversationStep = 'idle' | 'greeting' | 'listening' | 'confirming' | 'running'
type ChatMode = 'build' | 'revision'

const TRANSLATOR_SEED =
  'I need a Translator Tehnic ↔ Birocrație ↔ Executiv for consultants: paste tech tickets into polite ministry updates, or long institutional emails into three clear bullets, and the reverse.'

export function JarvisApp() {
  const phase = useJarvisStore((s) => s.phase)
  const roster = useJarvisStore((s) => s.roster)
  const applyEvent = useJarvisStore((s) => s.applyEvent)
  const setUserLine = useJarvisStore((s) => s.setUserLine)
  const appendChatTurn = useJarvisStore((s) => s.appendChatTurn)
  const clearChatTurns = useJarvisStore((s) => s.clearChatTurns)
  const setBackendLive = useJarvisStore((s) => s.setBackendLive)
  const setDockerAvailable = useJarvisStore((s) => s.setDockerAvailable)
  const setVoiceConfigured = useJarvisStore((s) => s.setVoiceConfigured)
  const resetMission = useJarvisStore((s) => s.resetMission)
  const cancelMission = useJarvisStore((s) => s.cancelMission)
  const beginRevisionPass = useJarvisStore((s) => s.beginRevisionPass)
  const restoreLastMission = useJarvisStore((s) => s.restoreLastMission)
  const voiceFx = useJarvisStore((s) => s.voiceFx)
  const voiceId = useJarvisStore((s) => s.voiceId)
  const voiceLang = useJarvisStore((s) => s.voiceLang)
  const brief = useJarvisStore((s) => s.brief)

  const [step, setStep] = useState<ConversationStep>('idle')
  const [micLive, setMicLive] = useState(false)
  const voiceRef = useRef<JarvisVoice | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const lastSpoken = useRef<string>('')
  const beginRef = useRef<() => void>(() => undefined)
  const beginRevisionAskRef = useRef<() => void>(() => undefined)
  const armRevisionWakeRef = useRef<() => Promise<void>>(async () => undefined)
  const missionBusy = useRef(false)
  const chatBusy = useRef(false)
  const lastBriefRef = useRef('')
  const chatMessages = useRef<ChatMessage[]>([])
  const chatMode = useRef<ChatMode>('build')

  useEffect(() => {
    hydrateRoster()
    restoreLastMission()
  }, [restoreLastMission])

  useEffect(() => {
    // Best-effort: warm AudioContext after first user gesture elsewhere;
    // also prefetch TTS path once the page is up.
    const warm = () => void getSpeaker().warm()
    window.addEventListener('pointerdown', warm, { once: true })
    window.addEventListener('keydown', warm, { once: true })
    const t = window.setTimeout(warm, 1200)
    return () => {
      window.removeEventListener('pointerdown', warm)
      window.removeEventListener('keydown', warm)
      clearTimeout(t)
    }
  }, [])

  useEffect(() => {
    const voice = new JarvisVoice()
    voiceRef.current = voice
    voice.setLang(voiceLang)
    const off = voice.onListeningStatus((s) => setMicLive(s.listening))
    return () => {
      off()
      voice.destroy()
      voiceRef.current = null
    }
  }, [])

  useEffect(() => {
    voiceRef.current?.setLang(voiceLang)
  }, [voiceLang])

  useEffect(() => {
    fetchStatus()
      .then((s) => {
        setBackendLive(Boolean(s.live && s.modelConfigured))
        setDockerAvailable(Boolean(s.dockerAvailable))
        setVoiceConfigured(Boolean(s.voiceConfigured))
        pushLog(
          s.live
            ? `Live ready · ${s.model || (s.local?.reachable ? 'local model' : 'model')}`
            : 'Rehearsal mode · no model key',
        )
      })
      .catch(() => {
        setBackendLive(false)
        setDockerAvailable(false)
        setVoiceConfigured(false)
        pushLog('Agents unreachable')
      })
  }, [setBackendLive, setDockerAvailable, setVoiceConfigured])

  useEffect(() => {
    const speaker = getSpeaker()
    speaker.setFxEnabled(voiceFx)
    speaker.setVoice(voiceId)

    let lastAmpWrite = 0
    const offAmp = speaker.onAmplitude((level) => {
      document.documentElement.style.setProperty('--voice-level', String(level))
      const now = performance.now()
      if (now - lastAmpWrite > 120) {
        lastAmpWrite = now
        useJarvisStore.getState().setVoiceAmplitude(level)
      }
    })

    const offSpeak = speaker.onSpeaking((speaking) => {
      useJarvisStore.getState().setJarvisSpeaking(speaking)
      const voice = voiceRef.current
      if (speaking) voice?.muteWhileSpeaking()
      else voice?.unmuteAfterSpeaking()
      if (!speaking) {
        document.documentElement.style.setProperty('--voice-level', '0')
        useJarvisStore.getState().setVoiceAmplitude(0)
      }
    })

    return () => {
      offAmp()
      offSpeak()
    }
  }, [voiceFx, voiceId])

  const speak = useCallback(async (text: string, cacheKey?: string) => {
    if (!text || lastSpoken.current === text) return
    lastSpoken.current = text
    useJarvisStore.setState({ jarvisLine: text })
    const useCache =
      cacheKey && getPresenterName().toLowerCase() === 'emil' ? cacheKey : undefined
    await speakText(text, getApiBase(), { cacheKey: useCache })
  }, [])

  const startMission = useCallback(
    async (missionBrief: string, opts?: { parentMissionId?: string }) => {
      if (missionBusy.current) return
      missionBusy.current = true
      lastBriefRef.current = missionBrief
      chatMode.current = 'build'

      voiceRef.current?.stopListening()
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      const parentMissionId = opts?.parentMissionId
      if (!parentMissionId) {
        resetMission()
      }
      // Leave conversation stack behind so the last chat line is not repeated under the HUD.
      clearChatTurns()
      useJarvisStore.setState({ jarvisLine: null, userLine: null })
      setStep('running')
      useJarvisStore.setState({ phase: 'briefing', brief: missionBrief })
      pushLog(
        parentMissionId
          ? `Revision start · ${missionBrief.slice(0, 48)}`
          : `Mission start · ${missionBrief.slice(0, 48)}`,
      )

      const preferLive = effectiveMode() === 'live'

      try {
        if (preferLive) {
          await runLiveMission(
            {
              brief: missionBrief,
              roster: rosterForApi(roster),
              presenterName: getPresenterName(),
              parentMissionId,
            },
            (event) => {
              if (event.type === 'jarvis.say') {
                // Start TTS before painting the line to hide fetch latency.
                void speakText(event.text, getApiBase())
              }
              applyEvent(event)
            },
            controller.signal,
          )
        } else {
          await runDemoMission(
            missionBrief,
            roster,
            (event) => {
              if (event.type === 'jarvis.say') {
                void speakText(event.text, getApiBase())
              }
              applyEvent(event)
            },
            controller.signal,
            { parentMissionId },
          )
        }
      } catch (error) {
        if ((error as Error).message === 'aborted') {
          cancelMission()
        } else if (preferLive) {
          applyEvent({
            type: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'Live mission failed — switch to Rehearsal or add a model key.',
          })
          applyEvent({ type: 'phase.changed', phase: 'failed' })
        }
      } finally {
        missionBusy.current = false
        const p = useJarvisStore.getState().phase
        if (p === 'done' || p === 'failed') {
          setStep('idle')
        }
        if (p === 'done') {
          void armRevisionWakeRef.current()
        }
      }
    },
    [applyEvent, cancelMission, clearChatTurns, resetMission, roster],
  )

  const startRevision = useCallback(
    async (changeText: string) => {
      const state = useJarvisStore.getState()
      const parentId = state.missionId
      if (!parentId) {
        void startMission(changeText)
        return
      }
      beginRevisionPass()
      const briefText = `Apply this change to the existing app: ${changeText.trim()}`
      await startMission(briefText, { parentMissionId: parentId })
    },
    [beginRevisionPass, startMission],
  )

  const handleUserTurnRef = useRef<(text: string, opts?: { forceDone?: boolean }) => Promise<void>>(
    async () => undefined,
  )

  const resumeListening = useCallback(async () => {
    const voice = voiceRef.current
    if (!voice || !speechSupported()) {
      setStep('listening')
      return
    }
    setStep('listening')
    voice.setLang(useJarvisStore.getState().voiceLang)
    await voice.startListening(
      (finalText, interim) => {
        if (useJarvisStore.getState().jarvisSpeaking && (finalText || interim)) {
          getSpeaker().stop()
        }
        setUserLine([finalText, interim].filter(Boolean).join(' ').trim())
      },
      (text) => {
        if (!text.trim() || missionBusy.current || chatBusy.current) return
        voice.stopListening()
        void handleUserTurnRef.current(text.trim())
      },
    )
  }, [setUserLine])

  const handleUserTurn = useCallback(
    async (text: string, opts?: { forceDone?: boolean }) => {
      if (!text.trim() || missionBusy.current || chatBusy.current) return
      chatBusy.current = true
      voiceRef.current?.stopListening()
      setStep('confirming')
      appendChatTurn('user', text)
      chatMessages.current = [...chatMessages.current, { role: 'user', content: text }]
      setUserLine('')

      try {
        const preferLive = effectiveMode() === 'live'
        const mode = chatMode.current
        const appTitle = useJarvisStore.getState().appTitle || undefined
        const reply = preferLive
          ? await sendChat(chatMessages.current, {
              presenterName: getPresenterName(),
              forceDone: opts?.forceDone,
              mode,
              appTitle,
              jarvis: jarvisForChat(useJarvisStore.getState().roster),
            })
          : nextDemoChat(chatMessages.current, {
              presenterName: getPresenterName(),
              forceDone: opts?.forceDone,
              mode,
              appTitle,
            })

        chatMessages.current = [
          ...chatMessages.current,
          { role: 'assistant', content: reply.reply },
        ]
        lastSpoken.current = ''
        // Kick TTS first, then show the line — reduces perceived lag.
        const spoken = speak(reply.reply)
        appendChatTurn('jarvis', reply.reply)
        await spoken

        if (reply.done && reply.brief?.trim()) {
          chatBusy.current = false
          if (mode === 'revision') {
            void startRevision(reply.brief.trim())
          } else {
            void startMission(reply.brief.trim())
          }
          return
        }

        chatBusy.current = false
        await resumeListening()
      } catch (error) {
        chatBusy.current = false
        const msg =
          error instanceof Error ? error.message : 'Conversation failed — try Rehearsal mode.'
        appendChatTurn('jarvis', msg)
        lastSpoken.current = ''
        await speak(msg)
        setStep('listening')
      }
    },
    [appendChatTurn, resumeListening, setUserLine, speak, startMission, startRevision],
  )

  handleUserTurnRef.current = handleUserTurn

  const beginDictation = useCallback(async () => {
    await resumeListening()
  }, [resumeListening])

  const beginRevisionAsk = useCallback(async () => {
    if (missionBusy.current || chatBusy.current) return
    if (useJarvisStore.getState().jarvisSpeaking) getSpeaker().stop()
    const voice = voiceRef.current
    voice?.stopListening()
    chatMode.current = 'revision'
    chatMessages.current = []
    chatBusy.current = false
    clearChatTurns()
    useJarvisStore.getState().setView('mission')
    useJarvisStore.setState({ phase: 'conversation', userLine: null })
    setStep('confirming')

    const title = useJarvisStore.getState().appTitle || 'the application'
    const ask = `Would you like any changes to ${title}?`
    chatMessages.current = [{ role: 'assistant', content: ask }]
    lastSpoken.current = ''
    const spoken = speak(ask)
    appendChatTurn('jarvis', ask)
    await spoken
    await beginDictation()
  }, [appendChatTurn, beginDictation, clearChatTurns, speak])

  beginRevisionAskRef.current = () => {
    void beginRevisionAsk()
  }

  const armRevisionWake = useCallback(async () => {
    const voice = voiceRef.current
    if (!voice || !speechSupported()) return
    // Wait for the final Jarvis line to finish so wake isn't muted/off.
    for (let i = 0; i < 40; i++) {
      if (!useJarvisStore.getState().jarvisSpeaking) break
      await new Promise((r) => setTimeout(r, 250))
    }
    if (useJarvisStore.getState().phase !== 'done') return
    if (missionBusy.current || chatBusy.current) return
    pushLog('Wake armed · say Jarvis for changes')
    await voice.startWake(() => {
      beginRevisionAskRef.current()
    })
  }, [])

  armRevisionWakeRef.current = () => armRevisionWake()

  const beginConversation = useCallback(async () => {
    if (useJarvisStore.getState().jarvisSpeaking) getSpeaker().stop()
    const voice = voiceRef.current
    voice?.stopListening()
    chatMode.current = 'build'
    chatMessages.current = []
    chatBusy.current = false
    clearChatTurns()
    setStep('greeting')
    useJarvisStore.setState({ phase: 'conversation', userLine: null, jarvisLine: null })
    setStep('listening')

    if (voice && speechSupported()) {
      await voice.warmMic()
    }
    void getSpeaker().warm()

    const part = greetingForHour()
    void (async () => {
      await speak(greetingText(), `greeting-${part}`)
      await beginDictation()
    })()
  }, [beginDictation, clearChatTurns, speak])

  beginRef.current = () => {
    void beginConversation()
  }

  const onSubmitBrief = useCallback(
    (text: string) => {
      void handleUserTurnRef.current(text)
    },
    [],
  )

  const onForceBuild = useCallback(() => {
    const seed =
      chatMessages.current.some((m) => m.role === 'user') ?
        "Let's start the build with what we discussed."
      : TRANSLATOR_SEED
    void handleUserTurnRef.current(seed, { forceDone: true })
  }, [])

  const onCancelMission = useCallback(() => {
    abortRef.current?.abort()
    getSpeaker().stop()
    voiceRef.current?.stopListening()
    cancelMission()
    pushLog('Mission cancelled')
  }, [cancelMission])

  useEffect(() => {
    const voice = voiceRef.current
    if (!voice) return

    const building =
      phase === 'briefing' ||
      phase === 'planning' ||
      phase === 'building' ||
      phase === 'verifying' ||
      phase === 'launching' ||
      (step === 'running' && phase !== 'done' && phase !== 'failed')

    if (phase === 'standby' && speechSupported()) {
      void voice.startWake(() => {
        beginRef.current()
      })
    } else if (phase === 'done' && speechSupported()) {
      void armRevisionWake()
    } else if (building) {
      voice.stopListening()
    }

    const onKey = (e: KeyboardEvent) => {
      const p = useJarvisStore.getState().phase
      if (e.code === 'Space' && p === 'standby') {
        e.preventDefault()
        beginRef.current()
      }
      if (e.code === 'Space' && p === 'done' && !missionBusy.current) {
        e.preventDefault()
        beginRevisionAskRef.current()
      }
      if (e.key === 'Escape' && useJarvisStore.getState().jarvisSpeaking) {
        getSpeaker().stop()
      }
    }
    const onRevision = () => beginRevisionAskRef.current()
    window.addEventListener('keydown', onKey)
    window.addEventListener('jarvis:request-revision', onRevision)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('jarvis:request-revision', onRevision)
    }
  }, [phase, step, armRevisionWake])

  useEffect(() => {
    if (phase === 'standby') {
      setStep('idle')
      missionBusy.current = false
      chatBusy.current = false
      chatMessages.current = []
      chatMode.current = 'build'
      lastSpoken.current = ''
    }
  }, [phase])

  return (
    <main className="relative h-dvh w-full max-w-[100vw] overflow-hidden">
      <Stage
        step={step}
        micLive={micLive}
        onActivate={() => void beginConversation()}
        onSubmitBrief={onSubmitBrief}
        onForceBuild={onForceBuild}
        onCancelMission={onCancelMission}
      />
      <AppReveal />
      {phase === 'failed' && (
        <FailedPanel
          onRetry={() => {
            const b = lastBriefRef.current || brief
            if (b) void startMission(b)
          }}
          onRehearsal={() => {
            const b = lastBriefRef.current || brief
            useJarvisStore.getState().setMode('rehearsal')
            if (b) void startMission(b)
          }}
        />
      )}
      <SettingsMenu />
      <TeamEditor />
      <VoiceSettings />
      <HistoryDrawer />
    </main>
  )
}
