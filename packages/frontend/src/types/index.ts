export type SessionState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'ended'

export type ResidentAvatarState =
  | 'idle'
  | 'listening'
  | 'speaking'
  | 'hesitant'
  | 'reassured'
  | 'uncomfortable'

export type MessageRole = 'system' | 'user' | 'assistant' | 'resident'

export interface Message {
  id: string
  role: MessageRole
  content: string
  timestamp: Date
  isFinal?: boolean
}

export interface ResidentProfile {
  name: string
  age: number
  condition: string
  scenario: string
  avatar: string
}

export interface SessionConfig {
  resident: ResidentProfile
  learningObjectives: LearningObjective[]
}

export interface LearningObjective {
  id: string
  title: string
  description: string
  icon: string
}

export interface FeedbackAssessment {
  communication: AssessmentScore
  consent: AssessmentScore
  dignity: AssessmentScore
  strengths: string[]
  areasForImprovement: string[]
  suggestedPhrases: SuggestedPhrase[]
  sessionDuration: number
  estimatedCost: number
}

export interface AssessmentScore {
  score: number
  maxScore: number
  level: 'excellent' | 'good' | 'developing' | 'needs-improvement'
  feedback: string
}

export interface SuggestedPhrase {
  original: string
  suggested: string
  reason: string
}

export interface TrainerSupportData {
  isOpen: boolean
  message: string
}

export type VoiceWaveformState = 'idle' | 'listening' | 'thinking' | 'speaking'

// Phase 2 types
export type EmotionalState = 'calm' | 'hesitant' | 'reassured' | 'uncomfortable'
export type SessionStage = 'greeting' | 'rapport' | 'morning_care' | 'wrap_up'
export type ConsentStatus = 'unknown' | 'undecided' | 'granted' | 'refused'

// Phase 3 types
export type VoiceConversationState =
  | 'idle'
  | 'requesting_permission'
  | 'listening'
  | 'transcribing'
  | 'thinking'
  | 'speaking'
  | 'muted'
  | 'error'
  | 'session_ended'

export type VoiceAnimationState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'calm'
  | 'hesitant'
  | 'reassured'
  | 'uncomfortable'