import { useState, useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  RotateCcw,
  Square,
  LifeBuoy,
  LogOut,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { MargaretRoomScene } from '@/components/simulation/MargaretRoomScene'
import {
  AVATAR_STATE_META,
  RESIDENT_AVATAR_STATES,
} from '@/components/simulation/residentAvatarStates'
import { VoiceWaveform } from '@/components/simulation/VoiceWaveform'
import { TranscriptPanel } from '@/components/simulation/TranscriptPanel'
import { TrainerSupportModal } from '@/components/layout/TrainerSupportModal'
import type { Message, SessionState, ResidentProfile, ResidentAvatarState } from '@/types'

const RESIDENT_PROFILE: ResidentProfile = {
  name: 'Margaret',
  age: 82,
  condition: 'Mild memory loss',
  scenario: 'Morning Care — Shower reluctance',
  avatar: 'margaret-room-svg',
}

const PROGRESS_STAGES = [
  { id: 'greeting', number: '01', label: 'Greeting' },
  { id: 'rapport', number: '02', label: 'Rapport' },
  { id: 'care', number: '03', label: 'Morning Care' },
  { id: 'wrap', number: '04', label: 'Wrap-up' },
]

const INITIAL_MESSAGE: Message = {
  id: 'initial',
  role: 'system',
  content:
    'You are stepping into Margaret’s room for morning care. Introduce yourself warmly and take your time. Note: AI dialogue and voice services are pending integration.',
  timestamp: new Date(),
  isFinal: true,
}

export function SimulationPage() {
  const navigate = useNavigate()
  const [sessionState, setSessionState] = useState<SessionState>('idle')
  const [previewAvatarState, setPreviewAvatarState] = useState<ResidentAvatarState>('idle')
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE])
  const [isMuted, setIsMuted] = useState(false)
  const [isVoiceMuted, setIsVoiceMuted] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [showTrainerSupport, setShowTrainerSupport] = useState(false)
  const [textInput, setTextInput] = useState('')
  const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null)
  const [elapsedTime, setElapsedTime] = useState(0)

  // Mobile expandable panels (collapsed by default so character + mic lead)
  const [mobileTranscriptOpen, setMobileTranscriptOpen] = useState(false)
  const [mobileContextOpen, setMobileContextOpen] = useState(false)

  const timerRef = useRef<number | null>(null)
  const timeoutRefs = useRef<number[]>([])

  const clearScheduledTimeouts = useCallback(() => {
    timeoutRefs.current.forEach((id) => window.clearTimeout(id))
    timeoutRefs.current = []
  }, [])

  useEffect(() => {
    const checkConnection = async () => {
      try {
        const response = await fetch('/api/health')
        setIsConnected(response.ok)
      } catch {
        setIsConnected(false)
      }
    }
    checkConnection()
  }, [])

  useEffect(() => {
    return () => {
      clearScheduledTimeouts()
    }
  }, [clearScheduledTimeouts])

  useEffect(() => {
    if (sessionState !== 'idle' && sessionState !== 'ended' && !sessionStartTime) {
      setSessionStartTime(new Date())
    }
  }, [sessionState, sessionStartTime])

  useEffect(() => {
    if (sessionState !== 'idle' && sessionState !== 'ended') {
      timerRef.current = window.setInterval(() => {
        if (sessionStartTime) {
          setElapsedTime(Math.floor((Date.now() - sessionStartTime.getTime()) / 1000))
        }
      }, 1000)
    } else if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }, [sessionState, sessionStartTime])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const toggleListening = useCallback(() => {
    if (sessionState === 'listening') {
      setSessionState('thinking')
      const t1 = window.setTimeout(() => {
        setSessionState('speaking')
        const t2 = window.setTimeout(() => {
          setSessionState('idle')
        }, 2000)
        timeoutRefs.current.push(t2)
      }, 1200)
      timeoutRefs.current.push(t1)
    } else if (sessionState === 'idle') {
      setSessionState('listening')
    }
  }, [sessionState])

  const addMessage = useCallback((role: Message['role'], content: string) => {
    const newMessage: Message = {
      id: crypto.randomUUID(),
      role,
      content,
      timestamp: new Date(),
      isFinal: true,
    }
    setMessages((prev) => [...prev, newMessage])
  }, [])

  const handleSendText = useCallback(
    (text: string) => {
      addMessage('user', text)
      setTextInput('')
      setSessionState('thinking')
      const t1 = window.setTimeout(() => {
        addMessage(
          'resident',
          "I... I don't think I need a shower today. I had one yesterday, didn't I? I'm not quite sure. [Placeholder preview response]"
        )
        setSessionState('speaking')
        const t2 = window.setTimeout(() => setSessionState('idle'), 2200)
        timeoutRefs.current.push(t2)
      }, 1200)
      timeoutRefs.current.push(t1)
    },
    [addMessage]
  )

  const handleReplay = useCallback(() => {
    // Voice synthesis replay will be implemented in a future phase
  }, [])

  const handleEndSession = useCallback(() => {
    clearScheduledTimeouts()
    setSessionState('ended')
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [clearScheduledTimeouts])

  const handleRestartSession = useCallback(() => {
    clearScheduledTimeouts()
    setMessages([INITIAL_MESSAGE])
    setSessionState('idle')
    setPreviewAvatarState('idle')
    setSessionStartTime(null)
    setElapsedTime(0)
    setIsMuted(false)
    setIsVoiceMuted(false)
  }, [clearScheduledTimeouts])

  const handleExitSession = useCallback(() => {
    clearScheduledTimeouts()
    navigate('/')
  }, [clearScheduledTimeouts, navigate])

  const waveformState =
    sessionState === 'listening'
      ? 'listening'
      : sessionState === 'thinking'
        ? 'thinking'
        : sessionState === 'speaking'
          ? 'speaking'
          : 'idle'

  const displayedAvatarState: ResidentAvatarState =
    sessionState === 'listening'
      ? 'listening'
      : sessionState === 'thinking'
        ? 'hesitant'
        : sessionState === 'speaking'
          ? 'speaking'
          : previewAvatarState

  const userTurns = messages.filter((m) => m.role === 'user').length
  const activeStageIndex =
    sessionState === 'ended' ? 3 : userTurns >= 3 ? 2 : userTurns >= 1 ? 1 : 0

  const lastResidentMessage = [...messages].reverse().find((m) => m.role === 'resident')
  const liveCaption =
    sessionState === 'listening'
      ? 'Listening preview active — voice recognition is pending integration.'
      : sessionState === 'thinking'
        ? 'Margaret pauses thoughtfully…'
        : sessionState === 'speaking' && lastResidentMessage
          ? `“${lastResidentMessage.content.replace(' [Placeholder preview response]', '')}”`
          : sessionState === 'ended'
            ? 'Session ended. You may restart the preview or exit back to the scenario overview.'
            : AVATAR_STATE_META[displayedAvatarState].captionHint

  const contextPanelContent = (
    <div className="flex flex-col h-full justify-between gap-6">
      <div className="space-y-6">
        {/* Scenario Identity */}
        <div className="space-y-1">
          <p className="eyebrow">Scenario 01</p>
          <h1 className="font-serif text-2xl font-normal text-charcoal-900 leading-tight">
            Morning Care
          </h1>
          <p className="text-xs text-charcoal-500">
            Estimated 8&ndash;12 min &middot; Phase 1 preview
          </p>
        </div>

        {/* Session Progress */}
        <div className="pt-4 border-t border-ivory-200 space-y-2.5">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">Session Progress</p>
            <span className="text-[11px] text-charcoal-400">Structure</span>
          </div>
          <ol className="space-y-2" aria-label="Session progress stages">
            {PROGRESS_STAGES.map((stage, idx) => {
              const isCurrent = idx === activeStageIndex
              const isPast = idx < activeStageIndex
              return (
                <li
                  key={stage.id}
                  className={cn(
                    'flex items-center gap-2.5 text-sm',
                    isCurrent
                      ? 'text-forest-900 font-medium'
                      : isPast
                        ? 'text-charcoal-500'
                        : 'text-charcoal-400'
                  )}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  <span
                    className={cn(
                      'font-serif italic text-xs w-5 tabular-nums',
                      isCurrent ? 'text-terracotta-600' : 'text-charcoal-400'
                    )}
                  >
                    {stage.number}
                  </span>
                  <span>{stage.label}</span>
                  {isCurrent && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-forest-800" aria-hidden="true" />
                  )}
                </li>
              )
            })}
          </ol>
        </div>

        {/* Resident Context */}
        <div className="pt-4 border-t border-ivory-200 space-y-2">
          <p className="eyebrow">Resident Context</p>
          <p className="font-serif text-base text-charcoal-900">
            {RESIDENT_PROFILE.name}, {RESIDENT_PROFILE.age}
          </p>
          <p className="text-xs leading-relaxed text-charcoal-600">
            Lives with mild memory loss. Often hesitant about morning showers when unsure what
            time it is or what to expect.
          </p>
        </div>

        {/* Session Timer */}
        <div className="pt-4 border-t border-ivory-200 flex items-baseline justify-between">
          <p className="eyebrow">Session Timer</p>
          <span
            className="font-serif text-xl text-charcoal-900 tabular-nums"
            aria-label={`Session duration ${formatTime(elapsedTime)}`}
          >
            {formatTime(elapsedTime)}
          </span>
        </div>

        {/* Prepared Avatar Expression Preview (Explicitly marked Phase 1) */}
        <div className="pt-4 border-t border-ivory-200 space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="eyebrow">Expression Preview</p>
            <span className="text-[10px] uppercase tracking-wider text-charcoal-400">
              Phase 1
            </span>
          </div>
          <div
            className="grid grid-cols-2 gap-1.5"
            role="group"
            aria-label="Preview Margaret avatar expression states"
          >
            {RESIDENT_AVATAR_STATES.map((stateKey) => {
              const meta = AVATAR_STATE_META[stateKey]
              const isActive = displayedAvatarState === stateKey
              const disabled = sessionState !== 'idle' && sessionState !== 'ended'
              return (
                <button
                  key={stateKey}
                  type="button"
                  disabled={disabled}
                  aria-pressed={isActive}
                  onClick={() => setPreviewAvatarState(stateKey)}
                  className={cn(
                    'flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700 disabled:opacity-45 disabled:cursor-not-allowed text-left',
                    isActive
                      ? 'bg-forest-50 border-forest-300 text-forest-900'
                      : 'bg-ivory-50 border-ivory-200 text-charcoal-600 hover:border-ivory-400 hover:text-charcoal-900'
                  )}
                >
                  <span
                    className={cn('h-1.5 w-1.5 rounded-full shrink-0', meta.dotClass)}
                    aria-hidden="true"
                  />
                  <span className="truncate">{meta.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Bottom Utility Actions */}
      <div className="pt-4 border-t border-ivory-200 space-y-2">
        <button
          type="button"
          onClick={() => setShowTrainerSupport(true)}
          className="w-full flex items-center gap-2 px-2 py-2 rounded-md text-sm font-medium text-forest-800 hover:bg-forest-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
        >
          <LifeBuoy className="h-4 w-4" aria-hidden="true" />
          Trainer support
        </button>
        <button
          type="button"
          onClick={handleExitSession}
          className="w-full flex items-center gap-2 px-2 py-2 rounded-md text-sm font-medium text-charcoal-600 hover:text-charcoal-900 hover:bg-ivory-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Exit session
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Slim Studio Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-ivory-300 text-xs text-charcoal-600">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-medium text-charcoal-900">CareCompanion Studio</span>
          <span className="text-ivory-400" aria-hidden="true">/</span>
          <span>Scenario 01: Morning Care</span>
          <span className="text-ivory-400 hidden sm:inline" aria-hidden="true">&middot;</span>
          <span className="text-terracotta-700 font-medium">
            AI &amp; voice pending integration
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                isConnected ? 'bg-sage-600' : 'bg-ivory-400'
              )}
              aria-hidden="true"
            />
            <span>{isConnected ? 'Backend Connected' : 'Backend Offline'}</span>
          </span>
          <span className="lg:hidden font-serif text-sm text-charcoal-900 tabular-nums">
            {formatTime(elapsedTime)}
          </span>
        </div>
      </div>

      {/* Three-Panel Desktop Workspace / Mobile Character-First Flow */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)_330px] xl:grid-cols-[276px_minmax(0,1fr)_360px] lg:min-h-[calc(100vh-148px)]"
      >
        {/* LEFT PANEL (Desktop fixed sidebar; mobile accordion below center) */}
        <aside
          className="hidden lg:block bg-ivory-paper border border-ivory-300 rounded-lg p-5 shadow-soft"
          aria-label="Scenario context and session controls"
        >
          {contextPanelContent}
        </aside>

        {/* CENTER PANEL — Margaret's Training Room & Natural Voice Controls */}
        <section
          className="flex flex-col justify-between gap-4 min-w-0"
          aria-label="Virtual resident training room"
        >
          <div className="space-y-3">
            <MargaretRoomScene
              state={displayedAvatarState}
              variant="studio"
              showCaption
              captionText={liveCaption}
            />
          </div>

          {/* Natural Call Control Bar */}
          <div className="rounded-lg bg-ivory-paper border border-ivory-300 px-4 py-4 sm:px-6 shadow-soft space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              {/* Quiet Waveform beside primary microphone */}
              <div className="hidden sm:flex items-center pr-2 border-r border-ivory-300">
                <VoiceWaveform state={waveformState} size="sm" barCount={4} />
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsMuted((prev) => !prev)}
                disabled={!isConnected || sessionState === 'ended'}
                aria-pressed={isMuted}
                aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
                className="rounded-full h-11 w-11 p-0"
              >
                {isMuted ? (
                  <MicOff className="h-4 w-4 text-terracotta-700" aria-hidden="true" />
                ) : (
                  <Mic className="h-4 w-4 text-charcoal-700" aria-hidden="true" />
                )}
              </Button>

              <button
                type="button"
                onClick={toggleListening}
                disabled={
                  !isConnected ||
                  sessionState === 'thinking' ||
                  sessionState === 'speaking' ||
                  sessionState === 'ended'
                }
                aria-pressed={sessionState === 'listening'}
                aria-label={sessionState === 'listening' ? 'Stop speaking' : 'Start speaking'}
                className={cn(
                  'inline-flex items-center justify-center gap-2.5 h-14 px-7 rounded-full text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory-paper disabled:opacity-45 disabled:cursor-not-allowed shadow-soft',
                  sessionState === 'listening'
                    ? 'bg-terracotta-600 text-ivory-50 hover:bg-terracotta-700 focus-visible:ring-terracotta-500'
                    : 'bg-forest-800 text-ivory-50 hover:bg-forest-900 focus-visible:ring-forest-700'
                )}
              >
                <Mic className="h-5 w-5" aria-hidden="true" />
                <span>{sessionState === 'listening' ? 'Listening…' : 'Speak'}</span>
              </button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsVoiceMuted((prev) => !prev)}
                disabled={!isConnected || sessionState === 'ended'}
                aria-pressed={isVoiceMuted}
                aria-label={isVoiceMuted ? 'Unmute audio output' : 'Mute audio output'}
                className="rounded-full h-11 w-11 p-0"
              >
                {isVoiceMuted ? (
                  <VolumeX className="h-4 w-4 text-terracotta-700" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4 text-charcoal-700" aria-hidden="true" />
                )}
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleReplay}
                disabled={!isConnected || sessionState !== 'speaking'}
                aria-label="Replay last response"
                className="rounded-full h-11 px-3"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline text-xs">Replay</span>
              </Button>

              <div className="w-full sm:w-auto sm:pl-3 sm:border-l sm:border-ivory-300 flex items-center justify-center gap-2">
                {sessionState === 'ended' && (
                  <Button variant="secondary" size="sm" onClick={handleRestartSession}>
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Restart
                  </Button>
                )}
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleEndSession}
                  disabled={sessionState === 'ended'}
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  End Session
                </Button>
              </div>
            </div>

            <p className="text-center text-[11px] text-charcoal-500 leading-relaxed">
              Voice controls are pending integration. When enabled, browser speech recognition may
              use external speech services operated by your browser vendor.
            </p>
          </div>
        </section>

        {/* RIGHT PANEL — Desktop Live Transcript */}
        <aside
          className="hidden lg:flex flex-col min-h-0 lg:h-[calc(100vh-148px)]"
          aria-label="Conversation transcript panel"
        >
          <TranscriptPanel
            messages={messages}
            currentState={sessionState}
            isConnected={isConnected}
            onClear={() => setMessages([INITIAL_MESSAGE])}
            textInput={textInput}
            onTextInputChange={setTextInput}
            onSendText={handleSendText}
            showComposer
            className="h-full"
          />
        </aside>

        {/* MOBILE & TABLET EXPANDABLE PANELS */}
        <div className="lg:hidden space-y-3">
          {/* Expandable Transcript */}
          <div className="rounded-lg border border-ivory-300 bg-ivory-paper overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileTranscriptOpen((prev) => !prev)}
              aria-expanded={mobileTranscriptOpen}
              aria-controls="mobile-transcript-drawer"
              className="w-full px-4 py-3.5 flex items-center justify-between text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-forest-700"
            >
              <span className="font-serif text-lg text-charcoal-900">
                Conversation Transcript{' '}
                <span className="font-sans text-xs text-charcoal-500 ml-1">
                  ({messages.length})
                </span>
              </span>
              {mobileTranscriptOpen ? (
                <ChevronUp className="h-4 w-4 text-charcoal-500" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 text-charcoal-500" aria-hidden="true" />
              )}
            </button>
            {mobileTranscriptOpen && (
              <div id="mobile-transcript-drawer" className="border-t border-ivory-200">
                <TranscriptPanel
                  messages={messages}
                  currentState={sessionState}
                  isConnected={isConnected}
                  onClear={() => setMessages([INITIAL_MESSAGE])}
                  textInput={textInput}
                  onTextInputChange={setTextInput}
                  onSendText={handleSendText}
                  showComposer
                  className="border-0 rounded-none shadow-none max-h-[420px]"
                />
              </div>
            )}
          </div>

          {/* Expandable Scenario Context */}
          <div className="rounded-lg border border-ivory-300 bg-ivory-paper overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileContextOpen((prev) => !prev)}
              aria-expanded={mobileContextOpen}
              aria-controls="mobile-context-drawer"
              className="w-full px-4 py-3.5 flex items-center justify-between text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-forest-700"
            >
              <span className="font-serif text-lg text-charcoal-900">
                Scenario Context &amp; Controls
              </span>
              {mobileContextOpen ? (
                <ChevronUp className="h-4 w-4 text-charcoal-500" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 text-charcoal-500" aria-hidden="true" />
              )}
            </button>
            {mobileContextOpen && (
              <div id="mobile-context-drawer" className="border-t border-ivory-200 p-5">
                {contextPanelContent}
              </div>
            )}
          </div>
        </div>
      </motion.div>

      <TrainerSupportModal
        isOpen={showTrainerSupport}
        onClose={() => setShowTrainerSupport(false)}
        onPauseSession={() => setShowTrainerSupport(false)}
        onExitPrototype={() => {
          setShowTrainerSupport(false)
          handleEndSession()
        }}
      />
    </div>
  )
}
