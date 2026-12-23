import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from '@/App'

function mockJsonResponse(body: unknown, ok = true, status = 200) {
  return Promise.resolve({
    ok,
    status,
    json: () => Promise.resolve(body),
  } as Response)
}

function makeMockEvaluation() {
  return {
    status: 'completed' as const,
    overallScore: 88,
    categories: [
      { key: 'communication' as const, label: 'Communication', assessed: true, score: 18, maxScore: 20, explanation: 'Warm, plain language.' },
      { key: 'empathy_listening' as const, label: 'Empathy & Active Listening', assessed: true, score: 18, maxScore: 20, explanation: 'Attentive listening.' },
      { key: 'consent_autonomy' as const, label: 'Consent & Autonomy', assessed: true, score: 19, maxScore: 20, explanation: 'Respected refusal.' },
      { key: 'dignity_respect' as const, label: 'Dignity & Respect', assessed: true, score: 17, maxScore: 20, explanation: 'Maintained respect.' },
      { key: 'person_centred_care' as const, label: 'Person-Centred Care', assessed: true, score: 18, maxScore: 20, explanation: 'Offered tea instead.' },
      { key: 'safety_awareness' as const, label: 'Safety Awareness', assessed: true, score: 16, maxScore: 20, explanation: 'No coercion observed.' },
    ],
    summary: "Strong empathy and respect for Margaret's autonomy.",
    whatWentWell: ['Used warm, reassuring language', "Respected Margaret's refusal"],
    opportunitiesForImprovement: ['Could offer a follow-up time later in the morning'],
    evidence: [
      { messageId: 'u-1', category: 'consent_autonomy' as const, excerpt: 'would you like tea?', explanation: 'Offered a meaningful choice.' },
    ],
    suggestedAlternativePhrases: [
      { moment: 'After greeting', suggested: 'Would you prefer tea or a quiet rest?', reason: 'Supports autonomy.' },
    ],
    safetyConcerns: [],
    recommendedNextSteps: ['Practice gentle check-backs later in the shift.'],
    trainerSupportRecommendation: 'No trainer escalation indicated.',
    model: 'gemini-3.5-flash-lite',
    evaluatedAt: new Date().toISOString(),
    usage: { inputTokens: 300, outputTokens: 200, totalTokens: 500 },
  }
}

