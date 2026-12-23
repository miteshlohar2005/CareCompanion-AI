import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type {
  EstimatedCostResult,
  SafetyEvent,
  Session,
  SessionEvaluation,
  SessionMessage,
  SessionTokenUsage,
  TokenUsageBreakdown,
} from './types.js'
import { config } from '../config/index.js'

const sessions = new Map<string, Session>()
const evaluationLocks = new Set<string>()

interface SerializedSession
  extends Omit<
    Session,
    'createdAt' | 'updatedAt' | 'endedAt' | 'lastActivity' | 'messages' | 'emotionalStateHistory' | 'safetyEvents'
  > {
  createdAt: string
  updatedAt: string
  endedAt?: string
  lastActivity: string
  messages: Array<Omit<SessionMessage, 'timestamp'> & { timestamp: string }>
  emotionalStateHistory?: Array<{
    state: Session['emotionalState']
    timestamp: string
    messageId?: string
  }>
  safetyEvents?: Array<Omit<SafetyEvent, 'timestamp'> & { timestamp: string }>
}

function emptyBreakdown(): TokenUsageBreakdown {
  return { inputTokens: 0, outputTokens: 0, totalTokens: 0 }
}

function createEmptyTokenUsage(model = config.gemini.model): SessionTokenUsage {
  return {
    model,
    conversation: emptyBreakdown(),
    evaluation: emptyBreakdown(),
    total: emptyBreakdown(),
  }
}

function serializeSession(s: Session): SerializedSession {
  return {
    ...s,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
    endedAt: s.endedAt?.toISOString(),
    lastActivity: s.lastActivity.toISOString(),
    messages: s.messages.map((m) => ({
      ...m,
      timestamp: m.timestamp.toISOString(),
    })),
    emotionalStateHistory: s.emotionalStateHistory.map((e) => ({
      ...e,
      timestamp: e.timestamp.toISOString(),
    })),
    safetyEvents: s.safetyEvents.map((ev) => ({
      ...ev,
      timestamp: ev.timestamp.toISOString(),
    })),
  }
}

function deserializeSession(raw: SerializedSession): Session {
  return {
    ...raw,
    createdAt: new Date(raw.createdAt),
    updatedAt: new Date(raw.updatedAt),
    endedAt: raw.endedAt ? new Date(raw.endedAt) : undefined,
    lastActivity: new Date(raw.lastActivity),
    messages: (raw.messages || []).map((m) => ({
      ...m,
      timestamp: new Date(m.timestamp),
    })),
    emotionalStateHistory: (raw.emotionalStateHistory || []).map((e) => ({
      ...e,
      timestamp: new Date(e.timestamp),
    })),
    safetyEvents: (raw.safetyEvents || []).map((ev) => ({
      ...ev,
      timestamp: new Date(ev.timestamp),
    })),
    tokenUsage: raw.tokenUsage ?? createEmptyTokenUsage(),
  }
}

function persistSessions(): void {
  if (!config.storage.enabled) return
  try {
    const filePath = config.storage.sessionStorePath
    const dir = path.dirname(filePath)
    fs.mkdirSync(dir, { recursive: true })
    const payload = JSON.stringify(Array.from(sessions.values()).map(serializeSession), null, 2)
    const tmpPath = `${filePath}.tmp`
    fs.writeFileSync(tmpPath, payload, 'utf8')
    fs.renameSync(tmpPath, filePath)
  } catch (err) {
    console.error('[storage] persist_failed', {
      name: err instanceof Error ? err.name : 'UnknownError',
    })
  }
}

function loadSessionsFromDisk(): void {
  if (!config.storage.enabled) return
  const filePath = config.storage.sessionStorePath
  if (!fs.existsSync(filePath)) return
  try {
    const rawText = fs.readFileSync(filePath, 'utf8')
    const parsed = JSON.parse(rawText) as SerializedSession[]
    if (!Array.isArray(parsed)) return
    for (const item of parsed) {
      if (item && typeof item.id === 'string') {
        const session = deserializeSession(item)
        if (session.evaluationStatus === 'in_progress') {
          session.evaluationStatus = 'idle'
        }
        sessions.set(session.id, session)
      }
    }
  } catch (err) {
    console.error('[storage] load_failed', {
      name: err instanceof Error ? err.name : 'UnknownError',
    })
  }
}

loadSessionsFromDisk()

