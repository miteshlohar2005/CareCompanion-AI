import { useId } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'
import type { ResidentAvatarState } from '@/types'
import { AVATAR_STATE_META } from './residentAvatarStates'

export interface ResidentAvatarProps {
  name: string
  age: number
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero'
  state?: ResidentAvatarState
  showLabel?: boolean
  showStateBadge?: boolean
  className?: string
  frameClassName?: string
}

const sizeClasses: Record<NonNullable<ResidentAvatarProps['size']>, string> = {
  xs: 'w-8 h-8 border',
  sm: 'w-12 h-12 border',
  md: 'w-20 h-20 border-2',
  lg: 'w-32 h-32 border-2',
  xl: 'w-40 h-40 sm:w-44 sm:h-44 border-2',
  hero: 'w-60 h-60 sm:w-72 sm:h-72 lg:w-[21rem] lg:h-[21rem] border-2',
}

function MargaretPortraitSvg({ state }: { state: ResidentAvatarState }) {
  const uid = useId().replace(/:/g, '')
  const bgGradId = `${uid}-bg`
  const skinGradId = `${uid}-skin`
  const hairLightId = `${uid}-hair-light`
  const hairDarkId = `${uid}-hair-dark`
  const cardiganGradId = `${uid}-cardigan`
  const clipCircleId = `${uid}-clip`
  const blushId = `${uid}-blush`

  const meta = AVATAR_STATE_META[state]
  const eyeShiftX = state === 'hesitant' ? -2 : state === 'uncomfortable' ? 2.2 : 0
  const eyeShiftY = state === 'hesitant' ? 1.4 : state === 'uncomfortable' ? 1.6 : state === 'listening' ? -0.5 : 0
  const eyeScaleY =
    state === 'reassured' ? 0.84 : state === 'uncomfortable' ? 0.82 : state === 'listening' ? 1.07 : 1

  const leftBrowPath: Record<ResidentAvatarState, string> = {
    idle: 'M86 96 Q98 90 110 95',
    listening: 'M85 93 Q98 86 110 92',
    speaking: 'M86 94 Q98 88 110 93',
    hesitant: 'M86 98 Q98 95 110 90',
    reassured: 'M85 94 Q98 88 110 93',
    uncomfortable: 'M86 99 Q98 96 110 91',
  }

  const rightBrowPath: Record<ResidentAvatarState, string> = {
    idle: 'M130 95 Q142 90 154 96',
    listening: 'M130 92 Q142 86 155 93',
    speaking: 'M130 93 Q142 88 154 94',
    hesitant: 'M130 90 Q142 95 154 98',
    reassured: 'M130 93 Q142 88 155 94',
    uncomfortable: 'M130 91 Q142 96 154 99',
  }

  const mouthPath: Record<ResidentAvatarState, string> = {
    idle: 'M105 144 Q120 153 135 144',
    listening: 'M107 144 Q120 150 133 144',
    speaking: 'M108 143 Q120 140 132 143 Q120 154 108 143 Z',
    hesitant: 'M108 146 Q119 144 131 147',
    reassured: 'M102 142 Q120 156 138 142',
    uncomfortable: 'M108 149 Q120 143 132 149',
  }

  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full block"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={bgGradId} cx="50%" cy="35%" r="72%">
          <stop offset="0%" stopColor="#F7F4EC" />
          <stop offset="65%" stopColor="#EAE6DA" />
          <stop offset="100%" stopColor="#D6D6C9" />
        </radialGradient>
        <linearGradient id={skinGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F5DAC6" />
          <stop offset="60%" stopColor="#EBC5AC" />
          <stop offset="100%" stopColor="#DCB095" />
        </linearGradient>
        <linearGradient id={hairLightId} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#F4F5F6" />
          <stop offset="50%" stopColor="#DCE0E4" />
          <stop offset="100%" stopColor="#B8C0C7" />
        </linearGradient>
        <linearGradient id={hairDarkId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#AEB6BE" />
          <stop offset="100%" stopColor="#848E98" />
        </linearGradient>
        <linearGradient id={cardiganGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#62806A" />
          <stop offset="50%" stopColor="#4E6C57" />
          <stop offset="100%" stopColor="#3E5846" />
        </linearGradient>
        <radialGradient id={blushId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#D99180" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#D99180" stopOpacity="0" />
        </radialGradient>
        <clipPath id={clipCircleId}>
          <circle cx="120" cy="120" r="120" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipCircleId})`}>
        <rect width="240" height="240" fill={`url(#${bgGradId})`} />

        {/* Sage-green knit cardigan */}
        <path
          d="M28 244 C30 202 52 178 86 168 L154 168 C188 178 210 202 212 244 Z"
          fill={`url(#${cardiganGradId})`}
        />
        <path d="M88 168 L120 242 L152 168 Z" fill="#FCFBF7" />
        <g fill="#FFFDF8" stroke="#CFC7B6" strokeWidth="0.6">
          <circle cx="101" cy="176" r="2.6" />
          <circle cx="107.5" cy="180" r="2.8" />
          <circle cx="114" cy="182.3" r="2.9" />
          <circle cx="120" cy="183" r="3" />
          <circle cx="126" cy="182.3" r="2.9" />
          <circle cx="132.5" cy="180" r="2.8" />
          <circle cx="139" cy="176" r="2.6" />
        </g>
        <path d="M88 168 C94 188 103 212 114 244 L98 244 C86 212 78 188 78 171 Z" fill="#3C5544" />
        <path d="M152 168 C146 188 137 212 126 244 L142 244 C154 212 162 188 162 171 Z" fill="#3C5544" />

        {/* Neck */}
        <path d="M104 152 L102 172 Q120 181 138 172 L136 152 Z" fill="#DCAC90" />

        <motion.g
          animate={{ rotate: meta.headTiltDeg, y: meta.headOffsetY }}
          transition={{ type: 'spring', stiffness: 110, damping: 16 }}
          style={{ originX: '120px', originY: '165px' }}
        >
          {/* Silver-grey hair back */}
          <path
            d="M66 112 C62 82 78 46 120 44 C162 46 178 82 174 112 C173 136 164 152 146 156 L94 156 C76 152 67 136 66 112 Z"
            fill={`url(#${hairDarkId})`}
          />
          <ellipse cx="75" cy="126" rx="14" ry="18" fill={`url(#${hairLightId})`} />
          <ellipse cx="165" cy="126" rx="14" ry="18" fill={`url(#${hairLightId})`} />

          {/* Ears & pearl studs */}
          <ellipse cx="75" cy="116" rx="7.5" ry="11" fill="#E3B59A" />
          <circle cx="75.5" cy="124.5" r="3" fill="#FFFDF8" stroke="#C5BDB0" strokeWidth="0.7" />
          <ellipse cx="165" cy="116" rx="7.5" ry="11" fill="#E3B59A" />
          <circle cx="164.5" cy="124.5" r="3" fill="#FFFDF8" stroke="#C5BDB0" strokeWidth="0.7" />

          {/* Face */}
          <path
            d="M78 106 C78 72 95 57 120 57 C145 57 162 72 162 106 C162 135 144 160 120 162 C96 160 78 135 78 106 Z"
            fill={`url(#${skinGradId})`}
          />
          <ellipse cx="94" cy="127" rx="13" ry="8" fill={`url(#${blushId})`} opacity={state === 'reassured' ? 0.85 : 0.55} />
          <ellipse cx="146" cy="127" rx="13" ry="8" fill={`url(#${blushId})`} opacity={state === 'reassured' ? 0.85 : 0.55} />

          {/* Subtle age-appropriate lines */}
          <g stroke="#C69478" fill="none" strokeLinecap="round">
            <path d="M84 108 L80 106" strokeWidth="1" opacity="0.28" />
            <path d="M156 108 L160 106" strokeWidth="1" opacity="0.28" />
            <path d="M96 133 Q92 141 96 149" strokeWidth="1" opacity="0.2" />
            <path d="M144 133 Q148 141 144 149" strokeWidth="1" opacity="0.2" />
          </g>

          {/* Nose */}
          <path
            d="M119 109 Q116 123 113 127 Q117 132 120 132 Q123 132 127 127"
            stroke="#C99377"
            strokeWidth="1.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Brows */}
          <motion.path
            d={leftBrowPath[state]}
            stroke="#879099"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
            initial={false}
            animate={{ d: leftBrowPath[state] }}
            transition={{ duration: 0.28 }}
          />
          <motion.path
            d={rightBrowPath[state]}
            stroke="#879099"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
            initial={false}
            animate={{ d: rightBrowPath[state] }}
            transition={{ duration: 0.28 }}
          />

          {/* Eyes */}
          <motion.g animate={{ scaleY: eyeScaleY }} transition={{ duration: 0.25 }} style={{ originY: '110px' }}>
            <ellipse cx="99" cy="110" rx="8.5" ry="6.2" fill="#FCFBF7" />
            <motion.g animate={{ x: eyeShiftX, y: eyeShiftY }} transition={{ duration: 0.25 }}>
              <circle cx="99" cy="110.2" r="4.6" fill="#5A4535" />
              <circle cx="99" cy="110.2" r="2.2" fill="#2A201A" />
              <circle cx="100.8" cy="108.4" r="1.4" fill="#FFFFFF" />
            </motion.g>
            <path d="M90 107.5 Q99 101 108 107.5" stroke="#42342C" strokeWidth="2" strokeLinecap="round" fill="none" />

            <ellipse cx="141" cy="110" rx="8.5" ry="6.2" fill="#FCFBF7" />
            <motion.g animate={{ x: eyeShiftX, y: eyeShiftY }} transition={{ duration: 0.25 }}>
              <circle cx="141" cy="110.2" r="4.6" fill="#5A4535" />
              <circle cx="141" cy="110.2" r="2.2" fill="#2A201A" />
              <circle cx="142.8" cy="108.4" r="1.4" fill="#FFFFFF" />
            </motion.g>
            <path d="M132 107.5 Q141 101 150 107.5" stroke="#42342C" strokeWidth="2" strokeLinecap="round" fill="none" />
          </motion.g>

          {/* Mouth */}
          <motion.path
            d={mouthPath[state]}
            stroke="#A86159"
            strokeWidth={state === 'speaking' ? 1.8 : 2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={state === 'speaking' ? '#9B5650' : 'none'}
            initial={false}
            animate={{ d: mouthPath[state] }}
            transition={{ duration: 0.28 }}
          />

          {/* Silver-grey hair front sweep */}
          <path
            d="M72 104 C68 68 88 42 122 41 C138 40 154 46 164 58 C149 56 136 58 126 65 C106 60 88 73 80 105 C78 109 74 108 72 104 Z"
            fill={`url(#${hairLightId})`}
          />
          <path
            d="M126 64 C143 56 162 62 169 86 C172 95 170 104 166 108 C163 108 161 105 160 101 C156 80 144 71 126 64 Z"
            fill="#DCE0E4"
          />
        </motion.g>
      </g>
    </svg>
  )
}

export function ResidentAvatar({
  name,
  age,
  size = 'md',
  state = 'idle',
  showLabel = true,
  showStateBadge = false,
  className,
  frameClassName,
}: ResidentAvatarProps) {
  const meta = AVATAR_STATE_META[state]
  const showOuterLabel = showLabel && size !== 'xs'

  return (
    <div className={cn('relative inline-flex flex-col items-center', className)}>
      <div className="relative inline-flex items-center justify-center">
        <div
          className={cn(
            'relative shrink-0 rounded-full overflow-hidden bg-ivory-100 transition-colors duration-300',
            sizeClasses[size],
            meta.ringClass,
            frameClassName
          )}
          role="img"
          aria-label={`Illustrated portrait of ${name}, ${age} years old, ${meta.description}`}
        >
          <MargaretPortraitSvg state={state} />
        </div>

        {showStateBadge && size !== 'xs' && size !== 'sm' && (
          <div
            className={cn(
              'absolute -bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap',
              meta.badgeBgClass,
              meta.badgeTextClass
            )}
            aria-live="polite"
          >
            <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} aria-hidden="true" />
            <span>{meta.label}</span>
          </div>
        )}
      </div>

      {showOuterLabel && (
        <div className={cn('text-center', showStateBadge ? 'mt-4' : 'mt-2.5')}>
          <p className="font-serif text-base font-medium text-charcoal-900">{name}</p>
          <p className="text-xs text-charcoal-500">{age} years old</p>
        </div>
      )}
    </div>
  )
}

export function ResidentAvatarLarge({
  name,
  age,
  state = 'idle',
  showLabel = true,
  showStateBadge = true,
  className,
}: Omit<ResidentAvatarProps, 'size'>) {
  return (
    <ResidentAvatar
      name={name}
      age={age}
      size="xl"
      state={state}
      showLabel={showLabel}
      showStateBadge={showStateBadge}
      className={className}
    />
  )
}
