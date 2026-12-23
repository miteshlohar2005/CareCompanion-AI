import { useRef, useEffect, useState, useCallback, forwardRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/utils/cn'
import type { Message, MessageRole, SessionState } from '@/types'
import { ArrowDown, Send, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface TranscriptPanelProps {
  messages: Message[]
  currentState: SessionState
  isConnected: boolean
  isSending?: boolean
  onClear?: () => void
  textInput?: string
  onTextInputChange?: (value: string) => void
  onSendText?: (text: string) => void
  showComposer?: boolean
  className?: string
}

const roleLabels: Record<MessageRole, string> = {
  system: 'Scenario Note',
  user: 'You',
  assistant: 'Assistant',
  resident: 'Margaret',
}

const roleLabelColors: Record<MessageRole, string> = {
  system: 'text-charcoal-500',
  user: 'text-forest-800',
  assistant: 'text-sage-800',
  resident: 'text-terracotta-700',
}

export function TranscriptPanel({
  messages,
  currentState,
  isConnected,
  isSending = false,
  onClear,
  textInput = '',
  onTextInputChange,
  onSendText,
  showComposer = false,
  className,
}: TranscriptPanelProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [autoScroll, setAutoScroll] = useState(true)
  const [isAtBottom, setIsAtBottom] = useState(true)

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    const nearBottom = distanceFromBottom < 48
    setIsAtBottom(nearBottom)
  }, [])

  const scrollToLatest = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    setIsAtBottom(true)
  }, [])

  useEffect(() => {
    if (autoScroll && isAtBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [messages, currentState, autoScroll, isAtBottom])

  const canSend = Boolean(
    isConnected && !isSending && currentState !== 'ended' && textInput.trim() && onSendText
  )

  return (
    <div
      className={cn(
        'flex flex-col bg-ivory-paper border border-ivory-300 rounded-lg overflow-hidden shadow-soft',
        className
      )}
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-ivory-300 flex items-center justify-between gap-2 bg-ivory-paper">
        <div className="min-w-0">
          <h2 className="font-serif text-lg font-medium text-charcoal-900 leading-tight">
            Transcript
          </h2>
          <p className="text-[11px] text-charcoal-500 mt-0.5">
            {messages.length} {messages.length === 1 ? 'entry' : 'entries'} &middot;{' '}
            {isConnected ? 'Text dialogue ready' : 'Waiting for AI session'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAutoScroll((prev) => !prev)}
            aria-pressed={autoScroll}
            className={cn(
              'text-[11px] font-medium px-2 py-1 rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700',
              autoScroll
                ? 'bg-forest-50 border-forest-200 text-forest-800'
                : 'bg-ivory-50 border-ivory-300 text-charcoal-600 hover:bg-ivory-100'
            )}
          >
            Auto-scroll: {autoScroll ? 'On' : 'Off'}
          </button>

          {onClear && messages.length > 1 && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear transcript messages"
              className="p-1.5 rounded-md text-charcoal-500 hover:text-charcoal-900 hover:bg-ivory-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Dialogue Stream */}
      <div className="relative flex-1 min-h-0">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="h-full overflow-y-auto px-4 py-4 divide-y divide-ivory-200 scrollbar-thin"
          role="log"
          aria-live="polite"
          aria-label="Conversation transcript"
        >
          {!isConnected && (
            <div className="pb-4 mb-2 border-b border-ivory-200 text-xs text-charcoal-600 leading-relaxed">
              The live AI session is not ready yet. Confirm the backend server is running and
              configured with a valid Gemini API key and model name.
            </div>
          )}

          <AnimatePresence mode="popLayout">
            {messages.map((message) => (
              <TranscriptEntry key={message.id} message={message} />
            ))}
          </AnimatePresence>

          {currentState === 'thinking' && (
            <motion.div
              key="thinking"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-3.5 space-y-1"
            >
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-terracotta-700">
                Margaret
              </p>
              <p className="text-sm italic font-serif text-charcoal-500">
                Thinking&hellip;
              </p>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {!isAtBottom && (
          <button
            type="button"
            onClick={scrollToLatest}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-charcoal-900 text-ivory-50 text-xs font-medium shadow-elevated hover:bg-forest-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-400"
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            Jump to latest
          </button>
        )}
      </div>

      {/* Accessible Text Input Fallback */}
      {showComposer && onTextInputChange && onSendText && (
        <div className="p-3.5 border-t border-ivory-300 bg-ivory-50/70">
          <label
            htmlFor="transcript-text-input"
            className="block text-[11px] font-medium text-charcoal-600 mb-1.5"
          >
            Message Margaret
          </label>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (canSend) onSendText(textInput.trim())
            }}
            className="flex gap-2"
          >
            <input
              id="transcript-text-input"
              type="text"
              value={textInput}
              onChange={(e) => onTextInputChange(e.target.value)}
              placeholder={
                isSending
                  ? 'Waiting for Margaret’s reply…'
                  : isConnected
                    ? 'Write what you would say to Margaret...'
                    : 'AI session unavailable...'
              }
              disabled={!isConnected || isSending || currentState === 'ended'}
              className="input flex-1 py-2 text-sm"
              aria-describedby="transcript-input-note"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!canSend}
              aria-label="Send message"
              className="px-3 shrink-0"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
          <p id="transcript-input-note" className="mt-1.5 text-[11px] text-charcoal-500 leading-snug">
            Type what you would like to say to Margaret. Voice controls are available beneath her portrait.
          </p>
        </div>
      )}
    </div>
  )
}

const TranscriptEntry = forwardRef<HTMLDivElement, { message: Message }>(function TranscriptEntry(
  { message },
  ref
) {
  const timeString = message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.22 }}
      className={cn(
        'py-3.5 first:pt-1 space-y-1',
        message.role === 'system' && 'italic text-charcoal-600'
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span
          className={cn(
            'text-[11px] font-semibold uppercase tracking-[0.14em]',
            roleLabelColors[message.role]
          )}
        >
          {roleLabels[message.role]}
        </span>
        <span className="text-[11px] text-charcoal-400 tabular-nums">{timeString}</span>
      </div>
      <p
        className={cn(
          'text-sm leading-relaxed whitespace-pre-wrap break-words',
          message.role === 'resident'
            ? 'font-serif text-[15px] text-charcoal-900'
            : message.role === 'user'
              ? 'text-charcoal-900'
              : 'text-charcoal-600 text-[13px]'
        )}
      >
        {message.content}
      </p>
    </motion.div>
  )
})