function createInitialSession(): Omit<Session, 'id' | 'createdAt' | 'updatedAt'> {
  const now = new Date()
  return {
    status: 'active',
    messages: [
      {
        id: randomUUID(),
        role: 'system',
        content:
          "You are stepping into Margaret's room for morning care. Introduce yourself warmly and take your time.",
        timestamp: now,
      },
    ],
    emotionalState: 'calm',
    emotionalStateHistory: [{ state: 'calm', timestamp: now }],
    sessionStage: 'greeting',
    consentStatus: 'unknown',
    safetyEvents: [],
    tokenUsage: createEmptyTokenUsage(),
    evaluationStatus: 'idle',
    lastActivity: now,
  }
}

export function createSession(): Session {
  const now = new Date()
  const session: Session = {
    id: randomUUID(),
    createdAt: now,
    updatedAt: now,
    ...createInitialSession(),
  }
  sessions.set(session.id, session)
  scheduleCleanup(session.id)
  persistSessions()
  return session
}

export function getSession(id: string): Session | undefined {
  const session = sessions.get(id)
  if (!session) return undefined

  if (session.status === 'completed') return session

  const ttlMs = config.session.ttlMinutes * 60 * 1000
  if (Date.now() - session.lastActivity.getTime() > ttlMs) {
    session.status = 'expired'
    sessions.set(id, session)
    persistSessions()
  }
  return session
}

export function updateSession(
  id: string,
  updates: Partial<Omit<Session, 'id' | 'createdAt'>>
): Session | undefined {
  const session = sessions.get(id)
  if (!session) return undefined

  const updated: Session = {
    ...session,
    ...updates,
    updatedAt: new Date(),
    lastActivity: new Date(),
  }
  sessions.set(id, updated)
  persistSessions()
  return updated
}

export function addMessage(
  sessionId: string,
  message: Omit<SessionMessage, 'id' | 'timestamp'>
): SessionMessage | undefined {
  const session = getSession(sessionId)
  if (!session) return undefined
  if (session.status !== 'active') return undefined
  if (session.messages.length >= config.session.maxMessages) return undefined

  const newMessage: SessionMessage = {
    ...message,
    id: randomUUID(),
    timestamp: new Date(),
  }

  const updatedMessages = [...session.messages, newMessage]
  return updateSession(sessionId, { messages: updatedMessages })?.messages.at(-1)
}

export function appendSafetyEvents(sessionId: string, events: SafetyEvent[]): Session | undefined {
  if (events.length === 0) return getSession(sessionId)
  const session = sessions.get(sessionId)
  if (!session) return undefined
  return updateSession(sessionId, {
    safetyEvents: [...session.safetyEvents, ...events],
  })
}

export function appendEmotionalStateHistory(
  sessionId: string,
  state: Session['emotionalState'],
  messageId?: string
): Session | undefined {
  const session = sessions.get(sessionId)
  if (!session) return undefined
  return updateSession(sessionId, {
    emotionalStateHistory: [
      ...session.emotionalStateHistory,
      { state, timestamp: new Date(), ...(messageId ? { messageId } : {}) },
    ],
  })
}

export function endSession(id: string): Session | undefined {
  const session = sessions.get(id)
  if (!session) return undefined
  if (session.status === 'completed') return session

  const now = new Date()
  const durationSeconds = Math.max(
    0,
    Math.floor((now.getTime() - session.createdAt.getTime()) / 1000)
  )

  return updateSession(id, {
    status: 'completed',
    endedAt: now,
    durationSeconds,
  })
}

export function getActiveSessions(): Session[] {
  return Array.from(sessions.values()).filter((s) => s.status === 'active')
}

function scheduleCleanup(sessionId: string): void {
  const ttlMs = config.session.ttlMinutes * 60 * 1000
  const timer = setTimeout(() => {
    const session = sessions.get(sessionId)
    if (session && session.status === 'active') {
      session.status = 'expired'
      sessions.set(sessionId, session)
      persistSessions()
    }
  }, ttlMs)
  timer.unref()
}

export function cleanupExpiredSessions(): void {
  const now = Date.now()
  const ttlMs = config.session.ttlMinutes * 60 * 1000
  const retentionMs = config.session.retentionHours * 60 * 60 * 1000
  let changed = false
  for (const [id, session] of sessions.entries()) {
    if (session.status === 'active' && now - session.lastActivity.getTime() > ttlMs) {
      session.status = 'expired'
      sessions.set(id, session)
      changed = true
    } else if (
      session.status === 'expired' &&
      now - session.lastActivity.getTime() > retentionMs
    ) {
      sessions.delete(id)
      evaluationLocks.delete(id)
      changed = true
    }
  }
  if (changed) persistSessions()
}

