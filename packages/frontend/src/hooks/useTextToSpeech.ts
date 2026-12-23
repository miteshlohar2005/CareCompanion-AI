import { useState, useCallback, useRef, useEffect } from 'react'

export type TtsProvider = 'browser' | 'cloud'
export type TtsState = 'idle' | 'speaking' | 'paused' | 'error'

export interface TtsOptions {
  provider?: TtsProvider
  voice?: string
  lang?: string
  rate?: number
  pitch?: number
  volume?: number
  onStart?: () => void
  onEnd?: () => void
  onError?: (error: string) => void
  onBoundary?: (event: SpeechSynthesisEvent) => void
}

const PREFERRED_FEMALE_VOICE_HINTS = [
  'samantha',
  'karen',
  'moira',
  'victoria',
  'serena',
  'kate',
  'fiona',
  'tessa',
  'martha',
  'libby',
  'sonia',
  'aria',
  'jenny',
  'zira',
  'susan',
  'hazel',
  'google uk english female',
  'google us english',
  'female',
]

export function selectPreferredEnglishVoice(
  voices: SpeechSynthesisVoice[],
  preferredName?: string
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null

  if (preferredName) {
    const exact = voices.find((v) => v.name === preferredName)
    if (exact) return exact
  }

  const englishVoices = voices.filter((v) => /^en([-_]|$)/i.test(v.lang))
  const pool = englishVoices.length > 0 ? englishVoices : voices

  for (const hint of PREFERRED_FEMALE_VOICE_HINTS) {
    const match = pool.find((v) => v.name.toLowerCase().includes(hint))
    if (match) return match
  }

  const defaultEnglish = englishVoices.find((v) => v.default)
  return defaultEnglish ?? pool[0] ?? null
}

function isBrowserSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  )
}

export function useTextToSpeech(options: TtsOptions = {}) {
  const [state, setState] = useState<TtsState>('idle')
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [isSupported, setIsSupported] = useState<boolean>(() => isBrowserSpeechSynthesisSupported())
  const [provider] = useState<TtsProvider>('browser')

  const optionsRef = useRef(options)
  optionsRef.current = options

  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const cancelledRef = useRef(false)

  useEffect(() => {
    const supported = isBrowserSpeechSynthesisSupported()
    setIsSupported(supported)
    if (!supported) return

    const synth = window.speechSynthesis
    const loadVoices = () => {
      try {
        setVoices(synth.getVoices())
      } catch {
        setVoices([])
      }
    }

    loadVoices()
    const handleVoicesChanged = () => loadVoices()
    synth.addEventListener?.('voiceschanged', handleVoicesChanged)
    if (!synth.addEventListener) {
      synth.onvoiceschanged = handleVoicesChanged
    }

    return () => {
      cancelledRef.current = true
      try {
        synth.cancel()
      } catch {
        // Ignore teardown errors
      }
      synth.removeEventListener?.('voiceschanged', handleVoicesChanged)
      activeUtteranceRef.current = null
    }
  }, [])

  const selectedVoice = selectPreferredEnglishVoice(voices, options.voice)

  const stop = useCallback(() => {
    cancelledRef.current = true
    activeUtteranceRef.current = null
    if (isBrowserSpeechSynthesisSupported()) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore
      }
    }
    setState('idle')
  }, [])

  const speak = useCallback(
    (text: string, speakOptions: TtsOptions = {}): Promise<void> => {
      const cleaned = text.trim()
      if (!cleaned) return Promise.resolve()

      if (!isBrowserSpeechSynthesisSupported()) {
        return Promise.resolve()
      }

      const synth = window.speechSynthesis
      const merged: TtsOptions = { ...optionsRef.current, ...speakOptions }

      // Cancel any ongoing speech cleanly to prevent overlapping audio
      cancelledRef.current = true
      try {
        synth.cancel()
      } catch {
        // Ignore
      }

      cancelledRef.current = false
      const utterance = new SpeechSynthesisUtterance(cleaned)
      activeUtteranceRef.current = utterance

      const availableVoices = (() => {
        try {
          return synth.getVoices()
        } catch {
          return []
        }
      })()
      const chosenVoice = selectPreferredEnglishVoice(availableVoices, merged.voice)

      utterance.lang = merged.lang || chosenVoice?.lang || 'en-US'
      utterance.rate = merged.rate ?? 0.9
      utterance.pitch = merged.pitch ?? 1.0
      utterance.volume = merged.volume ?? 1.0
      if (chosenVoice) {
        utterance.voice = chosenVoice
      }

      return new Promise<void>((resolve) => {
        let settled = false
        const finish = () => {
          if (settled) return
          settled = true
          if (activeUtteranceRef.current === utterance) {
            activeUtteranceRef.current = null
          }
          resolve()
        }

        utterance.onstart = () => {
          if (cancelledRef.current) return
          setState('speaking')
          merged.onStart?.()
        }

        utterance.onend = () => {
          setState('idle')
          merged.onEnd?.()
          finish()
        }

        utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
          // Normal cancellation/interruption must not surface as a playback error
          if (cancelledRef.current || event.error === 'canceled' || event.error === 'interrupted') {
            setState('idle')
            finish()
            return
          }
          setState('error')
          merged.onError?.(`Speech playback error (${event.error}). You can still read Margaret's reply in the transcript.`)
          finish()
        }

        utterance.onboundary = (event) => {
          if (cancelledRef.current) return
          merged.onBoundary?.(event)
        }

        try {
          setState('speaking')
          synth.speak(utterance)
        } catch {
          setState('error')
          merged.onError?.('Unable to play voice output in this browser.')
          finish()
        }
      })
    },
    []
  )

  const pause = useCallback(() => {
    if (!isBrowserSpeechSynthesisSupported()) return
    try {
      window.speechSynthesis.pause()
      setState('paused')
    } catch {
      // Ignore
    }
  }, [])

  const resume = useCallback(() => {
    if (!isBrowserSpeechSynthesisSupported()) return
    try {
      window.speechSynthesis.resume()
      setState('speaking')
    } catch {
      // Ignore
    }
  }, [])

  return {
    state,
    voices,
    selectedVoiceName: selectedVoice?.name ?? null,
    isSupported,
    provider,
    speak,
    stop,
    pause,
    resume,
  }
}
