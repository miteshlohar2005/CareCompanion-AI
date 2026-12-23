import type { ResidentAvatarState } from '@/types'

export interface AvatarStateMeta {
  label: string
  description: string
  captionHint: string
  ringClass: string
  pulseColor: string
  badgeBgClass: string
  badgeTextClass: string
  dotClass: string
  headTiltDeg: number
  headOffsetY: number
}

export const RESIDENT_AVATAR_STATES: ResidentAvatarState[] = [
  'idle',
  'listening',
  'speaking',
  'hesitant',
  'reassured',
  'uncomfortable',
]

export const AVATAR_STATE_META: Record<ResidentAvatarState, AvatarStateMeta> = {
  idle: {
    label: 'Calm',
    description: 'relaxed and calm',
    captionHint: 'Margaret is seated quietly by the morning window.',
    ringClass: 'border-ivory-300 shadow-soft',
    pulseColor: '#A8B9A5',
    badgeBgClass: 'bg-ivory-paper/95 border-ivory-300',
    badgeTextClass: 'text-charcoal-800',
    dotClass: 'bg-sage-500',
    headTiltDeg: 0,
    headOffsetY: 0,
  },
  listening: {
    label: 'Listening',
    description: 'listening attentively',
    captionHint: 'Listening posture preview — voice recognition is pending integration.',
    ringClass: 'border-forest-700 shadow-soft',
    pulseColor: '#173D34',
    badgeBgClass: 'bg-forest-50/95 border-forest-200',
    badgeTextClass: 'text-forest-900',
    dotClass: 'bg-forest-700',
    headTiltDeg: 1.8,
    headOffsetY: 0.5,
  },
  speaking: {
    label: 'Speaking',
    description: 'speaking warmly',
    captionHint: 'Speaking expression preview — voice synthesis is pending integration.',
    ringClass: 'border-forest-800 shadow-soft',
    pulseColor: '#173D34',
    badgeBgClass: 'bg-forest-50/95 border-forest-300',
    badgeTextClass: 'text-forest-900',
    dotClass: 'bg-forest-800',
    headTiltDeg: -0.8,
    headOffsetY: -0.5,
  },
  hesitant: {
    label: 'Hesitant',
    description: 'looking hesitant and uncertain',
    captionHint: 'Hesitant expression preview — prepared for future scenario integration.',
    ringClass: 'border-terracotta-300 shadow-soft',
    pulseColor: '#B97860',
    badgeBgClass: 'bg-terracotta-50/95 border-terracotta-200',
    badgeTextClass: 'text-terracotta-900',
    dotClass: 'bg-terracotta-400',
    headTiltDeg: -2.2,
    headOffsetY: 1.5,
  },
  reassured: {
    label: 'Reassured',
    description: 'smiling gently and feeling reassured',
    captionHint: 'Reassured expression preview — prepared for future scenario integration.',
    ringClass: 'border-sage-500 shadow-soft',
    pulseColor: '#657C63',
    badgeBgClass: 'bg-sage-50/95 border-sage-200',
    badgeTextClass: 'text-sage-900',
    dotClass: 'bg-sage-600',
    headTiltDeg: 1.2,
    headOffsetY: -0.5,
  },
  uncomfortable: {
    label: 'Uncomfortable',
    description: 'appearing slightly uncomfortable',
    captionHint: 'Uncomfortable expression preview — prepared for future scenario integration.',
    ringClass: 'border-terracotta-400 shadow-soft',
    pulseColor: '#B97860',
    badgeBgClass: 'bg-terracotta-50/95 border-terracotta-300',
    badgeTextClass: 'text-terracotta-900',
    dotClass: 'bg-terracotta-600',
    headTiltDeg: -2.8,
    headOffsetY: 2.2,
  },
}
