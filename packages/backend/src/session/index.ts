import { randomUUID } from 'crypto'
import type { Session, SessionMessage } from './types.js'
import { config } from '@config/index.js'

const sessions = new Map<string, Session>()

function createInitialSession(): Omit<Session, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    status: 'active',
    messages: [
      {
        id: randomUUID(),
        role: 'system',
        content:
          "You are stepping into Margaret's room for morning care. Introduce yourself warmly and take your time.",
        timestamp: new Date(),
      },
    ],
    emotionalState: 'calm',
    sessionStage: 'greeting',
    consentStatus: 'unknown',
    lastActivity: new Date(),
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
    }
  }, ttlMs)
  timer.unref()
}

export function cleanupExpiredSessions(): void {
  const now = Date.now()
  const ttlMs = config.session.ttlMinutes * 60 * 1000
  for (const [id, session] of sessions.entries()) {
    if (session.status !== 'active') continue
    if (now - session.lastActivity.getTime() > ttlMs) {
      session.status = 'expired'
      sessions.set(id, session)
    }
  }
}

const cleanupInterval = setInterval(cleanupExpiredSessions, 5 * 60 * 1000)
cleanupInterval.unref()

export function getSessionCount(): number {
  return sessions.size
}
