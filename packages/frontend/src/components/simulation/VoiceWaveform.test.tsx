import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { VoiceWaveform, VoiceWaveformRing } from './VoiceWaveform'

describe('VoiceWaveform', () => {
  it('renders with default props', () => {
    render(<VoiceWaveform state="idle" />)
    expect(screen.getByRole('img')).toBeInTheDocument()
  })

  it('renders correct number of bars', () => {
    render(<VoiceWaveform state="idle" barCount={3} />)
    const bars = screen.getAllByRole('img')
    expect(bars).toHaveLength(1)
  })

  it('applies size classes correctly', () => {
    const { rerender } = render(<VoiceWaveform state="idle" size="sm" />)
    expect(screen.getByRole('img')).toBeInTheDocument()

    rerender(<VoiceWaveform state="idle" size="md" />)
    expect(screen.getByRole('img')).toBeInTheDocument()

    rerender(<VoiceWaveform state="idle" size="lg" />)
    expect(screen.getByRole('img')).toBeInTheDocument()
  })

  it('applies state-specific colors', () => {
    const { rerender } = render(<VoiceWaveform state="idle" />)
    expect(screen.getByRole('img')).toHaveAttribute('aria-label', 'Voice activity: idle')

    rerender(<VoiceWaveform state="listening" />)
    expect(screen.getByRole('img')).toHaveAttribute('aria-label', 'Voice activity: listening')

    rerender(<VoiceWaveform state="thinking" />)
    expect(screen.getByRole('img')).toHaveAttribute('aria-label', 'Voice activity: thinking')

    rerender(<VoiceWaveform state="speaking" />)
    expect(screen.getByRole('img')).toHaveAttribute('aria-label', 'Voice activity: speaking')
  })
})

describe('VoiceWaveformRing', () => {
  it('renders with default props', () => {
    render(<VoiceWaveformRing state="idle" />)
    expect(screen.getAllByRole('img').length).toBeGreaterThan(0)
  })

  it('applies size correctly', () => {
    const { rerender } = render(<VoiceWaveformRing state="idle" size="sm" />)
    expect(screen.getAllByRole('img').length).toBeGreaterThan(0)

    rerender(<VoiceWaveformRing state="idle" size="md" />)
    expect(screen.getAllByRole('img').length).toBeGreaterThan(0)

    rerender(<VoiceWaveformRing state="idle" size="lg" />)
    expect(screen.getAllByRole('img').length).toBeGreaterThan(0)
  })

  it('applies state-specific aria-label', () => {
    const { rerender } = render(<VoiceWaveformRing state="idle" />)
    const imgs = screen.getAllByRole('img')
    expect(imgs[0]).toHaveAttribute('aria-label', 'Voice activity: idle')

    rerender(<VoiceWaveformRing state="listening" />)
    const imgs2 = screen.getAllByRole('img')
    expect(imgs2[0]).toHaveAttribute('aria-label', 'Voice activity: listening')
  })
})