import { Mic, MicOff, Volume2, VolumeX, RotateCcw, Square, LifeBuoy, Send } from 'lucide-react'
import { Button } from '@/components/ui/Button'

type SessionState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'ended'

interface SimulationControlsProps {
  state: SessionState
  isMuted: boolean
  isVoiceMuted: boolean
  isConnected: boolean
  onToggleListening: () => void
  onToggleMute: () => void
  onToggleVoiceMute: () => void
  onReplay: () => void
  onEndSession: () => void
  onRestartSession: () => void
  onTrainerSupport: () => void
  onSendText: (text: string) => void
  textInputValue: string
  onTextInputChange: (value: string) => void
  className?: string
}

export function SimulationControls({
  state,
  isMuted,
  isVoiceMuted,
  isConnected,
  onToggleListening,
  onToggleMute,
  onToggleVoiceMute,
  onReplay,
  onEndSession,
  onRestartSession,
  onTrainerSupport,
  onSendText,
  textInputValue,
  onTextInputChange,
  className,
}: SimulationControlsProps) {
  const canInteract = isConnected && state !== 'ended'

  return (
    <div className={`card p-6 space-y-4 ${className ?? ''}`}>
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="flex-1 flex gap-2">
          <Button
            variant={state === 'listening' ? 'danger' : 'primary'}
            size="lg"
            onClick={onToggleListening}
            disabled={!canInteract || state === 'thinking' || state === 'speaking'}
            aria-pressed={state === 'listening'}
            aria-label={state === 'listening' ? 'Stop listening' : 'Start listening'}
            className="flex-1 sm:flex-none"
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
            {state === 'listening' ? 'Stop Listening' : 'Start Listening'}
          </Button>

          <Button
            variant="secondary"
            size="lg"
            onClick={onToggleMute}
            disabled={!canInteract}
            aria-pressed={isMuted}
            aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            className="flex-1 sm:flex-none"
          >
            {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            <span className="hidden sm:inline">{isMuted ? 'Unmute' : 'Mute'}</span>
          </Button>

          <Button
            variant="secondary"
            size="lg"
            onClick={onToggleVoiceMute}
            disabled={!canInteract}
            aria-pressed={isVoiceMuted}
            aria-label={isVoiceMuted ? 'Unmute voice output' : 'Mute voice output'}
            className="flex-1 sm:flex-none"
          >
            {isVoiceMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            <span className="hidden sm:inline">{isVoiceMuted ? 'Unmute Voice' : 'Mute Voice'}</span>
          </Button>
        </div>

        <Button
          variant="ghost"
          size="lg"
          onClick={onReplay}
          disabled={!canInteract || state !== 'speaking'}
          aria-label="Replay last response"
          className="flex-1 sm:flex-none"
        >
          <RotateCcw className="h-5 w-5" aria-hidden="true" />
          <span className="hidden sm:inline">Replay</span>
        </Button>
      </div>

      <div className="pt-4 border-t border-navy-100">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label htmlFor="text-input" className="sr-only">
              Type your message
            </label>
            <div className="flex gap-2">
              <input
                id="text-input"
                type="text"
                value={textInputValue}
                onChange={(e) => onTextInputChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && textInputValue.trim() && onSendText(textInputValue.trim())}
                placeholder="Type a message (fallback)..."
                className="input flex-1"
                disabled={!canInteract}
                aria-label="Type your message"
              />
              <Button
                variant="primary"
                onClick={() => textInputValue.trim() && onSendText(textInputValue.trim())}
                disabled={!canInteract || !textInputValue.trim()}
                aria-label="Send message"
              >
                <Send className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>
            <p className="mt-2 text-xs text-navy-500">
              Text input fallback — voice recognition not connected yet
            </p>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-navy-100 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            variant="danger"
            size="lg"
            onClick={onEndSession}
            disabled={!canInteract || state === ('ended' as SessionState)}
            className="flex-1"
          >
            <Square className="h-5 w-5" aria-hidden="true" />
            End Session
          </Button>

          <Button
            variant="secondary"
            size="lg"
            onClick={onRestartSession}
            disabled={!canInteract}
            className="flex-1"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            Restart Session
          </Button>
        </div>

        <Button
          variant="ghost"
          size="md"
          onClick={onTrainerSupport}
          disabled={!canInteract}
          className="w-full sm:w-auto"
        >
          <LifeBuoy className="h-5 w-5" aria-hidden="true" />
          Get Trainer Support
        </Button>
      </div>

      {!isConnected && (
        <div className="pt-4 border-t border-navy-100">
          <div className="p-4 rounded-xl bg-navy-50 border border-navy-100">
            <div className="flex items-center gap-3 text-sm text-navy-600">
              <svg className="h-5 w-5 text-navy-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Simulation backend not connected. Voice and AI features unavailable.</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}