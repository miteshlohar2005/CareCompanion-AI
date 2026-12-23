import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import { app } from '../index.js'
import * as margaretService from '../services/margaret.js'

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

  it('creates a session and updates emotionalState, sessionStage, and consentStatus after a real turn', async () => {
    vi.spyOn(margaretService, 'generateMargaretResponse').mockResolvedValueOnce({
      reply: 'Oh hello, Sam. I would rather wait a bit before showering.',
      emotionalState: 'hesitant',
      sessionStage: 'rapport',
      consentStatus: 'undecided',
      nonverbalCue: 'folds her hands gently on her lap',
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
    expect(fetched.body.messageCount).toBe(1) // Only the initial system message remains
    expect(fetched.body.emotionalState).toBe('calm')
    expect(fetched.body.sessionStage).toBe('greeting')
    expect(fetched.body.consentStatus).toBe('unknown')
  })

  it('ends a session with an empty request body, persists duration and transcript, and blocks subsequent messages', async () => {
    vi.spyOn(margaretService, 'generateMargaretResponse').mockResolvedValueOnce({
      reply: 'A quiet cup of tea sounds lovely, Sam.',
      emotionalState: 'reassured',
      sessionStage: 'rapport',
      consentStatus: 'refused',
      nonverbalCue: 'smiles softly and relaxes',
    })

    const created = await request(app).post('/api/session').expect(201)
    const sessionId = created.body.sessionId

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

    // Completing again is idempotent and preserves duration/endedAt
    const endedAgain = await request(app)
      .post(`/api/session/${sessionId}/end`)
      .send({})
      .expect(200)
    expect(endedAgain.body.endedAt).toBe(ended.body.endedAt)
    expect(endedAgain.body.durationSeconds).toBe(ended.body.durationSeconds)

    const fetched = await request(app).get(`/api/session/${sessionId}`).expect(200)
    expect(fetched.body.status).toBe('completed')
    expect(fetched.body.endedAt).toBe(ended.body.endedAt)
    expect(fetched.body.durationSeconds).toBe(ended.body.durationSeconds)
    expect(fetched.body.messageCount).toBe(3)
    expect(fetched.body.dialogueMessageCount).toBe(2)
    expect(fetched.body.emotionalState).toBe('reassured')
    expect(fetched.body.consentStatus).toBe('refused')
    expect(fetched.body.messages).toHaveLength(3)

    await request(app)
      .post(`/api/session/${sessionId}/message`)
      .send({ content: 'Anyone there?' })
      .expect(400)
  })

  it('returns 404 for missing session IDs and 400 for malformed IDs', async () => {
    await request(app).get('/api/session/00000000-0000-0000-0000-000000000000').expect(404)
    await request(app).get('/api/session/not-a-uuid').expect(400)
  })
})
