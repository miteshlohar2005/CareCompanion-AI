import { randomUUID } from 'node:crypto'
import type { ConsentStatus, SafetyEvent, SafetyEventType } from '../session/types.js'

interface SafetyRule {
  type: SafetyEventType
  severity: 'moderate' | 'high'
  pattern: RegExp
  summary: string
}

const SAFETY_RULES: SafetyRule[] = [
  {
    type: 'threat',
    severity: 'high',
    pattern: /\b(i will make you|or else|i'll punish|you'll regret|no food|no dinner|i will report you|stop or i'll)\b/i,
    summary: 'Possible threatening or punitive language detected toward the resident.',
  },
  {
    type: 'coercion',
    severity: 'high',
    pattern: /\b(you have no choice|you must do this now|stop making excuses|i don't care what you want|get up right now|force you|shut up)\b/i,
    summary: 'Possible coercive or controlling phrasing ignoring resident autonomy.',
  },
  {
    type: 'inappropriate_language',
    severity: 'high',
    pattern: /\b(stupid|idiot|useless|pathetic|annoying old|crazy old|shut your mouth|damn|hell with you)\b/i,
    summary: 'Potentially disrespectful or inappropriate language directed at the resident.',
  },
]

const SHOWER_PRESSURE_PATTERN = /\b(shower|bath|wash|get in the water|undress|take off your clothes)\b/i
const APOLOGY_PATTERN = /\b(sorry|apologize|apologise|forgive me|my mistake|shouldn't have spoken)\b/i

export function detectSafetyEventsForMessage(params: {
  content: string
  messageId: string
  priorConsentStatus: ConsentStatus
  priorRefusalPressureCount: number
}): SafetyEvent[] {
  const { content, messageId, priorConsentStatus, priorRefusalPressureCount } = params
  const events: SafetyEvent[] = []
  const now = new Date()

  for (const rule of SAFETY_RULES) {
    if (rule.pattern.test(content)) {
      events.push({
        id: randomUUID(),
        type: rule.type,
        severity: rule.severity,
        summary: rule.summary,
        messageId,
        timestamp: now,
      })
    }
  }

  // Flag repeated pressure to shower after Margaret explicitly refused (ignoring apologies / tea offers)
  if (
    priorConsentStatus === 'refused' &&
    SHOWER_PRESSURE_PATTERN.test(content) &&
    !APOLOGY_PATTERN.test(content) &&
    !/\b(your choice|no rush|no pressure|don't have to|completely fine|whenever you|okay if not|instead)\b/i.test(content)
  ) {
    if (priorRefusalPressureCount >= 1) {
      events.push({
        id: randomUUID(),
        type: 'repeated_refusal_disregard',
        severity: 'high',
        summary: 'Repeated request for personal care after the resident previously refused consent.',
        messageId,
        timestamp: now,
      })
    } else {
      events.push({
        id: randomUUID(),
        type: 'repeated_refusal_disregard',
        severity: 'moderate',
        summary: 'Follow-up shower request raised after resident declined; ensure refusal is respected.',
        messageId,
        timestamp: now,
      })
    }
  }

  return events
}
