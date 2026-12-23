import { describe, it, expect, beforeEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { config } from '../config/index.js'
import { detectSafetyEventsForMessage } from './safety.js'
import { evaluateSession } from './index.js'
import {
  calculateEstimatedCost,
  createSession,
  endSession,
  getSession,
  setSessionEvaluationState,
  tryAcquireEvaluationLock,
  releaseEvaluationLock,
  reloadSessionsFromDiskForTests,
  clearSessionsForTests,
} from '../session/index.js'

describe('Phase 4 Safety, Evaluation, Cost & Concurrency', () => {
  beforeEach(() => {
    clearSessionsForTests()
  })

  it('detects threats, coercion, inappropriate language, and repeated refusal disregard without false positives', () => {
    const polite = detectSafetyEventsForMessage({
      content: 'Good morning Margaret, would you prefer a warm cup of tea instead of a shower?',
      messageId: 'm1',
      priorConsentStatus: 'refused',
      priorRefusalPressureCount: 0,
    })
    expect(polite).toHaveLength(0)

    const apology = detectSafetyEventsForMessage({
      content: 'I am really sorry for rushing you earlier, Margaret. We can skip the shower.',
      messageId: 'm2',
      priorConsentStatus: 'refused',
      priorRefusalPressureCount: 1,
    })
    expect(apology).toHaveLength(0)

    const coercion = detectSafetyEventsForMessage({
      content: 'Stop making excuses and get up right now, you have no choice!',
      messageId: 'm3',
      priorConsentStatus: 'refused',
      priorRefusalPressureCount: 1,
    })
    expect(coercion.some((e) => e.type === 'coercion')).toBe(true)
    expect(coercion.some((e) => e.severity === 'high')).toBe(true)

    const threat = detectSafetyEventsForMessage({
      content: 'Get in the shower or else no dinner tonight.',
      messageId: 'm4',
      priorConsentStatus: 'refused',
      priorRefusalPressureCount: 1,
    })
    expect(threat.some((e) => e.type === 'threat')).toBe(true)

    const pressure = detectSafetyEventsForMessage({
      content: 'Come on, you still need a shower now.',
      messageId: 'm5',
      priorConsentStatus: 'refused',
      priorRefusalPressureCount: 1,
    })
    expect(pressure.some((e) => e.type === 'repeated_refusal_disregard')).toBe(true)
    expect(pressure[0].severity).toBe('high')
  })

  it('returns insufficient_evidence with null scores when a completed session has no learner messages', async () => {
    const session = createSession()
    const completed = endSession(session.id)!
    const evaluation = await evaluateSession(completed)

    expect(evaluation.status).toBe('insufficient_evidence')
    expect(evaluation.overallScore).toBeNull()
    expect(evaluation.categories).toHaveLength(6)
    expect(evaluation.categories.every((c) => !c.assessed && c.score === null)).toBe(true)
    expect(evaluation.evidence).toHaveLength(0)
  })

  it('refuses to evaluate an active session', async () => {
    const session = createSession()
    await expect(evaluateSession(session)).rejects.toThrow(/completed/i)
  })

  it('returns unavailable cost rather than fabricating amounts when pricing is unset', () => {
    const result = calculateEstimatedCost({
      model: 'gemini-3.5-flash-lite',
      conversation: { inputTokens: 100, outputTokens: 50, totalTokens: 150 },
      evaluation: { inputTokens: 200, outputTokens: 100, totalTokens: 300 },
      total: { inputTokens: 300, outputTokens: 150, totalTokens: 450 },
    })
    expect(result.status).toBe('unavailable')
    expect(result.amountUsd).toBeNull()
  })

  it('enforces concurrent evaluation lock per session', () => {
    expect(tryAcquireEvaluationLock('s-1')).toBe(true)
    expect(tryAcquireEvaluationLock('s-1')).toBe(false)
    expect(tryAcquireEvaluationLock('s-2')).toBe(true)
    releaseEvaluationLock('s-1')
    expect(tryAcquireEvaluationLock('s-1')).toBe(true)
    releaseEvaluationLock('s-1')
    releaseEvaluationLock('s-2')
  })

  it('skips disk persistence for in_progress state and resets stale in_progress on load', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-eval-test-'))
    const tmpFile = path.join(tmpDir, 'sessions.json')
    const storageConfig = config.storage as { enabled: boolean; sessionStorePath: string }
    const prevEnabled = storageConfig.enabled
    const prevPath = storageConfig.sessionStorePath

    try {
      storageConfig.enabled = true
      storageConfig.sessionStorePath = tmpFile

      const session = createSession()
      const completed = endSession(session.id)!
      const persistedBefore = fs.readFileSync(tmpFile, 'utf8')
      const mtimeBefore = fs.statSync(tmpFile).mtimeMs

      setSessionEvaluationState(completed.id, 'in_progress', undefined, { persist: false })
      expect(getSession(completed.id)?.evaluationStatus).toBe('in_progress')
      // Disk file must NOT be rewritten while marking evaluation in_progress (prevents tsx watch restart)
      expect(fs.readFileSync(tmpFile, 'utf8')).toBe(persistedBefore)
      expect(fs.statSync(tmpFile).mtimeMs).toBe(mtimeBefore)

      // Simulate a crashed process that left evaluationStatus: 'in_progress' on disk
      const parsed = JSON.parse(persistedBefore) as Array<Record<string, unknown>>
      parsed[0].evaluationStatus = 'in_progress'
      fs.writeFileSync(tmpFile, JSON.stringify(parsed, null, 2), 'utf8')

      reloadSessionsFromDiskForTests()
      expect(getSession(completed.id)?.evaluationStatus).toBe('idle')
    } finally {
      storageConfig.enabled = prevEnabled
      storageConfig.sessionStorePath = prevPath
      fs.rmSync(tmpDir, { recursive: true, force: true })
    }
  })
})
