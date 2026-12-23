import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from '@/App'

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

  it('renders three-panel SimulationPage with character room, expression preview, transcript, and trainer support', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/simulation']}>
        <App />
      </MemoryRouter>
    )

    expect(await screen.findByText(/Backend Offline/i)).toBeInTheDocument()
    expect(screen.getByText(/AI & voice pending integration/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Start speaking/i })).toBeInTheDocument()

    // Desktop transcript auto-scroll control
    const autoScrollBtn = screen.getByRole('button', { name: /Auto-scroll: On/i })
    await user.click(autoScrollBtn)
    expect(autoScrollBtn).toHaveAttribute('aria-pressed', 'false')

    // Prepared avatar expression preview
    const hesitantBtn = screen.getByRole('button', { name: /Hesitant/i })
    await user.click(hesitantBtn)
    expect(hesitantBtn).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('img', { name: /looking hesitant and uncertain/i })
    ).toBeInTheDocument()

    // Trainer support modal
    const trainerBtn = screen.getByRole('button', { name: /Trainer support/i })
    await user.click(trainerBtn)
    expect(screen.getByRole('dialog', { name: /Trainer Support/i })).toBeInTheDocument()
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
    expect(screen.getByText(/Session duration/i)).toBeInTheDocument()
    expect(screen.getByText(/Estimated session cost/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Download report/i })).toBeDisabled()
    expect(screen.getAllByRole('button', { name: /Practice again/i }).length).toBeGreaterThanOrEqual(1)
  })
})
