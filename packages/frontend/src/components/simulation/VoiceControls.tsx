import { cn } from '@/utils/cn'
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  RotateCcw,
  Square,
  Loader2,
  X,
  Send,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { VoiceConversationState } from '@/hooks/useVoiceConversation'

const STATE_LABELS: Record<VoiceConversationState, string> = {
  idle: 'Ready to speak',
  requesting_permission: 'Requesting microphone…',
  listening: 'Listening',
  transcribing: 'Processing',
  thinking: 'Processing',
  speaking: 'Margaret is speaking',
  muted: 'Microphone muted',
  error: 'Voice error',
  session_ended: 'Session ended',
}

const STATE_TONES: Record<VoiceConversationState, string> = {
  idle: 'text-charcoal-700',
  requesting_permission: 'text-forest-700',
  listening: 'text-forest-800',
  transcribing: 'text-forest-700',
  thinking: 'text-sage-800',
  speaking: 'text-terracotta-700',
  muted: 'text-charcoal-600',
  error: 'text-terracotta-700',
  session_ended: 'text-charcoal-500',
}

const STATE_DOTS: Record<VoiceConversationState, string> = {
  idle: 'bg-sage-500',
  requesting_permission: 'bg-forest-600 animate-pulse',
  listening: 'bg-forest-700 animate-pulse',
  transcribing: 'bg-forest-600 animate-pulse',
  thinking: 'bg-sage-600 animate-pulse',
  speaking: 'bg-terracotta-600 animate-pulse',
  muted: 'bg-charcoal-400',
  error: 'bg-terracotta-600',
  session_ended: 'bg-charcoal-300',
}

interface VoiceControlsProps {
  sessionState: VoiceConversationState
  isMicMuted: boolean
  isSpeakerMuted: boolean
  isSttSupported: boolean
  isTtsSupported: boolean
  hasLastResponse: boolean
  selectedVoiceName?: string | null
  interimTranscript: string
  finalTranscript: string
  isSending: boolean
  isSessionReady: boolean
  lastError: string | null
  onStartListening: () => void
  onStopListening: () => void
  onToggleMicMute: () => void
  onToggleSpeakerMute: () => void
  onReplay: () => void
  onStopSpeaking: () => void
  onSendText: (text: string) => void
  onClearError: () => void
  onRequestEndSession: () => void
  onRestartSession: () => void
  textInput: string
  onTextInputChange: (value: string) => void
  className?: string
}

