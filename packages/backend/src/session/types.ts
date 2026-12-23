export type EmotionalState = 'calm' | 'hesitant' | 'reassured' | 'uncomfortable'
export type SessionStage = 'greeting' | 'rapport' | 'morning_care' | 'wrap_up'
export type ConsentStatus = 'unknown' | 'undecided' | 'granted' | 'refused'
export type SessionStatus = 'active' | 'completed' | 'expired'

export interface SessionMessage {
  id: string
  role: 'system' | 'user' | 'resident'
  content: string
  timestamp: Date
  nonverbalCue?: string
}

export interface Session {
  id: string
  createdAt: Date
  updatedAt: Date
  endedAt?: Date
  durationSeconds?: number
  status: SessionStatus
  messages: SessionMessage[]
  emotionalState: EmotionalState
  sessionStage: SessionStage
  consentStatus: ConsentStatus
  lastActivity: Date
}

export interface StartSessionResponse {
  sessionId: string
  initialMessage: SessionMessage
  createdAt: string
}
