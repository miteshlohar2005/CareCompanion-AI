import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ResidentAvatar, ResidentAvatarLarge } from './ResidentAvatar'
import { RESIDENT_AVATAR_STATES, AVATAR_STATE_META } from './residentAvatarStates'

describe('ResidentAvatar', () => {
  it('renders an SVG illustration instead of an initials placeholder', () => {
    const { container } = render(<ResidentAvatar name="Margaret" age={82} />)
    const img = screen.getByRole('img', { name: /Illustrated portrait of Margaret, 82 years old/i })
    expect(img).toBeInTheDocument()
    expect(container.querySelector('svg')).toBeInTheDocument()
    expect(screen.queryByText('M')).not.toBeInTheDocument()
  })

  it('supports all six prepared emotional and conversational states', () => {
    const { rerender } = render(<ResidentAvatar name="Margaret" age={82} state="idle" showStateBadge />)

    for (const state of RESIDENT_AVATAR_STATES) {
      rerender(<ResidentAvatar name="Margaret" age={82} state={state} showStateBadge />)
      const meta = AVATAR_STATE_META[state]
      expect(
        screen.getByRole('img', { name: new RegExp(`Margaret, 82 years old, ${meta.description}`, 'i') })
      ).toBeInTheDocument()
      expect(screen.getByText(meta.label)).toBeInTheDocument()
    }
  })

  it('can hide labels and state badges for compact usage', () => {
    render(<ResidentAvatar name="Margaret" age={82} size="xs" showLabel={false} showStateBadge={false} />)
    expect(screen.getByRole('img')).toBeInTheDocument()
    expect(screen.queryByText('Margaret')).not.toBeInTheDocument()
    expect(screen.queryByText('82 years old')).not.toBeInTheDocument()
  })

  it('renders unique SVG clipPath ids when mounted multiple times', () => {
    const { container } = render(
      <div>
        <ResidentAvatar name="Margaret" age={82} size="md" />
        <ResidentAvatar name="Margaret" age={82} size="xs" showLabel={false} />
      </div>
    )
    const clipPaths = Array.from(container.querySelectorAll('clipPath')).map((el) => el.getAttribute('id'))
    expect(clipPaths.length).toBe(2)
    expect(new Set(clipPaths).size).toBe(2)
  })
})

describe('ResidentAvatarLarge', () => {
  it('renders with label and state badge by default', () => {
    render(<ResidentAvatarLarge name="Margaret" age={82} state="reassured" />)
    expect(screen.getByText('Margaret')).toBeInTheDocument()
    expect(screen.getByText('82 years old')).toBeInTheDocument()
    expect(screen.getByText('Reassured')).toBeInTheDocument()
  })
})
