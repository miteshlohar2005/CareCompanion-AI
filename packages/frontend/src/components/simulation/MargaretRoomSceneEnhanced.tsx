import { useId, useEffect } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/utils/cn'
import type { ResidentAvatarState } from '@/types'
import { AVATAR_STATE_META } from './residentAvatarStates'
import { useVoiceAnimations, type VoiceAnimationState } from './VoiceAnimationController'
import { useReducedMotion } from './VoiceAnimationController'

export interface MargaretRoomSceneEnhancedProps {
  state?: ResidentAvatarState
  className?: string
  showCaption?: boolean
  captionText?: string
  variant?: 'editorial' | 'studio'
  voiceInteractionState?: VoiceAnimationState
  audioElement?: HTMLAudioElement | null
  isSpeaking?: boolean
  speechPulse?: boolean
}

const AVATAR_TO_VOICE_STATE: Record<ResidentAvatarState, VoiceAnimationState> = {
  idle: 'idle',
  listening: 'listening',
  speaking: 'speaking',
  hesitant: 'hesitant',
  reassured: 'reassured',
  uncomfortable: 'uncomfortable',
}

/**
 * Enhanced Margaret Room Scene with lip-sync and voice-synchronized animations.
 * Preserves the original editorial illustration while adding subtle voice-driven animations.
 */