describe('CareCompanion Studio Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.HTMLElement.prototype.scrollIntoView = vi.fn()
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
  })

  it('renders editorial WelcomePage with Margaret room scene, learning objectives, and privacy disclaimer', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    )

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Every conversation is an opportunity to care/i,
      })
    ).toBeInTheDocument()
    expect(screen.getByText(/Scenario 01 · Morning Care/i)).toBeInTheDocument()
    expect(screen.getByText('Meet Margaret')).toBeInTheDocument()
    expect(screen.getByText(/8–12 min \(estimated\)/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Begin Training/i })).toBeInTheDocument()
    expect(
      screen.getByRole('img', {
        name: /Illustrated scene of Margaret, 82 years old, sitting comfortably in a sunlit residential care room/i,
      })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/browser-based speech recognition may transmit audio to external speech services/i)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/does not guarantee that all audio is processed locally/i)
    ).toBeInTheDocument()
    expect(screen.queryByText(/official Gemini Education/i)).not.toBeInTheDocument()
  })

  it('renders SimulationPage offline state cleanly and opens trainer support modal', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/simulation']}>
        <App />
      </MemoryRouter>
    )

    expect((await screen.findAllByText(/Backend Offline/i)).length).toBeGreaterThanOrEqual(1)

    const autoScrollBtn = screen.getByRole('button', { name: /Auto-scroll: On/i })
    await user.click(autoScrollBtn)
    expect(autoScrollBtn).toHaveAttribute('aria-pressed', 'false')

    const trainerBtn = screen.getByRole('button', { name: /Trainer support/i })
    await user.click(trainerBtn)
    expect(screen.getByRole('dialog', { name: /Trainer Support/i })).toBeInTheDocument()
  })

  it('keeps messages and stage unchanged on failed AI call, then updates live state on success', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn((url: string) => {
      if (url === '/api/health/ready') {
        return mockJsonResponse({
          status: 'ready',
          timestamp: new Date().toISOString(),
          checks: {
            database: 'not_configured',
            ai_service: 'configured',
            ai_verified: false,
            speech_service: 'not_configured',
          },
        })
      }
      if (url === '/api/session') {
        return mockJsonResponse({
          sessionId: '11111111-1111-1111-1111-111111111111',
          initialMessage: {
            id: 'init-1',
            role: 'system',
            content: 'Introduce yourself warmly.',
            timestamp: new Date().toISOString(),
          },
          createdAt: new Date().toISOString(),
          status: 'active',
          aiStatus: 'configured',
          emotionalState: 'calm',
          sessionStage: 'greeting',
          consentStatus: 'unknown',
        })
      }
      if (url.endsWith('/message')) {
        if (fetchMock.mock.calls.filter((c) => String(c[0]).endsWith('/message')).length === 1) {
          return mockJsonResponse(
            {
              status: 'error',
              message: 'The configured GEMINI_MODEL value is invalid.',
              details: { code: 'INVALID_MODEL' },
            },
            false,
            503
          )
        }
        return mockJsonResponse({
          sessionId: '11111111-1111-1111-1111-111111111111',
          userMessage: {
            id: 'u-1',
            role: 'user',
            content: 'Good morning Margaret',
            timestamp: new Date().toISOString(),
          },
          margaretResponse: {
            id: 'r-1',
            reply: 'Oh, good morning dear.',
            emotionalState: 'reassured',
            sessionStage: 'rapport',
            consentStatus: 'undecided',
            nonverbalCue: 'smiles softly and relaxes',
            timestamp: new Date().toISOString(),
          },
          sessionState: {
            emotionalState: 'reassured',
            sessionStage: 'rapport',
            consentStatus: 'undecided',
          },
        })
      }
      return mockJsonResponse({}, false, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/simulation']}>
        <App />
      </MemoryRouter>
    )

    expect(await screen.findByText(/AI Configured \(unverified\)/i)).toBeInTheDocument()

    const input = screen.getByLabelText(/Message Margaret/i)
    await user.type(input, 'Good morning Margaret')
    await user.click(screen.getByRole('button', { name: /Send message/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/GEMINI_MODEL/i)
    expect(input).toHaveValue('Good morning Margaret')
    expect(screen.getByText(/1 entry/i)).toBeInTheDocument()
    expect(screen.getByText(/AI Unavailable/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Send message/i }))
    await waitFor(() => {
      expect(screen.getByText(/AI Connected \(verified\)/i)).toBeInTheDocument()
    })
    expect(screen.getAllByText(/Oh, good morning dear\./i).length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('reassured')).toBeInTheDocument()
    expect(screen.getByText('Undecided')).toBeInTheDocument()
    expect(screen.getByText(/3 entries/i)).toBeInTheDocument()
  })

  it('renders editorial FeedbackPage reflection template with honest empty state and all required sections', () => {
    render(
      <MemoryRouter initialEntries={['/feedback']}>
        <App />
      </MemoryRouter>
    )

    const h1s = screen.getAllByRole('heading', { level: 1 })
    expect(h1s).toHaveLength(1)
    expect(h1s[0]).toHaveTextContent(/Training Reflection/i)

    expect(screen.getByRole('heading', { name: 'Communication' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Consent' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Dignity' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /What went well/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Opportunities for improvement/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Suggested alternative phrases/i })).toBeInTheDocument()
    expect(screen.getByText(/Awaiting completed session/i)).toBeInTheDocument()
    expect(screen.getByText(/Session duration/i)).toBeInTheDocument()
    expect(screen.getByText(/Estimated session cost/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Download report/i })).toBeDisabled()
    expect(screen.getAllByRole('button', { name: /Practice again/i }).length).toBeGreaterThanOrEqual(1)
  })

  it('runs end-to-end EndSessionModal -> automatic AI evaluation -> Reflection report -> PDF download -> Practice again', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm')
    let sessionCounter = 0

    const session1Id = '11111111-1111-1111-1111-111111111111'
    const session2Id = '22222222-2222-2222-2222-222222222222'

    // Mock URL object helpers for PDF download check
    const origCreateObjectURL = URL.createObjectURL
    const origRevokeObjectURL = URL.revokeObjectURL
    URL.createObjectURL = vi.fn(() => 'blob:mock-pdf')
    URL.revokeObjectURL = vi.fn()

    const fetchMock = vi.fn((url: string) => {
      if (url === '/api/health/ready') {
        return mockJsonResponse({
          status: 'ready',
          timestamp: new Date().toISOString(),
          checks: { database: 'not_configured', ai_service: 'configured', ai_verified: false, speech_service: 'not_configured' },
        })
      }
      if (url === '/api/session') {
        sessionCounter += 1
        const sid = sessionCounter === 1 ? session1Id : session2Id
        return mockJsonResponse({
          sessionId: sid,
          initialMessage: { id: `init-${sessionCounter}`, role: 'system', content: 'Introduce yourself warmly.', timestamp: new Date().toISOString() },
          createdAt: new Date().toISOString(),
          status: 'active',
          aiStatus: 'configured',
          emotionalState: 'calm',
          sessionStage: 'greeting',
          consentStatus: 'unknown',
        })
      }
      if (url === `/api/session/${session1Id}/message`) {
        return mockJsonResponse({
          sessionId: session1Id,
          userMessage: { id: 'u-1', role: 'user', content: 'Hello Margaret, would you like tea?', timestamp: new Date().toISOString() },
          margaretResponse: {
            id: 'r-1',
            reply: 'Yes please, tea would be lovely.',
            emotionalState: 'reassured',
            sessionStage: 'rapport',
            consentStatus: 'refused',
            nonverbalCue: 'smiles warmly',
            timestamp: new Date().toISOString(),
          },
          sessionState: { emotionalState: 'reassured', sessionStage: 'rapport', consentStatus: 'refused' },
        })
      }
      if (url === `/api/session/${session1Id}/end`) {
        return mockJsonResponse({ sessionId: session1Id, status: 'completed', endedAt: new Date().toISOString(), durationSeconds: 75, messageCount: 3 })
      }
      if (url === `/api/session/${session1Id}`) {
        return mockJsonResponse({
          sessionId: session1Id,
          status: 'completed',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          endedAt: new Date().toISOString(),
          durationSeconds: 75,
          messageCount: 3,
          dialogueMessageCount: 2,
          emotionalState: 'reassured',
          sessionStage: 'rapport',
          consentStatus: 'refused',
          tokenUsage: {
            model: 'gemini-3.5-flash-lite',
            conversation: { inputTokens: 100, outputTokens: 50, totalTokens: 150 },
            evaluation: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
            total: { inputTokens: 100, outputTokens: 50, totalTokens: 150 },
          },
          estimatedCost: { amountUsd: null, currency: 'USD', isEstimate: true, status: 'unavailable', note: 'Not configured' },
          messages: [
            { id: 'init-1', role: 'system', content: 'Introduce yourself warmly.', timestamp: new Date().toISOString() },
            { id: 'u-1', role: 'user', content: 'Hello Margaret, would you like tea?', timestamp: new Date().toISOString() },
            { id: 'r-1', role: 'resident', content: 'Yes please, tea would be lovely.', timestamp: new Date().toISOString(), nonverbalCue: 'smiles warmly' },
          ],
        })
      }
      if (url === `/api/session/${session1Id}/evaluate`) {
        return mockJsonResponse({
          sessionId: session1Id,
          evaluation: makeMockEvaluation(),
          estimatedCost: { amountUsd: null, currency: 'USD', isEstimate: true, status: 'unavailable', note: 'Not configured' },
          tokenUsage: {
            model: 'gemini-3.5-flash-lite',
            conversation: { inputTokens: 100, outputTokens: 50, totalTokens: 150 },
            evaluation: { inputTokens: 300, outputTokens: 200, totalTokens: 500 },
            total: { inputTokens: 400, outputTokens: 250, totalTokens: 650 },
          },
          cached: false,
        })
      }
      return mockJsonResponse({ status: 'error', message: 'Not found' }, false, 404)
    })
    vi.stubGlobal('fetch', fetchMock)

    render(
      <MemoryRouter initialEntries={['/simulation']}>
        <App />
      </MemoryRouter>
    )

    expect(await screen.findByText(/AI Configured \(unverified\)/i)).toBeInTheDocument()

    await user.type(screen.getByLabelText(/Message Margaret/i), 'Hello Margaret, would you like tea?')
    await user.click(screen.getByRole('button', { name: /Send message/i }))
    expect(await screen.findByText(/AI Connected \(verified\)/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /End Session/i }))
    expect(confirmSpy).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: /End this session\?/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Continue session/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /End this session\?/i })).not.toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: /End Session/i }))
    const confirmDialog = await screen.findByRole('dialog', { name: /End this session\?/i })
    await user.click(within(confirmDialog).getByRole('button', { name: /End session/i }))

    expect(await screen.findByText('Session evaluated')).toBeInTheDocument()
    expect(screen.getByText('88')).toBeInTheDocument()
    expect(screen.getByText('01:15')).toBeInTheDocument()
    expect(screen.getByText('Reassured')).toBeInTheDocument()
    expect(screen.getByText('Refused')).toBeInTheDocument()
    expect(screen.getByText('Cost unavailable')).toBeInTheDocument()
    expect(screen.getByText('Empathy & Active Listening')).toBeInTheDocument()
    expect(screen.getByText('Person-Centred Care')).toBeInTheDocument()
    expect(screen.getByText('Safety Awareness')).toBeInTheDocument()
    expect(screen.getByText(/650 total/i)).toBeInTheDocument()

    const downloadBtn = screen.getByRole('button', { name: /Download report/i })
    expect(downloadBtn).toBeEnabled()
    await user.click(downloadBtn)
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1)

    await user.click(screen.getAllByRole('button', { name: /Practice again/i })[0])
    expect(await screen.findByText(/AI Configured \(unverified\)/i)).toBeInTheDocument()
    expect(screen.queryByText(/Yes please, tea would be lovely\./i)).not.toBeInTheDocument()
    expect(sessionCounter).toBe(2)

    URL.createObjectURL = origCreateObjectURL
    URL.revokeObjectURL = origRevokeObjectURL
  })

  it('preserves transcript and supports Retry evaluation when evaluation fails', async () => {
    const user = userEvent.setup()
    const sid = '55555555-5555-5555-5555-555555555555'
    let evalCalls = 0

    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url === `/api/session/${sid}`) {
          return mockJsonResponse({
            sessionId: sid,
            status: 'completed',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            endedAt: new Date().toISOString(),
            durationSeconds: 40,
            messageCount: 3,
            dialogueMessageCount: 2,
            emotionalState: 'calm',
            sessionStage: 'rapport',
            consentStatus: 'unknown',
            messages: [
              { id: 'i1', role: 'system', content: 'Intro', timestamp: new Date().toISOString() },
              { id: 'u1', role: 'user', content: 'Hello Margaret', timestamp: new Date().toISOString() },
              { id: 'r1', role: 'resident', content: 'Hello dear', timestamp: new Date().toISOString() },
            ],
          })
        }
        if (url.startsWith(`/api/session/${sid}/evaluate`)) {
          evalCalls += 1
          if (evalCalls === 1) {
            return mockJsonResponse({ status: 'error', message: 'Temporary evaluation error.' }, false, 502)
          }
          return mockJsonResponse({
            sessionId: sid,
            evaluation: makeMockEvaluation(),
            estimatedCost: { amountUsd: null, currency: 'USD', isEstimate: true, status: 'unavailable', note: 'Not configured' },
            tokenUsage: {
              model: 'gemini-3.5-flash-lite',
              conversation: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
              evaluation: { inputTokens: 300, outputTokens: 200, totalTokens: 500 },
              total: { inputTokens: 300, outputTokens: 200, totalTokens: 500 },
            },
          })
        }
        return mockJsonResponse({}, false, 404)
      })
    )

    render(
      <MemoryRouter initialEntries={[`/feedback?sessionId=${sid}`]}>
        <App />
      </MemoryRouter>
    )

    expect(await screen.findByText(/Temporary evaluation error\./i)).toBeInTheDocument()
    // Saved transcript remains accessible even when evaluation fails
    expect(screen.getByText(/View saved conversation \(2 turns\)/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Retry evaluation/i }))
    expect(await screen.findByText('Session evaluated')).toBeInTheDocument()
    expect(screen.getByText('88')).toBeInTheDocument()
  })

  it('handles missing and expired sessions gracefully on Reflection page', async () => {
    const expiredId = '33333333-3333-3333-3333-333333333333'
    const missingId = '44444444-4444-4444-4444-444444444444'

    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url === `/api/session/${expiredId}`) {
          return mockJsonResponse({
            sessionId: expiredId,
            status: 'expired',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            durationSeconds: 120,
            messageCount: 1,
            dialogueMessageCount: 0,
            emotionalState: 'calm',
            sessionStage: 'greeting',
            consentStatus: 'unknown',
            messages: [
              { id: 'init-exp', role: 'system', content: 'Intro', timestamp: new Date().toISOString() },
            ],
          })
        }
        return mockJsonResponse({ status: 'error', message: 'Session not found' }, false, 404)
      })
    )

    const { unmount } = render(
      <MemoryRouter initialEntries={[`/feedback?sessionId=${expiredId}`]}>
        <App />
      </MemoryRouter>
    )
    expect(await screen.findByText('Session expired')).toBeInTheDocument()
    expect(screen.getByText('Expired')).toBeInTheDocument()
    expect(screen.getByText('02:00')).toBeInTheDocument()
    unmount()

    render(
      <MemoryRouter initialEntries={[`/feedback?sessionId=${missingId}`]}>
        <App />
      </MemoryRouter>
    )
    expect(await screen.findByText(/Session not found/i)).toBeInTheDocument()
    expect(screen.getByText(/We could not find a record for this session\./i)).toBeInTheDocument()
  })
})
