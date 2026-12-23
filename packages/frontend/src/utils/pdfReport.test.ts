import { describe, it, expect } from 'vitest'
import { buildTrainingReportPdfBytes } from './pdfReport'
import type { SessionStateResponse } from '@/services/api'

describe('PDF Report Generator', () => {
  it('generates a valid multi-page PDF with CareCompanion Studio branding and escaped content', () => {
    const longParagraph = Array.from(
      { length: 28 },
      () => 'Margaret responded warmly when given patience, choices (tea or quiet rest), and respect.'
    ).join(' ')

    const mockSession: SessionStateResponse = {
      sessionId: '11111111-1111-1111-1111-111111111111',
      status: 'completed',
      createdAt: '2026-12-23T10:00:00.000Z',
      updatedAt: '2026-12-23T10:02:00.000Z',
      endedAt: '2026-12-23T10:02:00.000Z',
      durationSeconds: 120,
      messageCount: 5,
      dialogueMessageCount: 4,
      emotionalState: 'reassured',
      sessionStage: 'wrap_up',
      consentStatus: 'refused',
      messages: [],
      tokenUsage: {
        model: 'gemini-3.5-flash-lite',
        conversation: { inputTokens: 100, outputTokens: 50, totalTokens: 150 },
        evaluation: { inputTokens: 300, outputTokens: 200, totalTokens: 500 },
        total: { inputTokens: 400, outputTokens: 250, totalTokens: 650 },
      },
      estimatedCost: {
        amountUsd: null,
        currency: 'USD',
        isEstimate: true,
        status: 'unavailable',
        note: 'Pricing not configured.',
      },
      evaluation: {
        status: 'completed',
        overallScore: 90,
        categories: [
          { key: 'communication', label: 'Communication', assessed: true, score: 18, maxScore: 20, explanation: longParagraph },
          { key: 'empathy_listening', label: 'Empathy & Active Listening', assessed: true, score: 18, maxScore: 20, explanation: 'Empathetic tone.' },
          { key: 'consent_autonomy', label: 'Consent & Autonomy', assessed: true, score: 19, maxScore: 20, explanation: 'Honored refusal.' },
          { key: 'dignity_respect', label: 'Dignity & Respect', assessed: false, score: null, maxScore: 20, explanation: 'Insufficient evidence.' },
          { key: 'person_centred_care', label: 'Person-Centred Care', assessed: true, score: 18, maxScore: 20, explanation: 'Offered alternatives.' },
          { key: 'safety_awareness', label: 'Safety Awareness', assessed: true, score: 17, maxScore: 20, explanation: 'Safe interaction.' },
        ],
        summary: 'Strong, compassionate communication respecting autonomy.',
        whatWentWell: ['Warm greeting and patience'],
        opportunitiesForImprovement: ['Check back later gently'],
        evidence: [{ messageId: 'm1', category: 'consent_autonomy', excerpt: 'That is your choice', explanation: 'Honored autonomy' }],
        suggestedAlternativePhrases: [{ moment: 'Morning care', suggested: 'Would you like tea instead?', reason: 'Offers choice' }],
        safetyConcerns: [],
        recommendedNextSteps: ['Continue practicing'],
        trainerSupportRecommendation: 'No escalation needed.',
        model: 'gemini-3.5-flash-lite',
        evaluatedAt: '2026-12-23T10:02:05.000Z',
        usage: { inputTokens: 300, outputTokens: 200, totalTokens: 500 },
      },
    }

    const bytes = buildTrainingReportPdfBytes(mockSession)
    const pdfText = new TextDecoder().decode(bytes)

    expect(pdfText.startsWith('%PDF-1.4\n')).toBe(true)
    expect(pdfText.trimEnd().endsWith('%%EOF')).toBe(true)
    expect(pdfText).toContain('CareCompanion Studio')
    expect(pdfText).toContain('Overall Score: 90 / 100')
    expect(pdfText).toContain('Not assessed')
    expect(pdfText).toContain('Cost unavailable')
    expect(pdfText).toContain('Educational Simulation Disclaimer'.toUpperCase())
    expect(pdfText).toContain('Page 2 of 2')
    expect(pdfText).toContain('xref')
  })
})
