import { describe, it, expect } from 'vitest'
import { cn } from './cn'

describe('cn utility', () => {
  it('joins class names correctly', () => {
    expect(cn('a', 'b', 'c')).toBe('a b c')
  })

  it('handles conditional classes', () => {
    const trueCond = true
    const falseCond = false
    expect(cn('base', trueCond && 'conditional')).toBe('base conditional')
    expect(cn('base', falseCond && 'conditional')).toBe('base')
  })

  it('handles tailwind merge conflicts', () => {
    expect(cn('p-2', 'p-4')).toBe('p-4')
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500')
  })

  it('handles objects and arrays', () => {
    expect(cn(['a', 'b'], { c: true, d: false })).toBe('a b c')
  })

  it('returns empty string for no args', () => {
    expect(cn()).toBe('')
  })
})