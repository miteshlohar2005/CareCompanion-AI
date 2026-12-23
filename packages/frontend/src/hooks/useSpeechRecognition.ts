import { useState, useCallback, useRef, useEffect } from 'react'

export type SpeechRecognitionState =
  | 'idle'
  | 'requesting_permission'
  | 'listening'
  | 'transcribing'
  | 'error'

export interface SpeechRecognitionOptions {
  lang?: string
  continuous?: boolean
  interimResults?: boolean
  onStart?: () => void
  onEnd?: () => void
  onError?: (error: string) => void
  onResult?: (transcript: string, isFinal: boolean) => void
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string
  readonly message: string
}

interface SpeechRecognitionAlternative {
  readonly transcript: string
  readonly confidence: number
}

interface SpeechRecognitionResult {
  readonly length: number
  readonly isFinal: boolean
  item(index: number): SpeechRecognitionAlternative
  readonly [index: number]: SpeechRecognitionAlternative
}

interface SpeechRecognitionResultList {
  readonly length: number
  item(index: number): SpeechRecognitionResult
  readonly [index: number]: SpeechRecognitionResult
}

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number
  readonly results: SpeechRecognitionResultList
}

interface SpeechRecognitionInstance {
  continuous: boolean
  interimResults: boolean
  lang: string
  start(): void
  stop(): void
  abort(): void
  onstart: ((ev: Event) => void) | null
  onend: ((ev: Event) => void) | null
  onerror: ((ev: SpeechRecognitionErrorEvent) => void) | null
  onresult: ((ev: SpeechRecognitionEvent) => void) | null
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

function mapRecognitionError(code: string, lang: string): string {
  switch (code) {
    case 'no-speech':
      return 'No speech detected. Please press the microphone and try again.'
    case 'audio-capture':
      return 'No microphone detected. Check your audio input device and permissions.'
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access denied. Enable microphone permission in your browser settings or use text input.'
    case 'network':
      return 'Network error during speech recognition. Check your connection or use text input.'
    case 'language-not-supported':
      return `Speech recognition language "${lang}" is not supported in this browser.`
    default:
      return `Speech recognition error (${code}). You can continue using text input.`
  }
}

export function useSpeechRecognition(options: SpeechRecognitionOptions = {}) {
  const {
    lang = 'en-US',
    continuous = false,
    interimResults = true,
    onStart,
    onEnd,
    onError,
    onResult,
  } = options

  const [state, setState] = useState<SpeechRecognitionState>('idle')
  const [isSupported, setIsSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionConstructor()))
  const [permissionDenied, setPermissionDenied] = useState(false)

  const stateRef = useRef(state)
  stateRef.current = state

  const callbacksRef = useRef({ onStart, onEnd, onError, onResult })
  callbacksRef.current = { onStart, onEnd, onError, onResult }

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const isListeningRef = useRef(false)
  const manuallyCancelledRef = useRef(false)
  const emittedFinalRef = useRef<string>('')

  useEffect(() => {
    const SR = getSpeechRecognitionConstructor()
    setIsSupported(Boolean(SR))

    if (!SR) {
      recognitionRef.current = null
      return
    }

    const recognition = new SR()
    recognition.lang = lang
    recognition.continuous = continuous
    recognition.interimResults = interimResults

    recognition.onstart = () => {
      isListeningRef.current = true
      manuallyCancelledRef.current = false
      setState('listening')
      callbacksRef.current.onStart?.()
    }

    recognition.onend = () => {
      isListeningRef.current = false
      if (stateRef.current !== 'error') {
        setState('idle')
      }
      callbacksRef.current.onEnd?.()
    }

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      isListeningRef.current = false

      // Normal cancel/unmount abort should not surface as an error
      if (event.error === 'aborted' && manuallyCancelledRef.current) {
        manuallyCancelledRef.current = false
        setState('idle')
        return
      }

      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setPermissionDenied(true)
      }

      const errorMessage = mapRecognitionError(event.error, lang)
      setState('error')
      callbacksRef.current.onError?.(errorMessage)
    }

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimTranscript = ''
      let finalTranscript = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        const text = result[0]?.transcript ?? ''
        if (result.isFinal) {
          finalTranscript += text
        } else {
          interimTranscript += text
        }
      }

      const trimmedFinal = finalTranscript.trim()
      if (trimmedFinal) {
        if (trimmedFinal === emittedFinalRef.current) {
          return
        }
        emittedFinalRef.current = trimmedFinal
        setState('transcribing')
        callbacksRef.current.onResult?.(trimmedFinal, true)
      } else if (interimTranscript.trim()) {
        callbacksRef.current.onResult?.(interimTranscript.trim(), false)
      }
    }

    recognitionRef.current = recognition

    return () => {
      manuallyCancelledRef.current = true
      isListeningRef.current = false
      try {
        recognition.abort()
      } catch {
        // Ignore teardown errors
      }
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null
      }
    }
  }, [lang, continuous, interimResults])

  const start = useCallback((): boolean => {
    const recognition = recognitionRef.current
    if (!isSupported || !recognition) {
      callbacksRef.current.onError?.(
        'Speech recognition is not supported in this browser. Please use Chrome, Edge, or text input.'
      )
      return false
    }

    if (isListeningRef.current) return false

    manuallyCancelledRef.current = false
    emittedFinalRef.current = ''
    setPermissionDenied(false)
    setState('requesting_permission')

    try {
      recognition.start()
      return true
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to start microphone recognition.'
      setState('error')
      callbacksRef.current.onError?.(message)
      return false
    }
  }, [isSupported])

  const stop = useCallback(() => {
    const recognition = recognitionRef.current
    if (!recognition || !isListeningRef.current) return
    try {
      recognition.stop()
    } catch {
      // Ignore if already stopped
    }
  }, [])

  const cancel = useCallback(() => {
    const recognition = recognitionRef.current
    manuallyCancelledRef.current = true
    isListeningRef.current = false
    emittedFinalRef.current = ''
    if (!recognition) {
      setState('idle')
      return
    }
    try {
      recognition.abort()
    } catch {
      try {
        recognition.stop()
      } catch {
        // Ignore
      }
    }
    setState('idle')
  }, [])

  const clearError = useCallback(() => {
    setState('idle')
    setPermissionDenied(false)
  }, [])

  return {
    state,
    isSupported,
    permissionDenied,
    start,
    stop,
    cancel,
    clearError,
  }
}
