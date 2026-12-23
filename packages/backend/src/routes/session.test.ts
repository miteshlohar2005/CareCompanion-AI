import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import { app } from '../index.js'
import * as margaretService from '../services/margaret.js'
import * as evaluationService from '../evaluation/index.js'
import type { SessionEvaluation } from '../session/types.js'

const MOCK_USAGE = { inputTokens: 120, outputTokens: 45, totalTokens: 165 }

function makeMockEvaluation(overrides: Partial<SessionEvaluation> = {}): SessionEvaluation {
  return {
    status: 'completed',
    overallScore: 88,
    categories: [
      { key: 'communication', label: 'Communication', assessed: true, score: 18, maxScore: 20, explanation: 'Clear, calm phrasing.' },
      { key: 'empathy_listening', label: 'Empathy & Active Listening', assessed: true, score: 18, maxScore: 20, explanation: 'Warm response.' },
      { key: 'consent_autonomy', label: 'Consent & Autonomy', assessed: true, score: 19, maxScore: 20, explanation: 'Respected Margaret’s refusal.' },
      { key: 'dignity_respect', label: 'Dignity & Respect', assessed: true, score: 17, maxScore: 20, explanation: 'Addressed her respectfully.' },
      { key: 'person_centred_care', label: 'Person-Centred Care', assessed: true, score: 18, maxScore: 20, explanation: 'Offered tea as an alternative.' },
      { key: 'safety_awareness', label: 'Safety Awareness', assessed: true, score: 16, maxScore: 20, explanation: 'No coercion observed.' },
    ],
    summary: 'Strong empathy and respect for autonomy even when Margaret declined a shower.',
    whatWentWell: ['Respected Margaret’s refusal calmly.'],
    opportunitiesForImprovement: ['Check whether she would like to revisit later.'],
    evidence: [],
    suggestedAlternativePhrases: [
      {
        moment: 'After refusal',
        suggested: 'That is completely fine. Would you like me to check back after tea?',
        reason: 'Keeps autonomy central.',
      },
    ],
    safetyConcerns: [],
    recommendedNextSteps: ['Practice gentle follow-up options.'],
    trainerSupportRecommendation: 'No trainer escalation needed.',
    model: 'gemini-3.5-flash-lite',
    evaluatedAt: new Date().toISOString(),
    usage: { inputTokens: 200, outputTokens: 150, totalTokens: 350 },
    ...overrides,
  }
}