export function deleteSession(id: string): boolean {
  const existed = sessions.delete(id)
  evaluationLocks.delete(id)
  if (existed) {
    persistSessions()
  }
  return existed
}

const cleanupInterval = setInterval(cleanupExpiredSessions, 5 * 60 * 1000)
cleanupInterval.unref()

export function getSessionCount(): number {
  return sessions.size
}

export function addTokenUsage(
  id: string,
  bucket: 'conversation' | 'evaluation',
  usage: TokenUsageBreakdown,
  model?: string
): Session | undefined {
  const session = sessions.get(id)
  if (!session) return undefined

  const current = session.tokenUsage ?? createEmptyTokenUsage(model)
  const nextBucket: TokenUsageBreakdown = {
    inputTokens: current[bucket].inputTokens + usage.inputTokens,
    outputTokens: current[bucket].outputTokens + usage.outputTokens,
    totalTokens: current[bucket].totalTokens + usage.totalTokens,
  }

  const nextConversation = bucket === 'conversation' ? nextBucket : current.conversation
  const nextEvaluation = bucket === 'evaluation' ? nextBucket : current.evaluation

  const updatedUsage: SessionTokenUsage = {
    model: model || current.model || config.gemini.model,
    conversation: nextConversation,
    evaluation: nextEvaluation,
    total: {
      inputTokens: nextConversation.inputTokens + nextEvaluation.inputTokens,
      outputTokens: nextConversation.outputTokens + nextEvaluation.outputTokens,
      totalTokens: nextConversation.totalTokens + nextEvaluation.totalTokens,
    },
  }

  return updateSession(id, { tokenUsage: updatedUsage })
}

export function getTotalTokenUsage(id: string): SessionTokenUsage {
  const session = sessions.get(id)
  return session?.tokenUsage ?? createEmptyTokenUsage()
}

export function setSessionEvaluation(
  id: string,
  evaluation: SessionEvaluation
): Session | undefined {
  const session = sessions.get(id)
  if (!session) return undefined

  return updateSession(id, {
    evaluation,
    evaluationStatus: evaluation.status,
    evaluationError: undefined,
  })
}

export function setSessionEvaluationState(
  id: string,
  evaluationStatus: NonNullable<Session['evaluationStatus']>,
  evaluationError?: string,
  options?: { persist?: boolean }
): Session | undefined {
  const session = sessions.get(id)
  if (!session) return undefined

  const updated: Session = {
    ...session,
    evaluationStatus,
    evaluationError,
    updatedAt: new Date(),
    lastActivity: new Date(),
  }
  sessions.set(id, updated)
  if (options?.persist !== false) {
    persistSessions()
  }
  return updated
}

export function getSessionEvaluation(id: string): SessionEvaluation | undefined {
  return sessions.get(id)?.evaluation
}

export function tryAcquireEvaluationLock(id: string): boolean {
  if (evaluationLocks.has(id)) return false
  evaluationLocks.add(id)
  return true
}

export function releaseEvaluationLock(id: string): void {
  evaluationLocks.delete(id)
}

export function calculateEstimatedCost(tokenUsage: SessionTokenUsage): EstimatedCostResult {
  const inputPrice = config.gemini.pricing.inputPerMillionUsd
  const outputPrice = config.gemini.pricing.outputPerMillionUsd

  if (inputPrice === null || outputPrice === null) {
    return {
      amountUsd: null,
      currency: 'USD',
      isEstimate: true,
      status: 'unavailable',
      note: 'Cost unavailable — model pricing is not configured in the backend environment.',
    }
  }

  const inputCost = (tokenUsage.total.inputTokens / 1_000_000) * inputPrice
  const outputCost = (tokenUsage.total.outputTokens / 1_000_000) * outputPrice
  const amountUsd = Math.round((inputCost + outputCost) * 1_000_000) / 1_000_000

  return {
    amountUsd,
    currency: 'USD',
    isEstimate: true,
    status: 'available',
    note: 'Estimated from configured token pricing and actual API usage metadata; not actual billed cost.',
  }
}

export function reloadSessionsFromDiskForTests(): void {
  sessions.clear()
  loadSessionsFromDisk()
}

export function clearSessionsForTests(): void {
  sessions.clear()
  evaluationLocks.clear()
}