export function VoiceControls({
  sessionState,
  isMicMuted,
  isSpeakerMuted,
  isSttSupported,
  isTtsSupported,
  hasLastResponse,
  selectedVoiceName,
  interimTranscript,
  finalTranscript,
  isSending,
  isSessionReady,
  lastError,
  onStartListening,
  onStopListening,
  onToggleMicMute,
  onToggleSpeakerMute,
  onReplay,
  onStopSpeaking,
  onSendText,
  onClearError,
  onRequestEndSession,
  onRestartSession,
  textInput,
  onTextInputChange,
  className,
}: VoiceControlsProps) {
  const isListening = sessionState === 'listening'
  const isRequesting = sessionState === 'requesting_permission'
  const isThinking = sessionState === 'thinking' || isSending
  const isSpeaking = sessionState === 'speaking'
  const isTranscribing = sessionState === 'transcribing'
  const isEnded = sessionState === 'session_ended'
  const canInteract = isSessionReady && !isEnded
  const canUseMic = canInteract && isSttSupported && !isMicMuted && !isThinking && !isSpeaking
  const canReplay = canInteract && isTtsSupported && hasLastResponse && !isSpeakerMuted && !isThinking && !isListening

  const statusText =
    !isSttSupported && !isTtsSupported
      ? 'Voice unavailable'
      : isThinking
        ? 'Processing'
        : isMicMuted && sessionState === 'idle'
          ? 'Microphone muted'
          : STATE_LABELS[sessionState]

  const providerSummary = [
    isSttSupported ? 'Web Speech Recognition' : 'Mic unsupported',
    isTtsSupported
      ? selectedVoiceName
        ? `SpeechSynthesis (${selectedVoiceName})`
        : 'Browser SpeechSynthesis'
      : 'TTS unsupported',
  ].join(' · ')

  const displayTranscript = finalTranscript || interimTranscript

  return (
    <div
      className={cn(
        'rounded-lg bg-ivory-paper border border-ivory-300 px-4 py-3.5 sm:px-5 shadow-soft space-y-3',
        className
      )}
    >
      {/* Status & Active Speech Provider */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2" aria-live="polite">
          <span
            className={cn('h-2 w-2 rounded-full flex-shrink-0', STATE_DOTS[sessionState])}
            aria-hidden="true"
          />
          <span className={cn('text-xs sm:text-sm font-medium', STATE_TONES[sessionState])}>
            {statusText}
          </span>
          {isThinking && !isSpeaking && (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-forest-700" aria-hidden="true" />
          )}
        </div>
        <span className="text-[11px] text-charcoal-500 truncate max-w-full" title={providerSummary}>
          {providerSummary}
        </span>
      </div>

      {/* Live Interim / Final Transcription */}
      {(isListening || isTranscribing) && (
        <div
          className="rounded-md bg-ivory-100 border border-ivory-300 px-3 py-2 text-sm text-charcoal-700"
          aria-live="polite"
          aria-label="Live transcription"
        >
          {displayTranscript ? (
            <>
              {interimTranscript && (
                <span className="text-charcoal-500 italic">{interimTranscript}</span>
              )}
              {finalTranscript && (
                <span className="font-medium text-charcoal-900">{finalTranscript}</span>
              )}
            </>
          ) : (
            <span className="text-charcoal-500 italic">Speak now&hellip;</span>
          )}
        </div>
      )}

      {/* Voice Error Banner */}
      {lastError && (
        <div
          className="rounded-md bg-terracotta-50 border border-terracotta-200 px-3 py-2 flex items-center gap-2.5 text-xs sm:text-sm text-terracotta-800"
          role="alert"
        >
          <span className="flex-1">{lastError}</span>
          <button
            type="button"
            onClick={onClearError}
            className="text-terracotta-600 hover:text-terracotta-900 p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-500 rounded"
            aria-label="Dismiss voice error"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Primary Push-to-Talk & Call Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Mic Mute */}
          <Button
            variant="secondary"
            size="sm"
            onClick={onToggleMicMute}
            disabled={!canInteract || !isSttSupported}
            aria-pressed={isMicMuted}
            aria-label={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
            className="rounded-full h-10 w-10 p-0"
          >
            {isMicMuted ? (
              <MicOff className="h-4 w-4 text-terracotta-700" aria-hidden="true" />
            ) : (
              <Mic className="h-4 w-4 text-charcoal-700" aria-hidden="true" />
            )}
          </Button>

          {/* Push-to-Talk Button */}
          <button
            type="button"
            onClick={isListening || isTranscribing || isRequesting ? onStopListening : onStartListening}
            disabled={isListening || isTranscribing || isRequesting ? false : !canUseMic}
            aria-pressed={isListening || isTranscribing}
            aria-label={
              !isSttSupported
                ? 'Voice recognition unavailable in this browser'
                : isListening || isTranscribing
                  ? 'Stop listening'
                  : 'Press to speak'
            }
            className={cn(
              'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory-paper disabled:opacity-45 disabled:cursor-not-allowed shadow-soft',
              isListening || isTranscribing || isRequesting
                ? 'bg-terracotta-600 text-ivory-50 hover:bg-terracotta-700 focus-visible:ring-terracotta-500'
                : 'bg-forest-800 text-ivory-50 hover:bg-forest-900 focus-visible:ring-forest-700'
            )}
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>
              {!isSttSupported
                ? 'Voice unavailable'
                : isRequesting
                  ? 'Allow mic…'
                  : isListening
                    ? 'Listening… (stop)'
                    : isTranscribing
                      ? 'Processing…'
                      : 'Press to Speak'}
            </span>
          </button>

          {/* Speaker Mute */}
          <Button
            variant="secondary"
            size="sm"
            onClick={onToggleSpeakerMute}
            disabled={!canInteract || !isTtsSupported}
            aria-pressed={isSpeakerMuted}
            aria-label={isSpeakerMuted ? 'Unmute audio output' : 'Mute audio output'}
            className="rounded-full h-10 w-10 p-0"
          >
            {isSpeakerMuted ? (
              <VolumeX className="h-4 w-4 text-terracotta-700" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-charcoal-700" aria-hidden="true" />
            )}
          </Button>

          {/* Replay Last Response */}
          <Button
            variant="ghost"
            size="sm"
            onClick={onReplay}
            disabled={!canReplay}
            aria-label="Replay last response"
            className="rounded-full h-10 px-3"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline text-xs">Replay</span>
          </Button>

          {/* Stop Speaking */}
          {isSpeaking && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onStopSpeaking}
              disabled={!canInteract}
              aria-label="Stop Margaret's speech"
              className="rounded-full h-10 px-3"
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-xs">Stop</span>
            </Button>
          )}
        </div>

        {/* End / Restart Actions */}
        <div className="flex items-center gap-2">
          {isEnded && (
            <Button variant="secondary" size="sm" onClick={onRestartSession}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Restart
            </Button>
          )}
          <Button
            variant="danger"
            size="sm"
            onClick={onRequestEndSession}
            disabled={!isSessionReady || isEnded}
          >
            <Square className="h-3.5 w-3.5" aria-hidden="true" />
            End Session
          </Button>
        </div>
      </div>

      {/* Single Unified Text Input Fallback */}
      <div className="pt-2.5 border-t border-ivory-200">
        <label
          htmlFor="voice-text-input"
          className="block text-[11px] font-medium text-charcoal-600 mb-1"
        >
          Message Margaret
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const trimmed = textInput.trim()
            if (trimmed && canInteract && !isThinking) {
              onSendText(trimmed)
            }
          }}
          className="flex gap-2"
        >
          <input
            id="voice-text-input"
            type="text"
            value={textInput}
            onChange={(e) => onTextInputChange(e.target.value)}
            placeholder={
              isThinking
                ? 'Waiting for Margaret’s reply…'
                : canInteract
                  ? 'Type your message or use Press to Speak…'
                  : 'Waiting for AI session…'
            }
            disabled={!canInteract || isThinking}
            className="input flex-1 py-2 text-sm"
            aria-label="Message Margaret"
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!canInteract || isThinking || !textInput.trim()}
            aria-label="Send message"
            className="px-3.5 shrink-0"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
        <p className="mt-1.5 text-[11px] text-charcoal-500 leading-snug">
          Push-to-talk uses browser speech recognition, which may transmit audio to external
          browser-vendor services. Text input is always available.
        </p>
      </div>
    </div>
  )
}