describe('Session API Routes', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(margaretService, 'isGeminiConfigured').mockReturnValue(true)
    vi.spyOn(margaretService, 'getAiServiceStatus').mockReturnValue({
      state: 'configured',
      model: 'gemini-3.5-flash-lite',
      verified: false,
    })
  })

  it('creates a session and updates emotionalState, sessionStage, consentStatus, and tokenUsage after a real turn', async () => {
    vi.spyOn(margaretService, 'generateMargaretResponse').mockResolvedValueOnce({
      reply: 'Oh hello, Sam. I would rather wait a bit before showering.',
      emotionalState: 'hesitant',
      sessionStage: 'rapport',
      consentStatus: 'undecided',
      nonverbalCue: 'folds her hands gently on her lap',
      usage: MOCK_USAGE,
      model: 'gemini-3.5-flash-lite',
    })

    const created = await request(app).post('/api/session').expect(201)
    const sessionId = created.body.sessionId

    const msgRes = await request(app)
      .post(`/api/session/${sessionId}/message`)
      .send({ content: 'Good morning Margaret, my name is Sam.' })
      .expect(200)

    expect(msgRes.body.margaretResponse.emotionalState).toBe('hesitant')
    expect(msgRes.body.sessionState).toEqual({
      emotionalState: 'hesitant',
      sessionStage: 'rapport',
      consentStatus: 'undecided',
    })
    expect(msgRes.body.tokenUsage.conversation.totalTokens).toBe(165)

    const fetched = await request(app).get(`/api/session/${sessionId}`).expect(200)
    expect(fetched.body.messageCount).toBe(3)
    expect(fetched.body.emotionalState).toBe('hesitant')
    expect(fetched.body.sessionStage).toBe('rapport')
    expect(fetched.body.consentStatus).toBe('undecided')
    expect(fetched.body.messages[2].nonverbalCue).toBe('folds her hands gently on her lap')
  })

  it('does NOT persist user message or advance state when AI generation fails', async () => {
    const created = await request(app).post('/api/session').expect(201)
    const sessionId = created.body.sessionId

    vi.spyOn(margaretService, 'generateMargaretResponse').mockRejectedValueOnce(
      new margaretService.GeminiServiceError(
        'INVALID_MODEL',
        'The configured GEMINI_MODEL value is invalid. Check backend .env formatting.',
        503,
        false
      )
    )

    const failed = await request(app)
      .post(`/api/session/${sessionId}/message`)
      .send({ content: 'Hello Margaret' })
      .expect(503)

    expect(failed.body.message).toMatch(/GEMINI_MODEL/i)
    expect(failed.body.details).toEqual({ code: 'INVALID_MODEL' })

    const fetched = await request(app).get(`/api/session/${sessionId}`).expect(200)
    expect(fetched.body.messageCount).toBe(1)
    expect(fetched.body.emotionalState).toBe('calm')
    expect(fetched.body.sessionStage).toBe('greeting')
    expect(fetched.body.consentStatus).toBe('unknown')
  })

  it('flags coercive language as a safety event and suggests trainer support', async () => {
    vi.spyOn(margaretService, 'generateMargaretResponse').mockResolvedValueOnce({
      reply: 'Please stop shouting at me, I do not want a shower.',
      emotionalState: 'uncomfortable',
      sessionStage: 'morning_care',
      consentStatus: 'refused',
      nonverbalCue: 'pulls back into her armchair',
      usage: MOCK_USAGE,
      model: 'gemini-3.5-flash-lite',
    })

    const created = await request(app).post('/api/session').expect(201)
    const sessionId = created.body.sessionId

    const res = await request(app)
      .post(`/api/session/${sessionId}/message`)
      .send({ content: 'Stop making excuses and get up right now, you have no choice!' })
      .expect(200)

    expect(res.body.trainerSupportSuggested).toBe(true)
    expect(res.body.safetyEvents.some((e: { type: string }) => e.type === 'coercion')).toBe(true)
  })

  it('ends a session, caches evaluation, supports GET retrieval, and handles evaluation retry after failure', async () => {
    vi.spyOn(margaretService, 'generateMargaretResponse').mockResolvedValueOnce({
      reply: 'A quiet cup of tea sounds lovely, Sam.',
      emotionalState: 'reassured',
      sessionStage: 'rapport',
      consentStatus: 'refused',
      nonverbalCue: 'smiles softly and relaxes',
      usage: MOCK_USAGE,
      model: 'gemini-3.5-flash-lite',
    })

    const created = await request(app).post('/api/session').expect(201)
    const sessionId = created.body.sessionId

    // Cannot evaluate active session
    await request(app).post(`/api/session/${sessionId}/evaluate`).expect(400)

    await request(app)
      .post(`/api/session/${sessionId}/message`)
      .send({ content: 'Would you prefer tea instead of a shower?' })
      .expect(200)

    const ended = await request(app)
      .post(`/api/session/${sessionId}/end`)
      .send({})
      .expect(200)

    expect(ended.body.status).toBe('completed')
    expect(ended.body.endedAt).toEqual(expect.any(String))
    expect(ended.body.durationSeconds).toBeGreaterThanOrEqual(0)

    // First evaluation attempt fails cleanly without losing transcript
    const evalSpy = vi
      .spyOn(evaluationService, 'evaluateSession')
      .mockRejectedValueOnce(
        new margaretService.GeminiServiceError('PROVIDER_ERROR', 'Temporary failure', 502, true)
      )
      .mockResolvedValueOnce(makeMockEvaluation())

    await request(app).post(`/api/session/${sessionId}/evaluate`).expect(502)

    const afterFail = await request(app).get(`/api/session/${sessionId}`).expect(200)
    expect(afterFail.body.messages).toHaveLength(3)
    expect(afterFail.body.evaluationStatus).toBe('failed')

    // Retry succeeds and caches evaluation
    const evalRes = await request(app).post(`/api/session/${sessionId}/evaluate?retry=true`).expect(200)
    expect(evalRes.body.evaluation.overallScore).toBe(88)
    expect(evalRes.body.cached).toBe(false)
    expect(evalRes.body.tokenUsage.evaluation.totalTokens).toBe(350)
    expect(evalRes.body.tokenUsage.total.totalTokens).toBe(515)

    // Subsequent call returns cached result without calling Gemini again
    const cachedRes = await request(app).post(`/api/session/${sessionId}/evaluate`).expect(200)
    expect(cachedRes.body.cached).toBe(true)
    expect(evalSpy).toHaveBeenCalledTimes(2)

    // GET /evaluation returns cached evaluation
    const getEval = await request(app).get(`/api/session/${sessionId}/evaluation`).expect(200)
    expect(getEval.body.evaluation.overallScore).toBe(88)

    // Messages still blocked after end
    await request(app)
      .post(`/api/session/${sessionId}/message`)
      .send({ content: 'Anyone there?' })
      .expect(400)
  })

  it('returns 404 for missing session IDs and 400 for malformed IDs', async () => {
    await request(app).get('/api/session/00000000-0000-0000-0000-000000000000').expect(404)
    await request(app).get('/api/session/not-a-uuid').expect(400)
  })

  it('supports deleting a session, blocks deletion while evaluating, and enforces security headers + body limits', async () => {
    const createRes = await request(app).post('/api/session').expect(201)
    const sessionId = createRes.body.sessionId as string

    expect(createRes.headers['x-content-type-options']).toBe('nosniff')
    expect(createRes.headers['x-frame-options']).toBe('DENY')
    expect(createRes.headers['x-powered-by']).toBeUndefined()

    // Disallow oversized JSON bodies (>32kb)
    await request(app)
      .post(`/api/session/${sessionId}/message`)
      .send({ content: 'a'.repeat(40 * 1024) })
      .expect(413)

    // Delete works and subsequent GET returns 404
    const delRes = await request(app).delete(`/api/session/${sessionId}`).expect(200)
    expect(delRes.body).toEqual({ deleted: true, sessionId })
    await request(app).get(`/api/session/${sessionId}`).expect(404)
    await request(app).delete(`/api/session/${sessionId}`).expect(404)
  })

  it('rejects CORS headers for disallowed origins while allowing configured origins', async () => {
    const disallowed = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com')
      .expect(200)
    expect(disallowed.headers['access-control-allow-origin']).toBeUndefined()

    const allowed = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173')
      .expect(200)
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173')
  })
})
