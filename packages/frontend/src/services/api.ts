const rawApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
const API_BASE = rawApiBaseUrl ? `${rawApiBaseUrl}/api` : '/api'

export type AiServiceState =
  | 'not_configured'
  | 'misconfigured'
  | 'configured'
  | 'connected'
  | 'error'

export interface HealthResponse {
  status: 'ok'
  timestamp: string
  uptime: number
  version: string
  environment: string
}

export interface ReadinessResponse {
  status: 'ready'
  timestamp: string
  checks: {
    database: string
    ai_service: AiServiceState
    ai_verified?: boolean
    speech_service: string
  }
  ai_last_error_code?: string
}

export interface SessionMessage {
  id: string
  role: 'system' | 'user' | 'resident'
  content: string
  timestamp: string
  nonverbalCue?: string
}

export type EmotionalState = 'calm' | 'hesitant' | 'reassured' | 'uncomfortable'
export type SessionStage = 'greeting' | 'rapport' | 'morning_care' | 'wrap_up'
export type ConsentStatus = 'unknown' | 'undecided' | 'granted' | 'refused'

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

export interface EstimatedCostResult {
  amountUsd: number | null
  currency: 'USD'
  isEstimate: true
  status: 'available' | 'unavailable'
  note: string
}

export interface SafetyEvent {
  id: string
  type: 'coercion' | 'threat' | 'inappropriate_language' | 'repeated_refusal_disregard'
  severity: 'moderate' | 'high'
  summary: string
  messageId: string
  timestamp: string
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

export interface MargaretResponse {
  id?: string
  reply: string
  emotionalState: EmotionalState
  sessionStage: SessionStage
  consentStatus: ConsentStatus
  nonverbalCue: string
  timestamp?: string
}

export interface StartSessionResponse {
  sessionId: string
  initialMessage: SessionMessage
  createdAt: string
  status: string
  aiStatus?: AiServiceState
  emotionalState?: EmotionalState
  sessionStage?: SessionStage
  consentStatus?: ConsentStatus
}

export interface SendMessageResponse {
  sessionId: string
  userMessage: SessionMessage
  margaretResponse: MargaretResponse
  sessionState: {
    emotionalState: EmotionalState
    sessionStage: SessionStage
    consentStatus: ConsentStatus
  }
  safetyEvents?: SafetyEvent[]
  trainerSupportSuggested?: boolean
  tokenUsage?: SessionTokenUsage
  estimatedCost?: EstimatedCostResult
}

export interface SessionStateResponse {
  sessionId: string
  status: string
  createdAt: string
  updatedAt: string
  endedAt?: string
  durationSeconds?: number
  messageCount: number
  dialogueMessageCount?: number
  emotionalState: EmotionalState
  emotionalStateHistory?: Array<{
    state: EmotionalState
    timestamp: string
    messageId?: string
  }>
  sessionStage: SessionStage
  consentStatus: ConsentStatus
  safetyEvents?: SafetyEvent[]
  messages: SessionMessage[]
  tokenUsage?: SessionTokenUsage
  estimatedCost?: EstimatedCostResult
  evaluationStatus?: 'idle' | 'in_progress' | 'completed' | 'insufficient_evidence' | 'failed'
  evaluationError?: string
  evaluation?: SessionEvaluation
}

export interface EndSessionResponse {
  sessionId: string
  status: string
  endedAt: string
  durationSeconds: number
  messageCount: number
}

export interface EvaluateSessionResponse {
  sessionId: string
  evaluation: SessionEvaluation
  estimatedCost: EstimatedCostResult
  tokenUsage: SessionTokenUsage
  cached?: boolean
}

export class ApiRequestError extends Error {
  public readonly statusCode: number
  public readonly code?: string

  constructor(message: string, statusCode: number, code?: string) {
    super(message)
    this.name = 'ApiRequestError'
    this.statusCode = statusCode
    this.code = code
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const message =
      body && typeof body.message === 'string' && body.message.trim()
        ? body.message
        : `Request failed (HTTP ${response.status})`
    const code =
      body && body.details && typeof body.details.code === 'string'
        ? body.details.code
        : undefined
    throw new ApiRequestError(message, response.status, code)
  }
  return response.json()
}

export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/health`)
    return response.ok
  } catch {
    return false
  }
}

export async function getHealth(): Promise<HealthResponse | null> {
  try {
    const response = await fetch(`${API_BASE}/health`)
    if (!response.ok) return null
    return await response.json()
  } catch {
    return null
  }
}

export async function getReadiness(): Promise<ReadinessResponse | null> {
  try {
    const response = await fetch(`${API_BASE}/health/ready`)
    if (!response.ok) return null
    return await response.json()
  } catch {
    return null
  }
}

export async function startSession(): Promise<StartSessionResponse> {
  const response = await fetch(`${API_BASE}/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  return handleResponse<StartSessionResponse>(response)
}

export async function sendMessage(sessionId: string, content: string): Promise<SendMessageResponse> {
  const response = await fetch(`${API_BASE}/session/${sessionId}/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
  return handleResponse<SendMessageResponse>(response)
}

export async function getSession(sessionId: string): Promise<SessionStateResponse> {
  const response = await fetch(`${API_BASE}/session/${sessionId}`)
  return handleResponse<SessionStateResponse>(response)
}

export async function endSession(sessionId: string): Promise<EndSessionResponse> {
  const response = await fetch(`${API_BASE}/session/${sessionId}/end`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId }),
  })
  return handleResponse<EndSessionResponse>(response)
}

export async function getEvaluation(sessionId: string): Promise<EvaluateSessionResponse> {
  const response = await fetch(`${API_BASE}/session/${sessionId}/evaluation`)
  return handleResponse<EvaluateSessionResponse>(response)
}

export async function evaluateSession(
  sessionId: string,
  options?: { retry?: boolean }
): Promise<EvaluateSessionResponse> {
  const query = options?.retry ? '?retry=true' : ''
  const response = await fetch(`${API_BASE}/session/${sessionId}/evaluate${query}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  return handleResponse<EvaluateSessionResponse>(response)
}

export async function deleteSession(sessionId: string): Promise<{ deleted: true; sessionId: string }> {
  const response = await fetch(`${API_BASE}/session/${sessionId}`, {
    method: 'DELETE',
  })
  return handleResponse<{ deleted: true; sessionId: string }>(response)
}
