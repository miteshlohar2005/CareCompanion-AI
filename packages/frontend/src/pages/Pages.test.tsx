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

    // Failure shows actionable error, retains draft text, and does not advance entry count
    expect(await screen.findByRole('alert')).toHaveTextContent(/GEMINI_MODEL/i)
    expect(input).toHaveValue('Good morning Margaret')
    expect(screen.getByText(/1 entry/i)).toBeInTheDocument()
    expect(screen.getByText(/AI Unavailable/i)).toBeInTheDocument()

    // Retry succeeds and updates verified AI status, emotion, consent, and transcript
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

  it('uses custom EndSessionModal, displays completed session metadata on Reflection page, and starts fresh on Practice again', async () => {
    const user = userEvent.setup()
    const confirmSpy = vi.spyOn(window, 'confirm')
    let sessionCounter = 0

    const session1Id = '11111111-1111-1111-1111-111111111111'
    const session2Id = '22222222-2222-2222-2222-222222222222'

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
        sessionCounter += 1
        const sid = sessionCounter === 1 ? session1Id : session2Id
        return mockJsonResponse({
          sessionId: sid,
          initialMessage: {
            id: `init-${sessionCounter}`,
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
      if (url === `/api/session/${session1Id}/message`) {
        return mockJsonResponse({
          sessionId: session1Id,
          userMessage: {
            id: 'u-1',
            role: 'user',
            content: 'Hello Margaret, would you like tea?',
            timestamp: new Date().toISOString(),
          },
          margaretResponse: {
            id: 'r-1',
            reply: 'Yes please, tea would be lovely.',
            emotionalState: 'reassured',
            sessionStage: 'rapport',
            consentStatus: 'refused',
            nonverbalCue: 'smiles warmly',
            timestamp: new Date().toISOString(),
          },
          sessionState: {
            emotionalState: 'reassured',
            sessionStage: 'rapport',
            consentStatus: 'refused',
          },
        })
      }
      if (url === `/api/session/${session1Id}/end`) {
        return mockJsonResponse({
          sessionId: session1Id,
          status: 'completed',
          endedAt: new Date().toISOString(),
          durationSeconds: 75,
          messageCount: 3,
        })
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
          messages: [
            { id: 'init-1', role: 'system', content: 'Introduce yourself warmly.', timestamp: new Date().toISOString() },
            { id: 'u-1', role: 'user', content: 'Hello Margaret, would you like tea?', timestamp: new Date().toISOString() },
            { id: 'r-1', role: 'resident', content: 'Yes please, tea would be lovely.', timestamp: new Date().toISOString(), nonverbalCue: 'smiles warmly' },
          ],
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

    // Send a turn
    await user.type(screen.getByLabelText(/Message Margaret/i), 'Hello Margaret, would you like tea?')
    await user.click(screen.getByRole('button', { name: /Send message/i }))
    expect(await screen.findByText(/AI Connected \(verified\)/i)).toBeInTheDocument()

    // Open custom End Session modal (no native window.confirm!)
    await user.click(screen.getByRole('button', { name: /End Session/i }))
    expect(confirmSpy).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: /End this session\?/i })).toBeInTheDocument()

    // Cancel keeps session open (wait for AnimatePresence exit)
    await user.click(screen.getByRole('button', { name: /Continue session/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /End this session\?/i })).not.toBeInTheDocument()
    })

    // Confirm ends session and loads actual metadata on Reflection page
    await user.click(screen.getByRole('button', { name: /End Session/i }))
    const confirmDialog = await screen.findByRole('dialog', { name: /End this session\?/i })
    await user.click(within(confirmDialog).getByRole('button', { name: /End session/i }))

    expect(await screen.findByText(/Session completed — awaiting evaluation/i)).toBeInTheDocument()
    expect(screen.getByText('Completed')).toBeInTheDocument()
    expect(screen.getByText('01:15')).toBeInTheDocument()
    expect(screen.getByText(/3 messages \(1 you · 1 Margaret\)/i)).toBeInTheDocument()
    expect(screen.getByText('Reassured')).toBeInTheDocument()
    expect(screen.getByText('Refused')).toBeInTheDocument()
    expect(screen.getByText(/View saved conversation \(2 turns\)/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Download report/i })).toBeDisabled()

    // Practice again creates a brand-new session without leaking previous conversation
    await user.click(screen.getAllByRole('button', { name: /Practice again/i })[0])
    expect(await screen.findByText(/AI Configured \(unverified\)/i)).toBeInTheDocument()
    expect(screen.queryByText(/Yes please, tea would be lovely\./i)).not.toBeInTheDocument()
    expect(sessionCounter).toBe(2)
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