export function MargaretRoomSceneEnhanced({
  state = 'idle',
  className,
  showCaption = false,
  captionText,
  variant = 'studio',
  voiceInteractionState = 'idle',
  audioElement = null,
  isSpeaking = false,
  speechPulse = false,
}: MargaretRoomSceneEnhancedProps) {
  const prefersReduced = useReducedMotion()
  const uid = useId().replace(/:/g, '')
  const meta = AVATAR_STATE_META[state]

  // Determine the animation state - voice interaction state takes priority for speaking/listening
  const animationState: VoiceAnimationState = voiceInteractionState !== 'idle'
    ? voiceInteractionState
    : AVATAR_TO_VOICE_STATE[state] || 'idle'

  const { setLipSyncFromAudio, stopLipSync } = useVoiceAnimations(
    animationState,
    {
      breathingEnabled: !prefersReduced,
      blinkingEnabled: !prefersReduced,
      headMovementEnabled: !prefersReduced,
      lipSyncEnabled: !prefersReduced && isSpeaking,
    }
  )

  // Set up lip-sync with audio element when speaking
  useEffect(() => {
    if (isSpeaking && audioElement && !prefersReduced) {
      setLipSyncFromAudio(audioElement)
    } else {
      stopLipSync()
    }

    return () => stopLipSync()
  }, [isSpeaking, audioElement, prefersReduced, setLipSyncFromAudio, stopLipSync])

  // Subtle dignified facial adjustments per prepared state
  const eyeShiftX = state === 'hesitant' ? -1.4 : state === 'uncomfortable' ? 1.5 : 0
  const eyeShiftY =
    state === 'hesitant' ? 0.9 : state === 'uncomfortable' ? 1.2 : state === 'listening' ? -0.4 : 0
  const eyeScaleY =
    state === 'reassured' ? 0.85 : state === 'uncomfortable' ? 0.84 : state === 'listening' ? 1.06 : 1

  const leftBrowPath: Record<ResidentAvatarState, string> = {
    idle: 'M324 146 Q331 142.5 338 145.5',
    listening: 'M323.5 144 Q331 140 338 143.5',
    speaking: 'M324 144.8 Q331 141 338 144',
    hesitant: 'M324 147.2 Q331 145.5 338 142.5',
    reassured: 'M323.5 144.5 Q331 141 338 144',
    uncomfortable: 'M324 148 Q331 146 338 143',
  }

  const rightBrowPath: Record<ResidentAvatarState, string> = {
    idle: 'M348 145.5 Q355 142.5 362 146',
    listening: 'M348 143.5 Q355 140 362.5 144',
    speaking: 'M348 144 Q355 141 362 144.8',
    hesitant: 'M348 142.5 Q355 145.5 362 147.2',
    reassured: 'M348 144 Q355 141 362.5 144.5',
    uncomfortable: 'M348 143 Q355 146 362 148',
  }

  const mouthPath: Record<ResidentAvatarState, string> = {
    idle: 'M334 176.5 Q343 182 352 176.5',
    listening: 'M335 176.8 Q343 180.5 351 176.8',
    speaking: 'M336 176 Q343 174.5 350 176 Q343 183 336 176 Z',
    hesitant: 'M336 178 Q342.5 176.8 350 178.4',
    reassured: 'M332.5 175.5 Q343 184 353.5 175.5',
    uncomfortable: 'M336 180 Q343 176.2 350 180',
  }

  const shoulderShiftX = state === 'uncomfortable' ? -1.5 : state === 'hesitant' ? -1 : 0

  const wallGrad = `${uid}-wall`
  const sunbeamGrad = `${uid}-sun`
  const floorGrad = `${uid}-floor`
  const skyGrad = `${uid}-sky`
  const chairGrad = `${uid}-chair`
  const chairDarkGrad = `${uid}-chair-dark`
  const cardiganGrad = `${uid}-cardigan`
  const skinGrad = `${uid}-skin`
  const hairLightGrad = `${uid}-hair-l`
  const hairDarkGrad = `${uid}-hair-d`
  const curtainGrad = `${uid}-curtain`
  const woodGrad = `${uid}-wood`
  const blushGrad = `${uid}-blush`
  const potGrad = `${uid}-pot`

  return (
    <figure className={cn('w-full', className)}>
      <div
        className={cn(
          'relative w-full overflow-hidden border border-ivory-300 bg-ivory-100',
          variant === 'editorial' ? 'rounded-md shadow-card' : 'rounded-lg shadow-soft'
        )}
      >
        <svg
          viewBox="0 0 640 420"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto block"
          role="img"
          aria-label={`Illustrated scene of Margaret, 82 years old, sitting comfortably in a sunlit residential care room, ${meta.description}`}
        >
          <defs>
            <linearGradient id={wallGrad} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F4EFE4" />
              <stop offset="58%" stopColor="#EAE6D9" />
              <stop offset="100%" stopColor="#DFDDD0" />
            </linearGradient>
            <linearGradient id={skyGrad} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#DCE6DF" />
              <stop offset="55%" stopColor="#F4F0E4" />
              <stop offset="100%" stopColor="#FFFDF4" />
            </linearGradient>
            <linearGradient id={sunbeamGrad} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF9E6" stopOpacity="0.46" />
              <stop offset="65%" stopColor="#FFF6DC" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#FFF6DC" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={floorGrad} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#CEBEAA" />
              <stop offset="100%" stopColor="#B8A48E" />
            </linearGradient>
            <linearGradient id={curtainGrad} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E6DFD0" />
              <stop offset="50%" stopColor="#EFEADF" />
              <stop offset="100%" stopColor="#D6CFC0" />
            </linearGradient>
            <linearGradient id={chairGrad} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#8CA08A" />
              <stop offset="55%" stopColor="#738771" />
              <stop offset="100%" stopColor="#5D705C" />
            </linearGradient>
            <linearGradient id={chairDarkGrad} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#61745F" />
              <stop offset="100%" stopColor="#4A5A49" />
            </linearGradient>
            <linearGradient id={cardiganGrad} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#62806A" />
              <stop offset="50%" stopColor="#4E6C57" />
              <stop offset="100%" stopColor="#3E5846" />
            </linearGradient>
            <linearGradient id={skinGrad} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#F5DAC6" />
              <stop offset="60%" stopColor="#EBC5AC" />
              <stop offset="100%" stopColor="#DCB095" />
            </linearGradient>
            <linearGradient id={hairLightGrad} x1="20%" y1="0%" x2="80%" y2="100%">
              <stop offset="0%" stopColor="#F4F5F6" />
              <stop offset="50%" stopColor="#DCE0E4" />
              <stop offset="100%" stopColor="#B8C0C7" />
            </linearGradient>
            <linearGradient id={hairDarkGrad} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#AEB6BE" />
              <stop offset="100%" stopColor="#848E98" />
            </linearGradient>
            <linearGradient id={woodGrad} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#9E795B" />
              <stop offset="100%" stopColor="#7C5C43" />
            </linearGradient>
            <linearGradient id={potGrad} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#C9876E" />
              <stop offset="55%" stopColor="#B97860" />
              <stop offset="100%" stopColor="#965C47" />
            </linearGradient>
            <radialGradient id={blushGrad} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#D99180" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#D99180" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Back Wall */}
          <rect width="640" height="318" fill={`url(#${wallGrad})`} />

          {/* Subtle Wainscoting & Moulding */}
          <rect y="236" width="640" height="82" fill="#E3DDD0" opacity="0.72" />
          <line x1="0" y1="236" x2="640" y2="236" stroke="#CFC7B8" strokeWidth="2" />
          <g stroke="#D4CCC0" strokeWidth="1" opacity="0.75">
            <rect x="24" y="250" width="90" height="52" rx="1" />
            <rect x="210" y="250" width="96" height="52" rx="1" />
            <rect x="330" y="250" width="96" height="52" rx="1" />
            <rect x="452" y="250" width="96" height="52" rx="1" />
            <rect x="564" y="250" width="60" height="52" rx="1" />
          </g>

          {/* Baseboard */}
          <rect y="308" width="640" height="10" fill="#CFC6B6" />

          {/* Warm Oak Floor */}
          <rect y="318" width="640" height="102" fill={`url(#${floorGrad})`} />
          <g stroke="#AE9B85" strokeWidth="1" opacity="0.5">
            <line x1="0" y1="342" x2="640" y2="342" />
            <line x1="0" y1="370" x2="640" y2="370" />
            <line x1="0" y1="398" x2="640" y2="398" />
            <line x1="120" y1="318" x2="80" y2="420" />
            <line x1="290" y1="318" x2="275" y2="420" />
            <line x1="470" y1="318" x2="495" y2="420" />
          </g>

          {/* Woven Wool Rug */}
          <ellipse cx="352" cy="368" rx="220" ry="38" fill="#EFEAE0" opacity="0.88" />
          <ellipse cx="352" cy="368" rx="200" ry="30" fill="none" stroke="#CBBFA9" strokeWidth="1.5" strokeDasharray="6 4" opacity="0.7" />
          <ellipse cx="352" cy="368" rx="176" ry="22" fill="none" stroke="#B97860" strokeWidth="1" opacity="0.28" />

          {/* Tall Morning Window (Left) */}
          <g>
            {/* Outer window casing */}
            <rect x="48" y="34" width="136" height="224" fill="#FCFBF7" stroke="#CBC2B2" strokeWidth="2" />
            {/* Daylight pane */}
            <rect x="58" y="44" width="116" height="204" fill={`url(#${skyGrad})`} />
            {/* Soft distant garden foliage outside window */}
            <g opacity="0.45" fill="#9BB098">
              <ellipse cx="86" cy="212" rx="34" ry="42" />
              <ellipse cx="144" cy="222" rx="38" ry="34" />
              <ellipse cx="114" cy="196" rx="28" ry="26" fill="#B2C4AF" />
            </g>
            <path d="M58 188 Q106 176 174 192 L174 248 L58 248 Z" fill="#C9D4C4" opacity="0.5" />
            {/* Window mullions */}
            <line x1="116" y1="44" x2="116" y2="248" stroke="#FCFBF7" strokeWidth="5" />
            <line x1="58" y1="114" x2="174" y2="114" stroke="#FCFBF7" strokeWidth="5" />
            <line x1="58" y1="184" x2="174" y2="184" stroke="#FCFBF7" strokeWidth="5" />
            {/* Sill */}
            <rect x="40" y="256" width="152" height="10" rx="1" fill="#F2EDE3" stroke="#C9C0B0" strokeWidth="1.5" />

            {/* Curtain rod */}
            <line x1="22" y1="24" x2="210" y2="24" stroke="#7A6855" strokeWidth="4" strokeLinecap="round" />
            <circle cx="22" cy="24" r="5" fill="#7A6855" />
            <circle cx="210" cy="24" r="5" fill="#7A6855" />

            {/* Left draped linen curtain */}
            <path
              d="M32 28 L76 28 C72 98 62 150 56 208 C54 244 62 286 64 316 L24 316 C28 246 30 144 32 28 Z"
              fill={`url(#${curtainGrad})`}
            />
            <g stroke="#C6BEB0" strokeWidth="1.4" opacity="0.65">
              <path d="M44 28 C42 120 38 220 38 314" />
              <path d="M58 28 C54 118 46 218 50 314" />
            </g>

            {/* Right draped linen curtain */}
            <path
              d="M156 28 L200 28 C202 142 204 244 208 316 L168 316 C172 280 180 242 178 206 C174 148 162 96 156 28 Z"
              fill={`url(#${curtainGrad})`}
            />
            <g stroke="#C6BEB0" strokeWidth="1.4" opacity="0.65">
              <path d="M174 28 C178 122 184 220 184 314" />
              <path d="M188 28 C190 120 194 218 196 314" />
            </g>
            {/* Tie-back cord */}
            <path d="M176 206 Q190 212 204 204" stroke="#B97860" strokeWidth="2.2" fill="none" opacity="0.7" />
            <path d="M28 204 Q44 212 58 206" stroke="#B97860" strokeWidth="2.2" fill="none" opacity="0.7" />
          </g>

          {/* Morning Sunbeam Across Room */}
          <polygon points="58,44 174,44 500,368 230,420 58,256" fill={`url(#${sunbeamGrad})`} pointerEvents="none" />

          {/* Framed Botanical Print on Wall */}
          <g>
            <rect x="448" y="64" width="102" height="126" rx="2" fill="#8C735B" />
            <rect x="454" y="70" width="90" height="114" fill="#FCFBF7" />
            {/* Matte inner window */}
            <rect x="466" y="84" width="66" height="86" fill="#F3EFE6" stroke="#DFD9CC" strokeWidth="1" />
            {/* Minimal eucalyptus botanical line art */}
            <path d="M499 162 C497 136 499 112 503 94" stroke="#5D705C" strokeWidth="1.6" strokeLinecap="round" />
            <ellipse cx="490" cy="144" rx="7" ry="4" transform="rotate(-24 490 144)" fill="#A8B9A5" opacity="0.85" />
            <ellipse cx="508" cy="136" rx="7" ry="4" transform="rotate(24 508 136)" fill="#A8B9A5" opacity="0.85" />
            <ellipse cx="491" cy="122" rx="6.5" ry="3.6" transform="rotate(-28 491 122)" fill="#8EA28B" opacity="0.85" />
            <ellipse cx="510" cy="115" rx="6" ry="3.4" transform="rotate(26 510 115)" fill="#8EA28B" opacity="0.85" />
            <ellipse cx="496" cy="103" rx="5.5" ry="3" transform="rotate(-18 496 103)" fill="#A8B9A5" opacity="0.8" />
          </g>

          {/* Subtle Bookshelf / Picture Ledge on Far Right */}
          <g>
            <rect x="572" y="138" width="68" height="7" fill={`url(#${woodGrad})`} />
            <rect x="580" y="106" width="12" height="32" rx="1" fill="#173D34" opacity="0.82" />
            <rect x="593" y="112" width="11" height="26" rx="1" fill="#B97860" opacity="0.78" />
            <rect x="605" y="109" width="13" height="29" rx="1" fill="#A8B9A5" opacity="0.85" />
          </g>

          {/* Floor Plant in Terracotta Pot (Left beside window) */}
          <g>
            <ellipse cx="118" cy="348" rx="34" ry="7" fill="#6E6254" opacity="0.2" />
            {/* Stems & olive-style leaves */}
            <path d="M118 286 C114 252 104 226 94 198" stroke="#536851" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path d="M118 286 C120 246 130 218 144 192" stroke="#536851" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M118 286 C116 258 118 232 120 206" stroke="#536851" strokeWidth="2" strokeLinecap="round" fill="none" />
            <g fill="#6B8568">
              <ellipse cx="94" cy="196" rx="14" ry="6.5" transform="rotate(-35 94 196)" />
              <ellipse cx="104" cy="218" rx="15" ry="6.5" transform="rotate(-50 104 218)" fill="#7F997C" />
              <ellipse cx="86" cy="232" rx="14" ry="6" transform="rotate(-20 86 232)" />
              <ellipse cx="122" cy="204" rx="13" ry="6" transform="rotate(14 122 204)" fill="#8DA68A" />
              <ellipse cx="144" cy="194" rx="14" ry="6.5" transform="rotate(34 144 194)" />
              <ellipse cx="136" cy="222" rx="15" ry="6.5" transform="rotate(44 136 222)" fill="#7F997C" />
              <ellipse cx="150" cy="240" rx="13" ry="6" transform="rotate(18 150 240)" />
              <ellipse cx="110" cy="248" rx="14" ry="6.2" transform="rotate(-14 110 248)" fill="#587056" />
              <ellipse cx="128" cy="252" rx="13" ry="6" transform="rotate(24 128 252)" fill="#587056" />
            </g>
            {/* Terracotta pot */}
            <path d="M90 294 L146 294 L138 346 L98 346 Z" fill={`url(#${potGrad})`} />
            <rect x="86" y="286" width="64" height="10" rx="2" fill="#C48269" />
            <line x1="90" y1="296" x2="146" y2="296" stroke="#8C5340" strokeWidth="1.5" opacity="0.5" />
          </g>

          {/* Chair Soft Ground Shadow */}
          <ellipse cx="348" cy="364" rx="108" ry="15" fill="#4E463C" opacity="0.16" />

          {/* Wooden Side Table with Personal Belongings (Right) */}
          <g>
            <ellipse cx="520" cy="360" rx="44" ry="9" fill="#4E463C" opacity="0.16" />
            {/* Legs */}
            <path d="M488 278 L480 356" stroke="#6E523C" strokeWidth="6" strokeLinecap="round" />
            <path d="M552 278 L560 356" stroke="#6E523C" strokeWidth="6" strokeLinecap="round" />
            <path d="M500 280 L496 344" stroke="#5A4230" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M540 280 L544 344" stroke="#5A4230" strokeWidth="4.5" strokeLinecap="round" />
            {/* Lower shelf */}
            <rect x="488" y="324" width="64" height="6" rx="1.5" fill="#7D5D44" />
            {/* Tabletop */}
            <rect x="470" y="268" width="100" height="12" rx="3" fill={`url(#${woodGrad})`} />
            <line x1="472" y1="270" x2="568" y2="270" stroke="#B69374" strokeWidth="1.5" opacity="0.6" />

            {/* Hardcover Book with ribbon bookmark */}
            <g>
              <rect x="518" y="256" width="44" height="12" rx="2" fill="#173D34" />
              <rect x="520" y="258" width="40" height="8" rx="1" fill="#F4EFE4" />
              <line x1="518" y1="256" x2="562" y2="256" stroke="#255449" strokeWidth="2.5" />
              <path d="M548 266 L548 276 L551 273 L554 276 L554 266 Z" fill="#B97860" />
            </g>

            {/* Warm Ceramic Teacup & Saucer */}
            <g>
              <ellipse cx="496" cy="267" rx="16" ry="3.5" fill="#EFE9DD" stroke="#CFC6B5" strokeWidth="1" />
              <path d="M484 252 C484 261 488 266 496 266 C504 266 508 261 508 252 Z" fill="#FCFBF7" stroke="#C8C0B0" strokeWidth="1.2" />
              <path d="M507 254 C513 254 513 261 506 261" stroke="#C8C0B0" strokeWidth="1.8" fill="none" />
              {/* Gentle warmth wisps */}
              <path d="M492 247 Q490 242 493 238" stroke="#CFC6B5" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.7" />
              <path d="M500 246 Q502 241 499 237" stroke="#CFC6B5" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.55" />
            </g>

            {/* Folded Reading Glasses */}
            <g stroke="#5C4E42" strokeWidth="1.5" fill="none" opacity="0.88">
              <ellipse cx="534" cy="252" rx="6" ry="3.2" />
              <ellipse cx="549" cy="252" rx="6" ry="3.2" />
              <path d="M540 251.5 Q541.5 250 543 251.5" />
              <path d="M528 252 L523 249" strokeLinecap="round" />
            </g>
          </g>

          {/* Upholstered Wingback Armchair */}
          <g>
            {/* Chair walnut legs */}
            <path d="M278 328 L272 364" stroke="#684D38" strokeWidth="9" strokeLinecap="round" />
            <path d="M418 328 L424 364" stroke="#684D38" strokeWidth="9" strokeLinecap="round" />
            {/* Backrest wing shape */}
            <path
              d="M256 156 C254 114 282 96 344 96 C406 96 434 114 432 156 L428 278 L260 278 Z"
              fill={`url(#${chairGrad})`}
            />
            {/* Soft headrest wing ears */}
            <path d="M256 152 C244 134 248 112 272 108 L276 196 L256 196 Z" fill={`url(#${chairDarkGrad})`} />
            <path d="M432 152 C444 134 440 112 416 108 L412 196 L432 196 Z" fill={`url(#${chairDarkGrad})`} />
            {/* Subtle button-tuft accents on backrest */}
            <g fill="#4E604D" opacity="0.45">
              <circle cx="304" cy="142" r="2.6" />
              <circle cx="384" cy="142" r="2.6" />
            </g>
            {/* Seat cushion base */}
            <rect x="266" y="256" width="156" height="44" rx="14" fill="#6D816B" />
            <rect x="260" y="294" width="168" height="36" rx="6" fill={`url(#${chairDarkGrad})`} />
          </g>

          {/* MARGARET — Dignified, Seated, Breathing & Blinking */}
          <motion.g
            animate={{ x: shoulderShiftX }}
            transition={{ type: 'spring', stiffness: 95, damping: 18 }}
          >
            {/* Gentle chest & shoulders breathing group */}
            <g className={cn(prefersReduced ? '' : 'animate-breathe')} style={{ transformOrigin: '344px 290px' }}>
              {/* Skirt & Lower Body covered by warm quilted lap throw */}
              <path
                d="M278 272 C282 252 308 242 344 242 C380 242 406 252 410 272 L408 320 C384 328 304 328 280 320 Z"
                fill="#5A534C"
              />
              {/* Cozy Cream & Terracotta-stripe Lap Throw */}
              <path
                d="M286 258 C312 248 376 248 402 258 C406 276 404 304 398 326 C366 334 322 334 290 326 C284 304 282 276 286 258 Z"
                fill="#F2ECE0"
                stroke="#D6CEBD"
                strokeWidth="1.2"
              />
              <g opacity="0.55">
                <path d="M287 288 C322 294 366 294 401 288" stroke="#B97860" strokeWidth="4" fill="none" />
                <path d="M289 306 C322 312 366 312 399 306" stroke="#A8B9A5" strokeWidth="3.5" fill="none" />
              </g>

              {/* Soft sage-green knit cardigan torso */}
              <path
                d="M286 204 C294 192 314 186 344 186 C374 186 394 192 402 204 L412 258 C396 266 372 268 344 268 C316 268 292 266 276 258 Z"
                fill={`url(#${cardiganGrad})`}
              />
              {/* Soft ivory inner blouse */}
              <path d="M324 187 L344 246 L364 187 Z" fill="#FCFBF7" />
              {/* Subtle blouse collar */}
              <path d="M328 189 Q336 198 344 201 Q352 198 360 189" stroke="#DDD6C7" strokeWidth="1.2" fill="none" />
              {/* Delicate pearl strand */}
              <g fill="#FFFDF8" stroke="#CFC7B6" strokeWidth="0.5">
                <circle cx="332" cy="193" r="1.9" />
                <circle cx="336" cy="195.8" r="2" />
                <circle cx="340" cy="197.2" r="2" />
                <circle cx="344" cy="197.6" r="2.1" />
                <circle cx="348" cy="197.2" r="2" />
                <circle cx="352" cy="195.8" r="2" />
                <circle cx="356" cy="193" r="1.9" />
              </g>
              {/* Cardigan lapels & soft buttons */}
              <path d="M323 187 C327 206 333 226 338 258 L328 258 C320 226 315 206 314 191 Z" fill="#3C5544" />
              <path d="M365 187 C361 206 355 226 350 258 L360 258 C368 226 373 206 374 191 Z" fill="#3C5544" />
              <g fill="#E8E1CF" stroke="#ADA38E" strokeWidth="0.6">
                <circle cx="335" cy="222" r="2.1" />
                <circle cx="338" cy="237" r="2.1" />
              </g>

              {/* Soft sleeves resting gently toward lap */}
              <path d="M286 204 C272 222 272 246 286 258 L322 262 L318 244 L298 240 C294 228 298 214 306 204 Z" fill="#4B6954" />
              <path d="M402 204 C416 222 416 246 402 258 L366 262 L370 244 L390 240 C394 228 390 214 382 204 Z" fill="#4B6954" />

              {/* Hands clasped calmly on her lap throw */}
              <g>
                <ellipse cx="335" cy="256" rx="13" ry="7.5" fill="#EAC3A9" stroke="#CF9E82" strokeWidth="0.8" />
                <ellipse cx="352" cy="255" rx="13" ry="7.5" fill="#EFCBB2" stroke="#CF9E82" strokeWidth="0.8" />
                {/* Subtle wedding band */}
                <line x1="347" y1="252.5" x2="351" y2="255" stroke="#D1B073" strokeWidth="1.6" strokeLinecap="round" />
              </g>

              {/* Armchair Armrests (foreground wrapping comfortably around Margaret) */}
              <rect x="248" y="220" width="38" height="82" rx="16" fill={`url(#${chairGrad})`} />
              <rect x="402" y="220" width="38" height="82" rx="16" fill={`url(#${chairGrad})`} />
              <ellipse cx="267" cy="226" rx="19" ry="9" fill="#9CB09A" opacity="0.5" />
              <ellipse cx="421" cy="226" rx="19" ry="9" fill="#9CB09A" opacity="0.5" />

              {/* Neck */}
              <path d="M332 178 L330 192 Q344 198 358 192 L356 178 Z" fill="#DCAC90" />
              <ellipse cx="344" cy="184" rx="13" ry="5" fill="#C79276" opacity="0.35" />

              {/* Head Group — subtle posture response to state */}
              <motion.g
                animate={{
                  rotate: meta.headTiltDeg,
                  y: meta.headOffsetY,
                }}
                transition={{ type: 'spring', stiffness: 105, damping: 16 }}
                style={{ originX: '344px', originY: '188px' }}
              >
                {/* Back silver-grey hair volume */}
                <path
                  d="M306 156 C302 132 314 112 343 111 C372 112 384 132 380 156 C379 172 371 182 358 184 L328 184 C315 182 307 172 306 156 Z"
                  fill={`url(#${hairDarkGrad})`}
                />
                <ellipse cx="312" cy="166" rx="10" ry="12" fill={`url(#${hairLightGrad})`} opacity="0.82" />
                <ellipse cx="374" cy="166" rx="10" ry="12" fill={`url(#${hairLightGrad})`} opacity="0.82" />

                {/* Ears & tiny pearl stud earrings */}
                <ellipse cx="313" cy="158" rx="5" ry="7.5" fill="#E3B59A" />
                <circle cx="313.5" cy="164" r="2" fill="#FFFDF8" stroke="#C5BDB0" strokeWidth="0.5" />
                <ellipse cx="373" cy="158" rx="5" ry="7.5" fill="#E3B59A" />
                <circle cx="372.5" cy="164" r="2" fill="#FFFDF8" stroke="#C5BDB0" strokeWidth="0.5" />

                {/* Warm dignified face */}
                <path
                  d="M315 151 C315 129 327 119 343 119 C359 119 371 129 371 151 C371 171 359 187 343 188 C327 187 315 171 315 151 Z"
                  fill={`url(#${skinGrad})`}
                />

                {/* Soft cheekbone blush */}
                <ellipse cx="326" cy="166" rx="9" ry="5.5" fill={`url(#${blushGrad})`} opacity={state === 'reassured' ? 0.85 : 0.6} />
                <ellipse cx="360" cy="166" rx="9" ry="5.5" fill={`url(#${blushGrad})`} opacity={state === 'reassured' ? 0.85 : 0.6} />

                {/* Subtle age-appropriate lines (respectful, understated) */}
                <g stroke="#C69478" fill="none" strokeLinecap="round">
                  <path
                    d="M333 134 Q343 132 353 134"
                    strokeWidth="0.8"
                    opacity={state === 'hesitant' || state === 'uncomfortable' ? 0.36 : 0.14}
                  />
                  <path d="M321 154 L318 152.8" strokeWidth="0.7" opacity="0.28" />
                  <path d="M365 154 L368 152.8" strokeWidth="0.7" opacity="0.28" />
                  <path d="M328 170 Q325 175 328 180" strokeWidth="0.8" opacity={state === 'reassured' ? 0.34 : 0.2} />
                  <path d="M358 170 Q361 175 358 180" strokeWidth="0.8" opacity={state === 'reassured' ? 0.34 : 0.2} />
                </g>

                {/* Nose */}
                <path
                  d="M342.5 154 Q340.5 163 338.8 166 Q341.2 169 343 169 Q344.8 169 347.2 166"
                  stroke="#C99377"
                  strokeWidth="1.2"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Eyebrows - animated */}
                <motion.path
                  d={leftBrowPath[state]}
                  stroke="#879099"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  fill="none"
                  initial={false}
                  animate={{ d: leftBrowPath[state] }}
                  transition={{ duration: 0.32 }}
                />
                <motion.path
                  d={rightBrowPath[state]}
                  stroke="#879099"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  fill="none"
                  initial={false}
                  animate={{ d: rightBrowPath[state] }}
                  transition={{ duration: 0.32 }}
                />

                {/* Eyes with calm, occasional natural blink */}
                <motion.g
                  animate={{ scaleY: eyeScaleY }}
                  transition={{ duration: 0.28 }}
                  style={{ originY: '154px' }}
                >
                  <g className={prefersReduced ? '' : 'animate-blink-soft'} style={{ transformOrigin: '343px 154px' }}>
                    {/* Left eye */}
                    <ellipse cx="331" cy="154.5" rx="5.6" ry="4" fill="#FCFBF7" />
                    <motion.g animate={{ x: eyeShiftX, y: eyeShiftY }} transition={{ duration: 0.28 }}>
                      <circle cx="331" cy="154.7" r="2.9" fill="#5A4535" />
                      <circle cx="331" cy="154.7" r="1.4" fill="#2A201A" />
                      <circle cx="332" cy="153.6" r="0.8" fill="#FFFFFF" />
                    </motion.g>
                    <path d="M325 153 Q331 148.8 337 153" stroke="#42342C" strokeWidth="1.5" strokeLinecap="round" fill="none" />

                    {/* Right eye */}
                    <ellipse cx="355" cy="154.5" rx="5.6" ry="4" fill="#FCFBF7" />
                    <motion.g animate={{ x: eyeShiftX, y: eyeShiftY }} transition={{ duration: 0.28 }}>
                      <circle cx="355" cy="154.7" r="2.9" fill="#5A4535" />
                      <circle cx="355" cy="154.7" r="1.4" fill="#2A201A" />
                      <circle cx="356" cy="153.6" r="0.8" fill="#FFFFFF" />
                    </motion.g>
                    <path d="M349 153 Q355 148.8 361 153" stroke="#42342C" strokeWidth="1.5" strokeLinecap="round" fill="none" />

                    {/* Warm smiling lower-lid hint when reassured */}
                    {state === 'reassured' && (
                      <g stroke="#C69478" strokeWidth="0.9" fill="none" strokeLinecap="round" opacity="0.65">
                        <path d="M326 158 Q331 160 336 158" />
                        <path d="M350 158 Q355 160 360 158" />
                      </g>
                    )}
                  </g>
                </motion.g>

                {/* Mouth — subtle speech-boundary synchronized movement (no fake amplitude claim for browser TTS) */}
                <motion.path
                  d={mouthPath[state]}
                  stroke="#A86159"
                  strokeWidth={state === 'speaking' ? 1.4 : 1.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill={state === 'speaking' ? '#9B5650' : 'none'}
                  initial={false}
                  animate={
                    isSpeaking && !prefersReduced
                      ? {
                          d: mouthPath.speaking,
                          scaleY: speechPulse ? 1.18 : [0.75, 1.05, 0.8],
                        }
                      : {
                          d: mouthPath[state],
                          scaleY: 1,
                        }
                  }
                  transition={
                    isSpeaking && !prefersReduced
                      ? speechPulse
                        ? { duration: 0.12, ease: 'easeOut' }
                        : { duration: 0.72, repeat: Infinity, ease: 'easeInOut' }
                      : { duration: 0.28 }
                  }
                  style={{ originX: '343px', originY: '177px' }}
                />

                {/* Softly swept silver-grey front hair */}
                <path
                  d="M311 149 C308 125 322 109 344 108 C355 107.5 365 111 373 120 C363 118 354 120 347 125 C333 121 321 130 316 150 C314 152 312 152 311 149 Z"
                  fill={`url(#${hairLightGrad})`}
                />
                <path
                  d="M347 124 C359 119 371 123 376 138 C378 144 376 150 374 152 C372 152 371 150 370 147 C368 134 360 128 347 124 Z"
                  fill="#DCE0E4"
                />
                <g stroke="#FFFFFF" strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.6">
                  <path d="M324 120 C333 114 345 113 356 116" />
                </g>
                <g stroke="#96A0AA" strokeWidth="0.9" fill="none" strokeLinecap="round" opacity="0.55">
                  <path d="M328 116 C337 113 347 114 357 118" />
                  <path d="M319 126 C328 120 339 119 351 121" />
                </g>
              </motion.g>
            </g>
          </motion.g>

          {/* Subtle Foreground Shadows & Grounding */}
          <ellipse cx="344" cy="366" rx="160" ry="6" fill="#3D362E" opacity="0.06" />
        </svg>
      </div>

      {showCaption && (
        <figcaption
          className={cn(
            'mt-3 flex items-center justify-between gap-3 text-xs sm:text-sm leading-relaxed',
            variant === 'editorial'
              ? 'text-charcoal-500 font-normal'
              : 'rounded-lg bg-ivory-paper border border-ivory-300 px-4 py-2.5 text-charcoal-700'
          )}
          aria-live="polite"
        >
          <span className="flex items-center gap-2 min-w-0">
            {variant === 'studio' && (
              <span className={cn('h-2 w-2 rounded-full shrink-0', meta.dotClass)} aria-hidden="true" />
            )}
            <span className={variant === 'editorial' ? 'italic font-serif' : ''}>
              {captionText ?? meta.captionHint}
            </span>
          </span>
          {variant === 'studio' && (
            <span className="text-[11px] uppercase tracking-[0.14em] text-charcoal-500 shrink-0 font-medium">
              {meta.label}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  )
}