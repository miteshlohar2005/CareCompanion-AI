import { useState, useCallback, useRef, useEffect } from 'react'
import { useSpeechRecognition } from './useSpeechRecognition'
import { useTextToSpeech } from './useTextToSpeech'

export type VoiceConversationState =
  | 'idle'
  | 'requesting_permission'
  | 'listening'
  | 'transcribing'
  | 'thinking'
  | 'speaking'
  | 'muted'
  | 'error'
  | 'session_ended'

export interface VoiceConversationOptions {
  onTranscript?: (text: string, isFinal: boolean) => void
  onSendMessage?: (text: string) => Promise<void>
  onStateChange?: (state: VoiceConversationState) => void
  onError?: (error: string) => void
}

export function useVoiceConversation(options: VoiceConversationOptions = {}) {
  const { onTranscript, onSendMessage, onStateChange, onError } = options

  const [voiceState, setVoiceState] = useState<VoiceConversationState>('idle')
  const [isMicMuted, setIsMicMuted] = useState(false)
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false)
  const [interimTranscript, setInterimTranscript] = useState('')
  const [finalTranscript, setFinalTranscript] = useState('')
  const [lastError, setLastError] = useState<string | null>(null)
  const [hasLastResponse, setHasLastResponse] = useState(false)
  const [speechPulse, setSpeechPulse] = useState(false)

  const voiceStateRef = useRef<VoiceConversationState>('idle')
  const isMicMutedRef = useRef(false)
  const isSpeakerMutedRef = useRef(false)
  const isProcessingRef = useRef(false)
  const lastSubmittedRef = useRef<{ text: string; at: number } | null>(null)
  const lastSpokenMessageRef = useRef('')
  const sessionEpochRef = useRef(0)
  const boundaryTimerRef = useRef<number | null>(null)

  const callbacksRef = useRef({ onTranscript, onSendMessage, onStateChange, onError })
  callbacksRef.current = { onTranscript, onSendMessage, onStateChange, onError }

  const updateState = useCallback((newState: VoiceConversationState) => {
    voiceStateRef.current = newState
    setVoiceState(newState)
    callbacksRef.current.onStateChange?.(newState)
  }, [])

  const clearBoundaryTimer = useCallback(() => {
    if (boundaryTimerRef.current !== null) {
      window.clearTimeout(boundaryTimerRef.current)
      boundaryTimerRef.current = null
    }
  }, [])

  const triggerSpeechBoundaryPulse = useCallback(() => {
    setSpeechPulse(true)
    clearBoundaryTimer()
    boundaryTimerRef.current = window.setTimeout(() => {
      setSpeechPulse(false)
    }, 140)
  }, [clearBoundaryTimer])

  const submitVoiceTranscript = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim()
      if (!trimmed) return
      if (voiceStateRef.current === 'session_ended') return
      if (isProcessingRef.current) return

      const now = Date.now()
      // Guard duplicate final events emitted by Web Speech API for the same utterance
      if (
        lastSubmittedRef.current &&
        lastSubmittedRef.current.text === trimmed &&
        now - lastSubmittedRef.current.at < 2500
      ) {
        return
      }

      lastSubmittedRef.current = { text: trimmed, at: now }
      isProcessingRef.current = true
      const epochAtStart = sessionEpochRef.current

      setLastError(null)
      updateState('thinking')

      try {
        await callbacksRef.current.onSendMessage?.(trimmed)
      } catch (error) {
        // Allow immediate retry of the same message after a failed AI request
        lastSubmittedRef.current = null
        if (sessionEpochRef.current !== epochAtStart) return
        const message = error instanceof Error ? error.message : 'Failed to send message'
        setLastError(message)
        updateState('error')
        callbacksRef.current.onError?.(message)
      } finally {
        isProcessingRef.current = false
        if (sessionEpochRef.current === epochAtStart && voiceStateRef.current === 'thinking') {
          updateState(isMicMutedRef.current ? 'muted' : 'idle')
        }
      }
    },
    [updateState]
  )

  const handleRecognitionStart = useCallback(() => {
    if (voiceStateRef.current === 'session_ended') return
    setInterimTranscript('')
    setFinalTranscript('')
    updateState('listening')
  }, [updateState])

  const handleRecognitionEnd = useCallback(() => {
    if (
      voiceStateRef.current === 'listening' ||
      voiceStateRef.current === 'requesting_permission'
    ) {
      updateState(isMicMutedRef.current ? 'muted' : 'idle')
    }
  }, [updateState])

  const handleRecognitionError = useCallback(
    (error: string) => {
      setLastError(error)
      updateState('error')
      callbacksRef.current.onError?.(error)
    },
    [updateState]
  )

  const handleRecognitionResult = useCallback(
    (transcript: string, isFinal: boolean) => {
      if (voiceStateRef.current === 'session_ended') return
      if (isFinal) {
        setFinalTranscript(transcript)
        setInterimTranscript('')
        callbacksRef.current.onTranscript?.(transcript, true)
        updateState('transcribing')
        void submitVoiceTranscript(transcript)
      } else {
        setInterimTranscript(transcript)
        callbacksRef.current.onTranscript?.(transcript, false)
      }
    },
    [submitVoiceTranscript, updateState]
  )

  const handleTtsStart = useCallback(() => {
    if (voiceStateRef.current === 'session_ended') return
    updateState('speaking')
  }, [updateState])

  const handleTtsEnd = useCallback(() => {
    clearBoundaryTimer()
    setSpeechPulse(false)
    if (voiceStateRef.current === 'speaking') {
      updateState(isMicMutedRef.current ? 'muted' : 'idle')
    }
  }, [clearBoundaryTimer, updateState])

  const handleTtsError = useCallback(
    (error: string) => {
      clearBoundaryTimer()
      setSpeechPulse(false)
      setLastError(error)
      updateState('error')
      callbacksRef.current.onError?.(error)
    },
    [clearBoundaryTimer, updateState]
  )

  const {
    state: recognitionState,
    isSupported: isSttSupported,
    permissionDenied,
    start: startStt,
    stop: stopStt,
    cancel: cancelStt,
    clearError: clearRecognitionError,
  } = useSpeechRecognition({
    lang: 'en-US',
    continuous: false,
    interimResults: true,
    onStart: handleRecognitionStart,
    onEnd: handleRecognitionEnd,
    onError: handleRecognitionError,
    onResult: handleRecognitionResult,
  })

  const {
    state: ttsState,
    isSupported: isTtsSupported,
    selectedVoiceName,
    provider: ttsProvider,
    speak,
    stop: stopTts,
  } = useTextToSpeech({
    provider: 'browser',
    lang: 'en-US',
    rate: 0.9,
    pitch: 1.0,
    volume: 1.0,
    onStart: handleTtsStart,
    onEnd: handleTtsEnd,
    onError: handleTtsError,
    onBoundary: triggerSpeechBoundaryPulse,
  })

  useEffect(() => {
    return () => {
      sessionEpochRef.current += 1
      clearBoundaryTimer()
      cancelStt()
      stopTts()
    }
  }, [clearBoundaryTimer, cancelStt, stopTts])

  const startListening = useCallback(() => {
    if (voiceStateRef.current === 'session_ended') return
    if (isMicMutedRef.current) return
    if (isProcessingRef.current) return
    // Prevent microphone feedback while Margaret is speaking or thinking
    if (
      voiceStateRef.current === 'speaking' ||
      voiceStateRef.current === 'thinking' ||
      voiceStateRef.current === 'requesting_permission'
    ) {
      return
    }

    setLastError(null)
    setFinalTranscript('')
    setInterimTranscript('')

    updateState('requesting_permission')
    const started = startStt()
    const currentAfterStart = voiceStateRef.current as VoiceConversationState
    if (!started && currentAfterStart === 'requesting_permission') {
      updateState(isMicMutedRef.current ? 'muted' : 'idle')
    }
  }, [startStt, updateState])

  const stopListening = useCallback(() => {
    stopStt()
    if (
      voiceStateRef.current === 'listening' ||
      voiceStateRef.current === 'transcribing' ||
      voiceStateRef.current === 'requesting_permission'
    ) {
      updateState(isMicMutedRef.current ? 'muted' : 'idle')
    }
  }, [stopStt, updateState])

  const toggleMicMute = useCallback(() => {
    const nextMuted = !isMicMutedRef.current
    isMicMutedRef.current = nextMuted
    setIsMicMuted(nextMuted)

    if (nextMuted) {
      cancelStt()
      if (
        voiceStateRef.current !== 'speaking' &&
        voiceStateRef.current !== 'thinking' &&
        voiceStateRef.current !== 'session_ended'
      ) {
        updateState('muted')
      }
    } else if (voiceStateRef.current === 'muted') {
      updateState('idle')
    }
  }, [cancelStt, updateState])

  const toggleSpeakerMute = useCallback(() => {
    const nextMuted = !isSpeakerMutedRef.current
    isSpeakerMutedRef.current = nextMuted
    setIsSpeakerMuted(nextMuted)

    if (nextMuted) {
      clearBoundaryTimer()
      setSpeechPulse(false)
      stopTts()
      if (voiceStateRef.current === 'speaking') {
        updateState(isMicMutedRef.current ? 'muted' : 'idle')
      }
    }
  }, [clearBoundaryTimer, stopTts, updateState])

  const speakMargaretResponse = useCallback(
    async (text: string) => {
      const cleaned = text.trim()
      if (!cleaned) return
      if (voiceStateRef.current === 'session_ended') return

      lastSpokenMessageRef.current = cleaned
      setHasLastResponse(true)

      if (isSpeakerMutedRef.current || !isTtsSupported) {
        return
      }

      // Ensure microphone is closed before Margaret speaks to prevent echo/feedback loops
      cancelStt()
      setLastError(null)
      const epochAtStart = sessionEpochRef.current
      await speak(cleaned)
      if (sessionEpochRef.current !== epochAtStart) {
        stopTts()
      }
    },
    [isTtsSupported, cancelStt, speak, stopTts]
  )

  const replayLastResponse = useCallback(() => {
    if (voiceStateRef.current === 'session_ended') return
    if (!lastSpokenMessageRef.current || isSpeakerMutedRef.current || !isTtsSupported) return
    if (isProcessingRef.current) return
    void speakMargaretResponse(lastSpokenMessageRef.current)
  }, [isTtsSupported, speakMargaretResponse])

  const stopSpeaking = useCallback(() => {
    clearBoundaryTimer()
    setSpeechPulse(false)
    stopTts()
    if (voiceStateRef.current === 'speaking') {
      updateState(isMicMutedRef.current ? 'muted' : 'idle')
    }
  }, [clearBoundaryTimer, stopTts, updateState])

  const sendTextMessage = useCallback(
    async (text: string) => {
      cancelStt()
      await submitVoiceTranscript(text)
    },
    [cancelStt, submitVoiceTranscript]
  )

  const clearError = useCallback(() => {
    setLastError(null)
    clearRecognitionError()
    if (voiceStateRef.current === 'error') {
      updateState(isMicMutedRef.current ? 'muted' : 'idle')
    }
  }, [clearRecognitionError, updateState])

  const handleSessionEnd = useCallback(() => {
    sessionEpochRef.current += 1
    clearBoundaryTimer()
    setSpeechPulse(false)
    cancelStt()
    stopTts()
    isProcessingRef.current = false
    updateState('session_ended')
  }, [clearBoundaryTimer, cancelStt, stopTts, updateState])

  const resetVoiceSession = useCallback(() => {
    sessionEpochRef.current += 1
    clearBoundaryTimer()
    setSpeechPulse(false)
    cancelStt()
    stopTts()
    isProcessingRef.current = false
    isMicMutedRef.current = false
    isSpeakerMutedRef.current = false
    lastSubmittedRef.current = null
    lastSpokenMessageRef.current = ''
    setIsMicMuted(false)
    setIsSpeakerMuted(false)
    setInterimTranscript('')
    setFinalTranscript('')
    setLastError(null)
    setHasLastResponse(false)
    clearRecognitionError()
    updateState('idle')
  }, [clearBoundaryTimer, cancelStt, stopTts, clearRecognitionError, updateState])

  return {
    state: voiceState,
    isMicMuted,
    isSpeakerMuted,
    interimTranscript,
    finalTranscript,
    lastError,
    hasLastResponse,
    speechPulse,
    permissionDenied,
    isSttSupported,
    isTtsSupported,
    selectedVoiceName,
    ttsProvider,
    recognitionState,
    ttsState,
    startListening,
    stopListening,
    toggleMicMute,
    toggleSpeakerMute,
    replayLastResponse,
    stopSpeaking,
    sendTextMessage,
    speakMargaretResponse,
    clearError,
    handleSessionEnd,
    resetVoiceSession,
  }
}
