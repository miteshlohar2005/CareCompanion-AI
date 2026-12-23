import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MargaretRoomScene } from './MargaretRoomScene'
import { RESIDENT_AVATAR_STATES, AVATAR_STATE_META } from './residentAvatarStates'

describe('MargaretRoomScene', () => {
  it('renders the original SVG illustration of Margaret in her residential care room', () => {
    const { container } = render(<MargaretRoomScene state="idle" showCaption />)
    expect(
      screen.getByRole('img', {
        name: /Illustrated scene of Margaret, 82 years old, sitting comfortably in a sunlit residential care room/i,
      })
    ).toBeInTheDocument()
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('supports all six prepared character states with accessible labels', () => {
    const { rerender } = render(<MargaretRoomScene state="idle" showCaption />)

    for (const state of RESIDENT_AVATAR_STATES) {
      rerender(<MargaretRoomScene state={state} showCaption />)
      const meta = AVATAR_STATE_META[state]
      expect(
        screen.getByRole('img', {
          name: new RegExp(`residential care room, ${meta.description}`, 'i'),
        })
      ).toBeInTheDocument()
      expect(screen.getByText(meta.label)).toBeInTheDocument()
    }
  })

  it('displays custom caption text when provided', () => {
    render(<MargaretRoomScene state="idle" showCaption captionText="Custom caption line." />)
    expect(screen.getByText('Custom caption line.')).toBeInTheDocument()
  })
})
