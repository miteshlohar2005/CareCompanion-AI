export type EmotionalState = 'calm' | 'hesitant' | 'reassured' | 'uncomfortable'
export type SessionStage = 'greeting' | 'rapport' | 'morning_care' | 'wrap_up'
export type ConsentStatus = 'unknown' | 'undecided' | 'granted' | 'refused'
export type SessionStatus = 'active' | 'completed' | 'expired'

export type EvaluationCategoryKey =
  | 'communication'
  | 'empathy_listening'
  | 'consent_autonomy'
  | 'dignity_respect'
  | 'person_centred_care'
  | 'safety_awareness'

export interface TokenUsageBreakdown {
  inputTokens: number
  outputTokens: number
  totalTokens: number
}

export interface SessionTokenUsage {
  model: string
  conversation: TokenUsageBreakdown
  evaluation: TokenUsageBreakdown
  total: TokenUsageBreakdown
}

export interface EmotionalStateEntry {
  state: EmotionalState
  timestamp: Date
  messageId?: string
}

export type SafetyEventType =
  | 'coercion'
  | 'threat'
  | 'inappropriate_language'
  | 'repeated_refusal_disregard'

export interface SafetyEvent {
  id: string
  type: SafetyEventType
  severity: 'moderate' | 'high'
  summary: string
  messageId: string
  timestamp: Date
}

export interface EvaluationCategoryScore {
  key: EvaluationCategoryKey
  label: string
  assessed: boolean
  score: number | null
  maxScore: number
  explanation: string
}

export interface EvaluationEvidence {
  messageId: string
  category: EvaluationCategoryKey
  excerpt: string
  explanation: string
}

export interface SuggestedAlternativePhrase {
  moment: string
  suggested: string
  reason: string
}

export interface SessionEvaluation {
  status: 'completed' | 'insufficient_evidence'
  overallScore: number | null
  categories: EvaluationCategoryScore[]
  summary: string
  whatWentWell: string[]
  opportunitiesForImprovement: string[]
  evidence: EvaluationEvidence[]
  suggestedAlternativePhrases: SuggestedAlternativePhrase[]
  safetyConcerns: string[]
  recommendedNextSteps: string[]
  trainerSupportRecommendation: string
  model: string
  evaluatedAt: string
  usage: TokenUsageBreakdown
}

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
  emotionalStateHistory: EmotionalStateEntry[]
  sessionStage: SessionStage
  consentStatus: ConsentStatus
  safetyEvents: SafetyEvent[]
  tokenUsage: SessionTokenUsage
  evaluation?: SessionEvaluation
  evaluationStatus?: 'idle' | 'in_progress' | 'completed' | 'insufficient_evidence' | 'failed'
  evaluationError?: string
  lastActivity: Date
}

export interface EstimatedCostResult {
  amountUsd: number | null
  currency: 'USD'
  isEstimate: true
  status: 'available' | 'unavailable'
  note: string
}

export interface StartSessionResponse {
  sessionId: string
  initialMessage: SessionMessage
  createdAt: string
}
