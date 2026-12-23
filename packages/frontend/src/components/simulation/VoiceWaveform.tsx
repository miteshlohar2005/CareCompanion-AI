import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'
import type { VoiceWaveformState } from '@/types'

interface VoiceWaveformProps {
  state: VoiceWaveformState
  className?: string
  size?: 'sm' | 'md' | 'lg'
  barCount?: number
}

const sizeConfig = {
  sm: { width: 38, height: 18, barWidth: 2.5, gap: 3 },
  md: { width: 58, height: 28, barWidth: 3, gap: 4 },
  lg: { width: 84, height: 40, barWidth: 4, gap: 5 },
}

const stateBgColors: Record<VoiceWaveformState, string> = {
  idle: 'bg-ivory-400',
  listening: 'bg-forest-800',
  thinking: 'bg-sage-600',
  speaking: 'bg-terracotta-500',
}

const stateAnimations = {
  idle: {
    animate: { scaleY: [0.24, 0.34, 0.24] },
    transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' },
  },
  listening: {
    animate: { scaleY: [0.28, 0.92, 0.32] },
    transition: { duration: 0.95, repeat: Infinity, ease: 'easeInOut' },
  },
  thinking: {
    animate: { scaleY: [0.35, 0.65, 0.35] },
    transition: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' },
  },
  speaking: {
    animate: { scaleY: [0.22, 0.96, 0.28] },
    transition: { duration: 0.6, repeat: Infinity, ease: 'easeInOut' },
  },
}

export function VoiceWaveform({ state, className, size = 'md', barCount = 5 }: VoiceWaveformProps) {
  const config = sizeConfig[size]
  const bgClass = stateBgColors[state]
  const animation = stateAnimations[state]

  const bars = Array.from({ length: barCount }, (_, i) => (
    <motion.div
      key={i}
      className={cn('rounded-full origin-center', bgClass)}
      style={{ width: config.barWidth, height: '100%' }}
      initial={{ scaleY: 0.28 }}
      animate={animation.animate}
      transition={{ ...animation.transition, delay: i * 0.08 }}
    />
  ))

  return (
    <div
      className={cn('inline-flex items-center justify-center', className)}
      style={{ width: config.width, height: config.height, gap: config.gap }}
      role="img"
      aria-label={`Voice activity: ${state}`}
      aria-live="polite"
    >
      {bars}
    </div>
  )
}

export function VoiceWaveformRing({
  state,
  className,
  size = 'lg',
}: {
  state: VoiceWaveformState
  className?: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const ringSize = { sm: 48, md: 64, lg: 84 }[size]
  const strokeWidth = { sm: 2.5, md: 3, lg: 3.5 }[size]
  const colors: Record<VoiceWaveformState, string> = {
    idle: '#C9C0B0',
    listening: '#173D34',
    thinking: '#657C63',
    speaking: '#B97860',
  }

  const isActive = state !== 'idle'
  const circumference = 2 * Math.PI * 42

  return (
    <div
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: ringSize, height: ringSize }}
      role="img"
      aria-label={`Voice activity: ${state}`}
    >
      <svg
        style={{ width: ringSize, height: ringSize }}
        viewBox="0 0 100 100"
        className="transform -rotate-90"
        aria-hidden="true"
      >
        <circle cx="50" cy="50" r="42" fill="none" stroke="#EAE3D6" strokeWidth={strokeWidth} />
        <motion.circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke={colors[state]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={false}
          animate={{
            strokeDashoffset: isActive ? circumference * 0.25 : circumference * 0.72,
            rotate: isActive ? [0, 360] : 0,
            opacity: isActive ? [0.75, 1, 0.75] : 0.65,
          }}
          transition={
            isActive
              ? {
                  rotate: { duration: state === 'speaking' ? 2.8 : 4.2, repeat: Infinity, ease: 'linear' },
                  opacity: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
                  strokeDashoffset: { duration: 0.4 },
                }
              : { duration: 0.4 }
          }
          style={{ originX: '50px', originY: '50px' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <VoiceWaveform state={state} size="sm" barCount={3} />
      </div>
    </div>
  )
}
