import { useState, useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'
import {
  LifeBuoy,
  LogOut,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react'
import { MargaretRoomSceneEnhanced } from '@/components/simulation/MargaretRoomSceneEnhanced'
import { AVATAR_STATE_META } from '@/components/simulation/residentAvatarStates'
import { TranscriptPanel } from '@/components/simulation/TranscriptPanel'
import { TrainerSupportModal } from '@/components/layout/TrainerSupportModal'
import { EndSessionModal } from '@/components/layout/EndSessionModal'
import { VoiceControls } from '@/components/simulation/VoiceControls'
import { useVoiceConversation } from '@/hooks/useVoiceConversation'
import type {
  Message,
  SessionState,
  ResidentProfile,
  ResidentAvatarState,
  EmotionalState,
  SessionStage,
  ConsentStatus,
  VoiceConversationState,
  VoiceAnimationState,
} from '@/types'
import {
  getReadiness,
  startSession,
  sendMessage,
  endSession,
  type AiServiceState,
} from '@/services/api'

const RESIDENT_PROFILE: ResidentProfile = {
  name: 'Margaret',
  age: 82,
  condition: 'Mild memory loss',
  scenario: 'Morning Care — Shower reluctance',
  avatar: 'margaret-room-svg',
}

const PROGRESS_STAGES: { id: SessionStage; number: string; label: string }[] = [
  { id: 'greeting', number: '01', label: 'Greeting' },
  { id: 'rapport', number: '02', label: 'Rapport' },
  { id: 'morning_care', number: '03', label: 'Morning Care' },
  { id: 'wrap_up', number: '04', label: 'Wrap-up' },
]

const CONSENT_LABELS: Record<ConsentStatus, string> = {
  unknown: 'Not yet discussed',
  undecided: 'Undecided',
  granted: 'Granted',
  refused: 'Refused',
}

const INITIAL_MESSAGE: Message = {
  id: 'initial',
  role: 'system',
  content:
    "You are stepping into Margaret's room for morning care. Introduce yourself warmly and take your time.",
  timestamp: new Date(),
  isFinal: true,
}

function mapEmotionToAvatarState(emotion: EmotionalState): ResidentAvatarState {
  return emotion === 'calm' ? 'idle' : emotion
}

function mapVoiceStateToSessionState(voiceState: VoiceConversationState): SessionState {
  switch (voiceState) {
    case 'listening':
    case 'transcribing':
      return 'listening'
    case 'thinking':
      return 'thinking'
    case 'speaking':
      return 'speaking'
    case 'session_ended':
      return 'ended'
    default:
      return 'idle'
  }
}

function mapVoiceStateToAnimationState(
  voiceState: VoiceConversationState,
  emotion: EmotionalState
): VoiceAnimationState {
  switch (voiceState) {
    case 'listening':
    case 'transcribing':
      return 'listening'
    case 'thinking':
      return 'thinking'
    case 'speaking':
      return 'speaking'
    default:
      return emotion
  }
}

export function SimulationPage() {
  const navigate = useNavigate()

  const [sessionState, setSessionState] = useState<SessionState>('idle')
  const [margaretEmotion, setMargaretEmotion] = useState<EmotionalState>('calm')
  const [sessionStage, setSessionStage] = useState<SessionStage>('greeting')
  const [consentStatus, setConsentStatus] = useState<ConsentStatus>('unknown')
  const [lastNonverbalCue, setLastNonverbalCue] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE])
  const [isBackendOnline, setIsBackendOnline] = useState(false)
  const [aiServiceState, setAiServiceState] = useState<AiServiceState>('not_configured')
  const [aiVerified, setAiVerified] = useState(false)
  const [showTrainerSupport, setShowTrainerSupport] = useState(false)
  const [trainerSupportNotice, setTrainerSupportNotice] = useState(false)
  const [showEndSessionModal, setShowEndSessionModal] = useState(false)
  const [isEndingSession, setIsEndingSession] = useState(false)
  const [textInput, setTextInput] = useState('')
  const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null)
  const [elapsedTime, setElapsedTime] = useState(0)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  const [mobileTranscriptOpen, setMobileTranscriptOpen] = useState(false)
  const [mobileContextOpen, setMobileContextOpen] = useState(false)

  const timerRef = useRef<number | null>(null)
  const timeoutRefs = useRef<number[]>([])
  const initInFlightRef = useRef(false)
  const sessionIdRef = useRef<string | null>(null)
  sessionIdRef.current = sessionId
  const sessionStartTimeRef = useRef<Date | null>(null)
  sessionStartTimeRef.current = sessionStartTime
  const speakRef = useRef<(text: string) => Promise<void>>(async () => {})
  const isTtsSupportedRef = useRef(false)
  const isSpeakerMutedRef = useRef(false)
  const speakingCaptionHoldRef = useRef(false)

  const clearScheduledTimeouts = useCallback(() => {
    timeoutRefs.current.forEach((id) => window.clearTimeout(id))
    timeoutRefs.current = []
    speakingCaptionHoldRef.current = false
  }, [])

  // Unified message pipeline used by BOTH voice transcription and text fallback
  const submitLearnerMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim()
      const activeSessionId = sessionIdRef.current
      if (!activeSessionId || !trimmed) return

      setIsSending(true)
      setSendError(null)
      setSessionState('thinking')

      try {
        const response = await sendMessage(activeSessionId, trimmed)

        // Commit both turns and state updates ONLY after the backend confirms a valid AI response
        setMessages((prev) => [
          ...prev,
          {
            id: response.userMessage.id,
            role: 'user',
            content: response.userMessage.content,
            timestamp: new Date(response.userMessage.timestamp),
            isFinal: true,
          },
          {
            id: response.margaretResponse.id ?? crypto.randomUUID(),
            role: 'resident',
            content: response.margaretResponse.reply,
            timestamp: response.margaretResponse.timestamp
              ? new Date(response.margaretResponse.timestamp)
              : new Date(),
            isFinal: true,
          },
        ])

        setMargaretEmotion(response.sessionState.emotionalState)
        setSessionStage(response.sessionState.sessionStage)
        setConsentStatus(response.sessionState.consentStatus)
        setLastNonverbalCue(response.margaretResponse.nonverbalCue)
        if (response.trainerSupportSuggested) {
          setTrainerSupportNotice(true)
        }
        setAiServiceState('connected')
        setAiVerified(true)
        setTextInput('')

        if (!sessionStartTimeRef.current) {
          setSessionStartTime(new Date())
        }

        // Display speaking caption immediately and speak via TTS when supported and unmuted
        clearScheduledTimeouts()
        setSessionState('speaking')

        if (isTtsSupportedRef.current && !isSpeakerMutedRef.current) {
          speakingCaptionHoldRef.current = false
          await speakRef.current(response.margaretResponse.reply)
        } else {
          // Keep the caption visible briefly when audio output is muted or unsupported
          speakingCaptionHoldRef.current = true
          await speakRef.current(response.margaretResponse.reply)
          const speakingTimer = window.setTimeout(() => {
            speakingCaptionHoldRef.current = false
            setSessionState('idle')
          }, 2200)
          timeoutRefs.current.push(speakingTimer)
        }
      } catch (error) {
        setTextInput(trimmed)
        setAiServiceState('error')
        setAiVerified(false)
        setSendError(
          error instanceof Error
            ? error.message
            : 'Unable to reach Margaret right now. Please try again.'
        )
        setSessionState('idle')
        throw error
      } finally {
        setIsSending(false)
      }
    },
    [clearScheduledTimeouts]
  )

  const {
    state: voiceState,
    isMicMuted,
    isSpeakerMuted,
    interimTranscript,
    finalTranscript,
    lastError: voiceError,
    hasLastResponse,
    speechPulse,
    isSttSupported,
    isTtsSupported,
    selectedVoiceName,
    startListening,
    stopListening,
    toggleMicMute,
    toggleSpeakerMute,
    replayLastResponse,
    stopSpeaking,
    sendTextMessage,
    speakMargaretResponse,
    clearError: clearVoiceError,
    handleSessionEnd,
    resetVoiceSession,
  } = useVoiceConversation({
    onSendMessage: submitLearnerMessage,
    onStateChange: (newState) => {
      if (newState === 'idle' && speakingCaptionHoldRef.current) return
      setSessionState(mapVoiceStateToSessionState(newState))
    },
  })

  speakRef.current = speakMargaretResponse
  isTtsSupportedRef.current = isTtsSupported
  isSpeakerMutedRef.current = isSpeakerMuted

  const checkBackendReadiness = useCallback(async () => {
    const readiness = await getReadiness()
    if (!readiness) {
      setIsBackendOnline(false)
      setAiServiceState('not_configured')
      setAiVerified(false)
      return null
    }
    setIsBackendOnline(true)
    setAiServiceState(readiness.checks.ai_service)
    setAiVerified(Boolean(readiness.checks.ai_verified))
    return readiness
  }, [])

  useEffect(() => {
    void checkBackendReadiness()
  }, [checkBackendReadiness])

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

  const canStartAiSession =
    isBackendOnline && aiServiceState !== 'not_configured' && aiServiceState !== 'misconfigured'

  const initializeSession = useCallback(async () => {
    if (!canStartAiSession || initInFlightRef.current) return
    initInFlightRef.current = true
    try {
      setSendError(null)
      const response = await startSession()
      setSessionId(response.sessionId)
      setMessages([
        {
          id: response.initialMessage.id,
          role: response.initialMessage.role as Message['role'],
          content: response.initialMessage.content,
          timestamp: new Date(response.initialMessage.timestamp),
          isFinal: true,
        },
      ])
      setMargaretEmotion(response.emotionalState ?? 'calm')
      setSessionStage(response.sessionStage ?? 'greeting')
      setConsentStatus(response.consentStatus ?? 'unknown')
      setLastNonverbalCue(null)
      setSessionState('idle')
      setSessionStartTime(null)
      setElapsedTime(0)
      resetVoiceSession()
    } catch (error) {
      setSendError(
        error instanceof Error
          ? error.message
          : 'Failed to start training session. Please check the backend server.'
      )
    } finally {
      initInFlightRef.current = false
    }
  }, [canStartAiSession, resetVoiceSession])

  useEffect(() => {
    if (canStartAiSession && !sessionId && !initInFlightRef.current) {
      void initializeSession()
    }
  }, [canStartAiSession, sessionId, initializeSession])

  const handleSendText = useCallback(
    async (text: string) => {
      try {
        await sendTextMessage(text)
      } catch {
        // Error state already set inside submitLearnerMessage
      }
    },
    [sendTextMessage]
  )

  const handleRequestEndSession = useCallback(() => {
    if (!sessionId || sessionState === 'ended') return
    setShowEndSessionModal(true)
  }, [sessionId, sessionState])

  const handleConfirmEndSession = useCallback(async () => {
    if (!sessionId || isEndingSession) return

    setIsEndingSession(true)
    clearScheduledTimeouts()
    handleSessionEnd()

    try {
      await endSession(sessionId)
      setSessionState('ended')
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      setShowEndSessionModal(false)
      navigate(`/feedback?sessionId=${encodeURIComponent(sessionId)}`, {
        state: { sessionId },
      })
    } catch (error) {
      setShowEndSessionModal(false)
      setSendError(
        error instanceof Error
          ? `Could not end session: ${error.message}`
          : 'Could not end session. Please try again.'
      )
    } finally {
      setIsEndingSession(false)
    }
  }, [sessionId, isEndingSession, clearScheduledTimeouts, handleSessionEnd, navigate])

  const handleRestartSession = useCallback(() => {
    clearScheduledTimeouts()
    resetVoiceSession()
    setMessages([INITIAL_MESSAGE])
    setSessionState('idle')
    setMargaretEmotion('calm')
    setSessionStage('greeting')
    setConsentStatus('unknown')
    setLastNonverbalCue(null)
    setSessionStartTime(null)
    setElapsedTime(0)
    setSendError(null)
    setTrainerSupportNotice(false)
    setSessionId(null)
  }, [clearScheduledTimeouts, resetVoiceSession])

  const handleExitSession = useCallback(() => {
    clearScheduledTimeouts()
    handleSessionEnd()
    navigate('/')
  }, [clearScheduledTimeouts, handleSessionEnd, navigate])

  const baseEmotionAvatarState = mapEmotionToAvatarState(margaretEmotion)
  const displayedAvatarState: ResidentAvatarState =
    sessionState === 'listening'
      ? 'listening'
      : sessionState === 'thinking'
        ? 'hesitant'
        : sessionState === 'speaking'
          ? 'speaking'
          : baseEmotionAvatarState

  const activeStageIndex = Math.max(
    0,
    PROGRESS_STAGES.findIndex((s) => s.id === sessionStage)
  )

  const lastResidentMessage = [...messages].reverse().find((m) => m.role === 'resident')
  const liveCaption =
    sessionState === 'listening'
      ? interimTranscript || 'Listening to you…'
      : sessionState === 'thinking'
        ? 'Margaret pauses thoughtfully…'
        : sessionState === 'speaking' && lastResidentMessage
          ? lastNonverbalCue
            ? `“${lastResidentMessage.content}” — ${lastNonverbalCue}`
            : `“${lastResidentMessage.content}”`
          : sessionState === 'ended'
            ? 'Session ended. You may restart or exit back to the scenario overview.'
            : lastNonverbalCue
              ? `Margaret ${lastNonverbalCue.replace(/^Margaret\s+/i, '')}`
              : AVATAR_STATE_META[displayedAvatarState].captionHint

  const aiStatus = !isBackendOnline
    ? 'Backend Offline'
    : aiServiceState === 'not_configured'
      ? 'AI Not Configured'
      : aiServiceState === 'misconfigured'
        ? 'AI Misconfigured'
        : aiServiceState === 'error'
          ? 'AI Unavailable'
          : aiVerified || aiServiceState === 'connected'
            ? 'AI Connected (verified)'
            : sessionId
              ? 'AI Configured (unverified)'
              : 'AI Initializing…'

  const aiStatusTone =
    !isBackendOnline ||
    aiServiceState === 'not_configured' ||
    aiServiceState === 'misconfigured' ||
    aiServiceState === 'error'
      ? 'text-terracotta-700'
      : aiVerified || aiServiceState === 'connected'
        ? 'text-forest-800'
        : 'text-charcoal-600'

  const isSessionReady = isBackendOnline && canStartAiSession && Boolean(sessionId)

  const contextPanelContent = (
    <div className="flex flex-col h-full justify-between gap-5">
      <div className="space-y-5">
        {/* Scenario Identity */}
        <div className="space-y-1">
          <p className="eyebrow">Scenario 01</p>
          <h1 className="font-serif text-2xl font-normal text-charcoal-900 leading-tight">
            Morning Care
          </h1>
          <p className="text-xs text-charcoal-500">
            Estimated 8&ndash;12 min &middot; Voice &amp; text AI active
          </p>
        </div>

        {/* Session Progress */}
        <div className="pt-4 border-t border-ivory-200 space-y-2.5">
          <div className="flex items-baseline justify-between">
            <p className="eyebrow">Session Progress</p>
            <span className="text-[11px] text-charcoal-400">Live</span>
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
          <div className="pt-1 flex items-baseline justify-between text-xs">
            <span className="text-charcoal-500">Consent status</span>
            <span className="font-medium text-charcoal-800">{CONSENT_LABELS[consentStatus]}</span>
          </div>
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

        {/* Margaret State */}
        <div className="pt-4 border-t border-ivory-200 space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <p className="eyebrow">Margaret&rsquo;s State</p>
            <span className="text-[10px] uppercase tracking-wider text-charcoal-400">
              {aiVerified ? 'Live' : 'Initial'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn('h-2 w-2 rounded-full', AVATAR_STATE_META[baseEmotionAvatarState].dotClass)}
              aria-hidden="true"
            />
            <span className="text-sm font-medium text-charcoal-900 capitalize">
              {margaretEmotion}
            </span>
          </div>
          <p className="text-xs text-charcoal-500">
            {lastNonverbalCue ?? AVATAR_STATE_META[baseEmotionAvatarState].description}
          </p>
        </div>
      </div>

      {/* Bottom Utility Actions */}
      <div className="pt-4 border-t border-ivory-200 space-y-1.5">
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
          <span className={cn('font-medium', aiStatusTone)}>{aiStatus}</span>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                isBackendOnline ? 'bg-sage-600' : 'bg-ivory-400'
              )}
              aria-hidden="true"
            />
            <span>{isBackendOnline ? 'Backend Connected' : 'Backend Offline'}</span>
          </span>
          <span className="lg:hidden font-serif text-sm text-charcoal-900 tabular-nums">
            {formatTime(elapsedTime)}
          </span>
        </div>
      </div>

      {trainerSupportNotice && (
        <div
          className="rounded-lg bg-forest-50 border border-forest-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-forest-900"
          role="status"
        >
          <span>
            Notice: this interaction raised a consent or communication safety concern. Trainer
            support is available whenever you wish to pause or debrief.
          </span>
          <button
            type="button"
            onClick={() => {
              setTrainerSupportNotice(false)
              setShowTrainerSupport(true)
            }}
            className="font-medium underline underline-offset-4 hover:text-terracotta-700"
          >
            Open trainer support
          </button>
        </div>
      )}

      {sendError && (
        <div
          className="rounded-lg bg-terracotta-50 border border-terracotta-200 p-3 flex items-center gap-3 text-sm text-terracotta-800"
          role="alert"
        >
          <AlertCircle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          <span>{sendError}</span>
          <button
            type="button"
            onClick={() => setSendError(null)}
            className="ml-auto text-terracotta-600 hover:text-terracotta-900 px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-500 rounded"
            aria-label="Dismiss error"
          >
            &times;
          </button>
        </div>
      )}

      {/* Three-Panel Desktop Workspace / Mobile Character-First Flow */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="grid gap-5 lg:grid-cols-[256px_minmax(0,1fr)_328px] xl:grid-cols-[272px_minmax(0,1fr)_356px] lg:h-[calc(100vh-152px)] lg:min-h-[540px]"
      >
        {/* LEFT PANEL */}
        <aside
          className="hidden lg:block bg-ivory-paper border border-ivory-300 rounded-lg p-5 shadow-soft min-h-0 lg:overflow-y-auto"
          aria-label="Scenario context and session controls"
        >
          {contextPanelContent}
        </aside>

        {/* CENTER PANEL — Margaret's Training Room & Single Unified Voice/Text Controls */}
        <section
          className="flex flex-col justify-between gap-3 min-w-0 min-h-0 lg:overflow-y-auto"
          aria-label="Virtual resident training room"
        >
          <MargaretRoomSceneEnhanced
            state={displayedAvatarState}
            variant="studio"
            showCaption
            captionText={liveCaption}
            voiceInteractionState={mapVoiceStateToAnimationState(voiceState, margaretEmotion)}
            isSpeaking={sessionState === 'speaking'}
            speechPulse={speechPulse}
          />

          <VoiceControls
            sessionState={voiceState}
            isMicMuted={isMicMuted}
            isSpeakerMuted={isSpeakerMuted}
            isSttSupported={isSttSupported}
            isTtsSupported={isTtsSupported}
            hasLastResponse={hasLastResponse}
            selectedVoiceName={selectedVoiceName}
            interimTranscript={interimTranscript}
            finalTranscript={finalTranscript}
            isSending={isSending}
            isSessionReady={isSessionReady}
            lastError={sendError ? null : voiceError}
            onStartListening={startListening}
            onStopListening={stopListening}
            onToggleMicMute={toggleMicMute}
            onToggleSpeakerMute={toggleSpeakerMute}
            onReplay={replayLastResponse}
            onStopSpeaking={stopSpeaking}
            onSendText={(text) => {
              void handleSendText(text)
            }}
            onClearError={clearVoiceError}
            onRequestEndSession={handleRequestEndSession}
            onRestartSession={handleRestartSession}
            textInput={textInput}
            onTextInputChange={setTextInput}
          />
        </section>

        {/* RIGHT PANEL — Read-Only Live Transcript (no duplicate composer!) */}
        <aside
          className="hidden lg:flex flex-col min-h-0 h-full"
          aria-label="Conversation transcript panel"
        >
          <TranscriptPanel
            messages={messages}
            currentState={sessionState}
            isConnected={isSessionReady}
            isSending={isSending}
            showComposer={false}
            className="h-full"
          />
        </aside>

        {/* MOBILE & TABLET EXPANDABLE PANELS */}
        <div className="lg:hidden space-y-3">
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
                  isConnected={isSessionReady}
                  isSending={isSending}
                  showComposer={false}
                  className="border-0 rounded-none shadow-none max-h-[420px]"
                />
              </div>
            )}
          </div>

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
          handleRequestEndSession()
        }}
      />

      <EndSessionModal
        isOpen={showEndSessionModal}
        isEnding={isEndingSession}
        onCancel={() => setShowEndSessionModal(false)}
        onConfirm={() => {
          void handleConfirmEndSession()
        }}
      />
    </div>
  )
}
