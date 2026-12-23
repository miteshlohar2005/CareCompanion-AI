import { useRef, useEffect, useCallback, useState, useMemo } from 'react'

export type VoiceAnimationState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'calm'
  | 'hesitant'
  | 'reassured'
  | 'uncomfortable'

export interface VoiceAnimationConfig {
  breathingEnabled: boolean
  blinkingEnabled: boolean
  headMovementEnabled: boolean
  lipSyncEnabled: boolean
}

export interface LipSyncData {
  amplitude: number
  timestamp: number
}

const DEFAULT_CONFIG: VoiceAnimationConfig = {
  breathingEnabled: true,
  blinkingEnabled: true,
  headMovementEnabled: true,
  lipSyncEnabled: true,
}

export function useVoiceAnimations(
  state: VoiceAnimationState,
  config: Partial<VoiceAnimationConfig> = {}
) {
  const finalConfig = useMemo(() => ({ ...DEFAULT_CONFIG, ...config }), [config])

  const animationRefs = useRef({
    breathing: null as number | null,
    blinking: null as number | null,
    headMovement: null as number | null,
    lipSync: null as number | null,
    audioContext: null as AudioContext | null,
    analyser: null as AnalyserNode | null,
    dataArray: null as Uint8Array<ArrayBuffer> | null,
  })

  const elementRefs = useRef({
    mouth: null as SVGEllipseElement | null,
    jaw: null as SVGPathElement | null,
    leftEye: null as SVGEllipseElement | null,
    rightEye: null as SVGEllipseElement | null,
    leftBrow: null as SVGPathElement | null,
    rightBrow: null as SVGPathElement | null,
    head: null as SVGGElement | null,
    torso: null as SVGPathElement | null,
  })

  const registerElements = useCallback((elements: typeof elementRefs.current) => {
    elementRefs.current = elements
  }, [])

  const setLipSyncFromAudio = useCallback(
    (audioElement: HTMLAudioElement) => {
      if (!DEFAULT_CONFIG.lipSyncEnabled) return

      try {
        const { current: refs } = animationRefs
        const AudioContextConstructor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext

        if (!refs.audioContext) {
          refs.audioContext = new AudioContextConstructor()
          refs.analyser = refs.audioContext.createAnalyser()
          refs.analyser.fftSize = 256
          refs.analyser.smoothingTimeConstant = 0.8
          refs.dataArray = new Uint8Array(refs.analyser.frequencyBinCount)

          const source = refs.audioContext.createMediaElementSource(audioElement)
          source.connect(refs.analyser)
          refs.analyser.connect(refs.audioContext.destination)
        }

        if (refs.lipSync) {
          cancelAnimationFrame(refs.lipSync)
        }

        const updateMouth = () => {
          if (!refs.analyser || !refs.dataArray) return

          refs.analyser.getByteFrequencyData(refs.dataArray)

          let sum = 0
          const dataArray = refs.dataArray
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i]
          }
          const average = sum / refs.dataArray.length
          const normalized = Math.min(average / 128, 1)

          const mouth = elementRefs.current.mouth
          if (mouth) {
            const baseRy = 4
            const maxRy = 12
            mouth.setAttribute('ry', String(baseRy + normalized * (maxRy - baseRy)))
          }

          const jaw = elementRefs.current.jaw
          if (jaw) {
            const baseY = 176
            const maxOpen = 12
            const path = jaw.getAttribute('d')
            if (path) {
              const newPath = path.replace(/Q[^Z]*Z/, `Q343 ${343 - normalized * 8} 352 ${baseY + normalized * maxOpen}`)
              jaw.setAttribute('d', newPath)
            }
          }

          refs.lipSync = requestAnimationFrame(updateMouth)
        }

        updateMouth()
      } catch (error) {
        console.warn('Lip sync setup failed:', error)
      }
    },
    []
  )

  const stopLipSync = useCallback(() => {
    const { current: refs } = animationRefs
    if (refs.lipSync) {
      cancelAnimationFrame(refs.lipSync)
      refs.lipSync = null
    }
    if (refs.audioContext) {
      refs.audioContext.close()
      refs.audioContext = null
      refs.analyser = null
      refs.dataArray = null
    }

    const mouth = elementRefs.current.mouth
    if (mouth) mouth.setAttribute('ry', '4')
  }, [])

  const applyEmotionalState = useCallback(
    (emotion: VoiceAnimationState) => {
      const { current: elements } = elementRefs

      const mouthShapes: Record<VoiceAnimationState, { ry: number; isOpen: boolean }> = {
        idle: { ry: 4, isOpen: false },
        listening: { ry: 4, isOpen: false },
        thinking: { ry: 3, isOpen: false },
        speaking: { ry: 8, isOpen: true },
        calm: { ry: 4, isOpen: false },
        hesitant: { ry: 3, isOpen: false },
        reassured: { ry: 5, isOpen: false },
        uncomfortable: { ry: 3, isOpen: false },
      }

      const browShapes: Record<VoiceAnimationState, { left: string; right: string }> = {
        idle: {
          left: 'M86 96 Q98 90 110 95',
          right: 'M130 95 Q142 90 154 96',
        },
        listening: {
          left: 'M85 93 Q98 86 110 92',
          right: 'M130 92 Q142 86 155 93',
        },
        thinking: {
          left: 'M86 94 Q98 88 110 93',
          right: 'M130 93 Q142 88 154 94',
        },
        speaking: {
          left: 'M86 94 Q98 88 110 93',
          right: 'M130 93 Q142 88 154 94',
        },
        calm: {
          left: 'M86 96 Q98 90 110 95',
          right: 'M130 95 Q142 90 154 96',
        },
        hesitant: {
          left: 'M86 98 Q98 95 110 90',
          right: 'M130 90 Q142 95 154 98',
        },
        reassured: {
          left: 'M85 94 Q98 88 110 93',
          right: 'M130 93 Q142 88 155 94',
        },
        uncomfortable: {
          left: 'M86 99 Q98 96 110 91',
          right: 'M130 91 Q142 96 154 99',
        },
      }

      const shape = mouthShapes[emotion] || mouthShapes.idle
      const brows = browShapes[emotion] || browShapes.idle

      if (elements.mouth) {
        elements.mouth.setAttribute('ry', String(shape.ry))
      }

      if (elements.leftBrow) {
        elements.leftBrow.setAttribute('d', brows.left)
      }
      if (elements.rightBrow) {
        elements.rightBrow.setAttribute('d', brows.right)
      }
    },
    []
  )

  const applyInteractionState = useCallback(
    (interactionState: VoiceAnimationState) => {
      applyEmotionalState(interactionState)
    },
    [applyEmotionalState]
  )

  useEffect(() => {
    applyInteractionState(state)
  }, [state, applyInteractionState])

  useEffect(() => {
    return () => {
      stopLipSync()
      const { current: refs } = animationRefs
      if (refs.blinking) clearInterval(refs.blinking)
      if (refs.breathing) clearInterval(refs.breathing)
      if (refs.headMovement) clearInterval(refs.headMovement)
    }
  }, [stopLipSync])

  return {
    registerElements,
    setLipSyncFromAudio,
    stopLipSync,
    applyEmotionalState,
    config: finalConfig,
  }
}

export function useReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
      setPrefersReduced(mediaQuery.matches)

      const handler = (event: MediaQueryListEvent) => {
        setPrefersReduced(event.matches)
      }
      mediaQuery.addEventListener('change', handler)
      return () => mediaQuery.removeEventListener('change', handler)
    }
  }, [])

  return prefersReduced
}