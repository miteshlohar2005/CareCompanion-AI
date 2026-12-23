import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useSpeechRecognition } from './useSpeechRecognition'
import { useTextToSpeech, selectPreferredEnglishVoice } from './useTextToSpeech'
import { useVoiceConversation } from './useVoiceConversation'

interface MockRecognitionInstance {
  continuous: boolean
  interimResults: boolean
  lang: string
  start: ReturnType<typeof vi.fn>
  stop: ReturnType<typeof vi.fn>
  abort: ReturnType<typeof vi.fn>
  onstart: ((ev: Event) => void) | null
  onend: ((ev: Event) => void) | null
  onerror: ((ev: { error: string; message: string }) => void) | null
  onresult: ((ev: { resultIndex: number; results: Array<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
}

interface MockUtteranceInstance {
  text: string
  lang: string
  rate: number
  pitch: number
  volume: number
  voice: SpeechSynthesisVoice | null
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: ((ev: { error: string }) => void) | null
  onboundary: ((ev: unknown) => void) | null
}

let activeRecognition: MockRecognitionInstance | null = null
let activeUtterance: MockUtteranceInstance | null = null
let mockCancel: ReturnType<typeof vi.fn>
let mockSpeak: ReturnType<typeof vi.fn>

function recordRecognition(instance: MockRecognitionInstance) {
  activeRecognition = instance
}

function recordUtterance(instance: MockUtteranceInstance) {
  activeUtterance = instance
}

function installSpeechMocks() {
  activeRecognition = null
  activeUtterance = null

  class MockSpeechRecognition {
    continuous = false
    interimResults = true
    lang = 'en-US'
    start = vi.fn(() => {
      this.onstart?.(new Event('start'))
    })
    stop = vi.fn(() => {
      this.onend?.(new Event('end'))
    })
    abort = vi.fn()
    onstart: ((ev: Event) => void) | null = null
    onend: ((ev: Event) => void) | null = null
    onerror: ((ev: { error: string; message: string }) => void) | null = null
    onresult: ((ev: { resultIndex: number; results: Array<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null = null

    constructor() {
      recordRecognition(this)
    }
  }

  class MockSpeechSynthesisUtterance {
    text: string
    lang = 'en-US'
    rate = 1
    pitch = 1
    volume = 1
    voice: SpeechSynthesisVoice | null = null
    onstart: (() => void) | null = null
    onend: (() => void) | null = null
    onerror: ((ev: { error: string }) => void) | null = null
    onboundary: ((ev: unknown) => void) | null = null

    constructor(text: string) {
      this.text = text
      recordUtterance(this)
    }
  }

  mockCancel = vi.fn(() => {
    if (activeUtterance?.onerror) {
      activeUtterance.onerror({ error: 'canceled' })
    }
  })
  mockSpeak = vi.fn((u: MockUtteranceInstance) => {
    u.onstart?.()
  })

  const mockVoices = [
    { name: 'David', lang: 'en-US', default: false },
    { name: 'Samantha', lang: 'en-US', default: true },
  ] as SpeechSynthesisVoice[]

  Object.defineProperty(window, 'SpeechRecognition', {
    writable: true,
    configurable: true,
    value: MockSpeechRecognition,
  })
  Object.defineProperty(window, 'SpeechSynthesisUtterance', {
    writable: true,
    configurable: true,
    value: MockSpeechSynthesisUtterance,
  })
  Object.defineProperty(window, 'speechSynthesis', {
    writable: true,
    configurable: true,
    value: {
      speak: mockSpeak,
      cancel: mockCancel,
      pause: vi.fn(),
      resume: vi.fn(),
      getVoices: vi.fn(() => mockVoices),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      onvoiceschanged: null,
    },
  })
}

function removeSpeechMocks() {
  delete (window as unknown as Record<string, unknown>).SpeechRecognition
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition
  delete (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance
  delete (window as unknown as Record<string, unknown>).speechSynthesis
}

describe('Phase 3 Voice Hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    installSpeechMocks()
  })

  afterEach(() => {
    removeSpeechMocks()
  })

  it('selects a preferred English female voice when available', () => {
    const voices = [
      { name: 'Alex', lang: 'en-US', default: true },
      { name: 'Google UK English Female', lang: 'en-GB', default: false },
    ] as SpeechSynthesisVoice[]

    expect(selectPreferredEnglishVoice(voices)?.name).toBe('Google UK English Female')
    expect(selectPreferredEnglishVoice([])).toBeNull()
  })

  it('handles speech recognition lifecycle, duplicate finals, and permission denial', () => {
    const onResult = vi.fn()
    const onError = vi.fn()

    const { result, unmount } = renderHook(() =>
      useSpeechRecognition({ onResult, onError })
    )

    expect(result.current.isSupported).toBe(true)

    act(() => {
      expect(result.current.start()).toBe(true)
    })
    expect(result.current.state).toBe('listening')

    // Interim result
    act(() => {
      activeRecognition?.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: false, 0: { transcript: 'Good mor' } }],
      })
    })
    expect(onResult).toHaveBeenCalledWith('Good mor', false)

    // Duplicate final transcript emitted twice should only fire once
    act(() => {
      activeRecognition?.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: 'Good morning Margaret' } }],
      })
      activeRecognition?.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: 'Good morning Margaret' } }],
      })
    })
    expect(onResult).toHaveBeenCalledWith('Good morning Margaret', true)
    expect(onResult.mock.calls.filter((c) => c[1] === true)).toHaveLength(1)

    // Permission denial
    act(() => {
      activeRecognition?.onerror?.({ error: 'not-allowed', message: 'denied' })
    })
    expect(result.current.permissionDenied).toBe(true)
    expect(result.current.state).toBe('error')
    expect(onError).toHaveBeenCalledWith(expect.stringMatching(/Microphone access denied/i))

    const abortSpy = activeRecognition?.abort
    unmount()
    expect(abortSpy).toHaveBeenCalled()
  })

  it('reports unsupported browsers cleanly for text fallback', () => {
    removeSpeechMocks()
    const onError = vi.fn()
    const { result } = renderHook(() => useSpeechRecognition({ onError }))

    expect(result.current.isSupported).toBe(false)
    act(() => {
      expect(result.current.start()).toBe(false)
    })
    expect(onError).toHaveBeenCalledWith(expect.stringMatching(/not supported/i))
  })

  it('handles speech synthesis lifecycle, clean cancellation, and voice selection', async () => {
    const onEnd = vi.fn()
    const onError = vi.fn()
    const { result } = renderHook(() => useTextToSpeech({ onEnd, onError }))

    expect(result.current.isSupported).toBe(true)
    expect(result.current.selectedVoiceName).toBe('Samantha')

    let promise: Promise<void> | undefined
    act(() => {
      promise = result.current.speak('Good morning, dear.')
    })
    expect(result.current.state).toBe('speaking')
    expect(mockSpeak).toHaveBeenCalledTimes(1)

    // Stop cancels cleanly without triggering an error
    act(() => {
      result.current.stop()
    })
    await promise
    expect(result.current.state).toBe('idle')
    expect(onError).not.toHaveBeenCalled()
  })

  it('coordinates voice state machine, prevents mic during speaking, supports replay, and cleans up on end', async () => {
    const onSendMessage = vi.fn().mockResolvedValue(undefined)
    const { result } = renderHook(() => useVoiceConversation({ onSendMessage }))

    // Mic -> final transcript automatically submits to onSendMessage once
    act(() => {
      result.current.startListening()
    })
    expect(result.current.state).toBe('listening')

    await act(async () => {
      activeRecognition?.onresult?.({
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: 'Hello Margaret' } }],
      })
    })
    expect(onSendMessage).toHaveBeenCalledTimes(1)
    expect(onSendMessage).toHaveBeenCalledWith('Hello Margaret')

    // Speak Margaret's response and verify mic cannot start while speaking
    let speakPromise: Promise<void> | undefined
    act(() => {
      speakPromise = result.current.speakMargaretResponse('Oh, hello dear.')
    })
    expect(result.current.state).toBe('speaking')
    expect(result.current.hasLastResponse).toBe(true)

    const callsBefore = activeRecognition?.start.mock.calls.length ?? 0
    act(() => {
      result.current.startListening()
    })
    expect(activeRecognition?.start.mock.calls.length ?? 0).toBe(callsBefore)

    // Finish speech and replay
    act(() => {
      activeUtterance?.onend?.()
    })
    await speakPromise
    expect(result.current.state).toBe('idle')

    act(() => {
      result.current.replayLastResponse()
    })
    expect(mockSpeak).toHaveBeenCalledTimes(2)

    // Mute speaker stops TTS immediately
    act(() => {
      result.current.toggleSpeakerMute()
    })
    expect(result.current.isSpeakerMuted).toBe(true)
    expect(mockCancel).toHaveBeenCalled()

    // Session end stops everything and moves to session_ended
    act(() => {
      result.current.handleSessionEnd()
    })
    expect(result.current.state).toBe('session_ended')

    // Reset restores clean idle state
    act(() => {
      result.current.resetVoiceSession()
    })
    expect(result.current.state).toBe('idle')
    expect(result.current.isMicMuted).toBe(false)
    expect(result.current.isSpeakerMuted).toBe(false)
    expect(result.current.hasLastResponse).toBe(false)
  })
})
