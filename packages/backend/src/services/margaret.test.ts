import { describe, it, expect, vi, beforeEach } from 'vitest'
import { isValidGeminiModelName, DEFAULT_GEMINI_MODEL } from '../config/index.js'
import {
  classifyGeminiError,
  GeminiServiceError,
  margaretResponseSchema,
} from './margaret.js'

describe('Gemini configuration & error handling', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('defaults to the verified working model name', () => {
    expect(DEFAULT_GEMINI_MODEL).toBe('gemini-3.5-flash-lite')
  })

  it('rejects concatenated or malformed GEMINI_MODEL values (regression for missing .env newline)', () => {
    expect(isValidGeminiModelName('gemini-3.5-flash-liteGEMINI_TIMEOUT_MS=15000')).toBe(false)
    expect(isValidGeminiModelName('gemini-3.5-flash-lite ')).toBe(true)
    expect(isValidGeminiModelName('gemini-3.5-flash-lite')).toBe(true)
    expect(isValidGeminiModelName('models/gemini-3.5-flash-lite')).toBe(true)
    expect(isValidGeminiModelName('bad model name')).toBe(false)
    expect(isValidGeminiModelName('')).toBe(false)
  })

  it('validates structured Margaret responses with Zod', () => {
    const valid = margaretResponseSchema.safeParse({
      reply: 'Good morning, Sam. Would you like to sit for a moment?',
      emotionalState: 'calm',
      sessionStage: 'rapport',
      consentStatus: 'unknown',
      nonverbalCue: 'smiles gently and gestures to a chair',
    })
    expect(valid.success).toBe(true)

    const badEnum = margaretResponseSchema.safeParse({
      reply: 'Hello',
      emotionalState: 'happy',
      sessionStage: 'rapport',
      consentStatus: 'unknown',
      nonverbalCue: 'waves',
    })
    expect(badEnum.success).toBe(false)
  })

  it('classifies provider errors safely without leaking secrets or retrying permanent 400s', () => {
    const badModelErr = Object.assign(
      new Error('GenerateContentRequest.model: unexpected model name format'),
      { status: 400 }
    )
    const classifiedModel = classifyGeminiError(badModelErr)
    expect(classifiedModel).toBeInstanceOf(GeminiServiceError)
    expect(classifiedModel.code).toBe('INVALID_MODEL')
    expect(classifiedModel.statusCode).toBe(503)
    expect(classifiedModel.retryable).toBe(false)

    const timeoutErr = Object.assign(new Error('The operation timed out'), { name: 'AbortError' })
    const classifiedTimeout = classifyGeminiError(timeoutErr)
    expect(classifiedTimeout.code).toBe('TIMEOUT')
    expect(classifiedTimeout.statusCode).toBe(504)
    expect(classifiedTimeout.retryable).toBe(true)

    const rateLimitErr = Object.assign(new Error('RESOURCE_EXHAUSTED'), { status: 429 })
    const classifiedRate = classifyGeminiError(rateLimitErr)
    expect(classifiedRate.code).toBe('RATE_LIMITED')
    expect(classifiedRate.statusCode).toBe(429)
    expect(classifiedRate.retryable).toBe(true)
  })
})
