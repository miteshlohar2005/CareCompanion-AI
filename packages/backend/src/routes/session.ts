import { Router, Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import {
  createSession,
  getSession,
  addMessage,
  updateSession,
  appendEmotionalStateHistory,
  appendSafetyEvents,
  endSession,
  deleteSession,
  addTokenUsage,
  setSessionEvaluation,
  setSessionEvaluationState,
  getSessionEvaluation,
  tryAcquireEvaluationLock,
  releaseEvaluationLock,
  calculateEstimatedCost,
  getTotalTokenUsage,
} from '../session/index.js'
import { evaluateSession } from '../evaluation/index.js'
import { detectSafetyEventsForMessage } from '../evaluation/safety.js'
import {
  generateMargaretResponse,
  getAiServiceStatus,
  GeminiServiceError,
  isGeminiConfigured,
} from '../services/margaret.js'
import { asyncHandler, AppError } from '../middleware/errorHandler.js'
import { config } from '../config/index.js'

export const sessionRouter = Router()

const sendMessageSchema = z.object({
  content: z.string().trim().min(1, 'Message content is required').max(2000, 'Message too long'),
})

const endSessionBodySchema = z
  .object({
    sessionId: z.string().uuid('Invalid session ID').optional(),
  })
  .optional()

const sessionIdParamSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID'),
})

const requestCounts = new Map<string, { count: number; windowStart: number }>()

function rateLimit(req: Request, _res: Response, next: NextFunction): void {
  const ip = req.ip || 'unknown'
  const now = Date.now()
  const windowMs = config.rateLimit.windowMs
  const maxRequests = config.rateLimit.maxRequests

  const record = requestCounts.get(ip)
  if (!record || now - record.windowStart > windowMs) {
    requestCounts.set(ip, { count: 1, windowStart: now })
    next()
    return
  }

  if (record.count >= maxRequests) {
    next(new AppError('Too many requests. Please wait a moment and try again.', 429))
    return
  }

  record.count++
  next()
}

function ensureAiReady(): void {
  const status = getAiServiceStatus()
  if (status.state === 'not_configured') {
    throw new AppError('AI service is not configured. Please set GEMINI_API_KEY in the backend.', 503)
  }
  if (status.state === 'misconfigured') {
    throw new AppError(
      'The configured GEMINI_MODEL value is invalid. Check backend .env formatting.',
      503
    )
  }
  if (!isGeminiConfigured()) {
    throw new AppError('AI service is not configured.', 503)
  }
}

function serializeSafetyEvents(session: NonNullable<ReturnType<typeof getSession>>) {
  return session.safetyEvents.map((ev) => ({
    id: ev.id,
    type: ev.type,
    severity: ev.severity,
    summary: ev.summary,
    messageId: ev.messageId,
    timestamp: ev.timestamp.toISOString(),
  }))
}

sessionRouter.post(
  '/session',
  rateLimit,
  asyncHandler(async (_req: Request, res: Response) => {
    ensureAiReady()

    const session = createSession()
    const initialMessage = session.messages[0]
    const aiStatus = getAiServiceStatus()

    res.status(201).json({
      sessionId: session.id,
      initialMessage: {
        id: initialMessage.id,
        role: initialMessage.role,
        content: initialMessage.content,
        timestamp: initialMessage.timestamp.toISOString(),
      },
      createdAt: session.createdAt.toISOString(),
      status: session.status,
      aiStatus: aiStatus.state,
      emotionalState: session.emotionalState,
      sessionStage: session.sessionStage,
      consentStatus: session.consentStatus,
    })
  })
)

sessionRouter.post(
  '/session/:sessionId/message',
  rateLimit,
  asyncHandler(async (req: Request, res: Response) => {
    ensureAiReady()

    const { sessionId } = sessionIdParamSchema.parse(req.params)
    const { content } = sendMessageSchema.parse(req.body)

    const session = getSession(sessionId)
    if (!session) {
      throw new AppError('Session not found', 404)
    }
    if (session.status !== 'active') {
      throw new AppError('Session is not active', 400)
    }
    if (session.messages.length + 2 > config.session.maxMessages) {
      throw new AppError('Session message limit reached. Please start a new session.', 400)
    }

    // Call Gemini BEFORE mutating session history or state so failed requests never
    // leave dangling/duplicate user messages or advance session progress.
    let aiResponse
    try {
      aiResponse = await generateMargaretResponse(session, content)
    } catch (error) {
      if (error instanceof GeminiServiceError) {
        throw new AppError(error.message, error.statusCode, { code: error.code })
      }
      if (error instanceof AppError) throw error
      console.error('[session] unexpected_ai_error')
      throw new AppError('Unable to generate response. Please try again.', 502)
    }

    const priorConsentStatus = session.consentStatus
    const priorRefusalPressureCount = session.safetyEvents.filter(
      (ev) => ev.type === 'repeated_refusal_disregard'
    ).length

    const userMessage = addMessage(sessionId, { role: 'user', content })
    if (!userMessage) {
      throw new AppError('Session is no longer active or message limit reached', 409)
    }

    const residentMessage = addMessage(sessionId, {
      role: 'resident',
      content: aiResponse.reply,
      nonverbalCue: aiResponse.nonverbalCue,
    })
    if (!residentMessage) {
      throw new AppError('Failed to save Margaret’s response', 500)
    }

    const detectedSafetyEvents = detectSafetyEventsForMessage({
      content,
      messageId: userMessage.id,
      priorConsentStatus,
      priorRefusalPressureCount,
    })
    if (detectedSafetyEvents.length > 0) {
      appendSafetyEvents(sessionId, detectedSafetyEvents)
    }

    addTokenUsage(sessionId, 'conversation', aiResponse.usage, aiResponse.model)
    appendEmotionalStateHistory(sessionId, aiResponse.emotionalState, residentMessage.id)

    const updatedSession = updateSession(sessionId, {
      emotionalState: aiResponse.emotionalState,
      sessionStage: aiResponse.sessionStage,
      consentStatus: aiResponse.consentStatus,
    })
    if (!updatedSession) {
      throw new AppError('Session lost after response', 500)
    }

    const tokenUsage = getTotalTokenUsage(sessionId)
    const estimatedCost = calculateEstimatedCost(tokenUsage)
    const trainerSupportSuggested = detectedSafetyEvents.some((ev) => ev.severity === 'high')

    res.json({
      sessionId,
      userMessage: {
        id: userMessage.id,
        role: userMessage.role,
        content: userMessage.content,
        timestamp: userMessage.timestamp.toISOString(),
      },
      margaretResponse: {
        id: residentMessage.id,
        reply: aiResponse.reply,
        emotionalState: aiResponse.emotionalState,
        sessionStage: aiResponse.sessionStage,
        consentStatus: aiResponse.consentStatus,
        nonverbalCue: aiResponse.nonverbalCue,
        timestamp: residentMessage.timestamp.toISOString(),
      },
      sessionState: {
        emotionalState: updatedSession.emotionalState,
        sessionStage: updatedSession.sessionStage,
        consentStatus: updatedSession.consentStatus,
      },
      safetyEvents: detectedSafetyEvents.map((ev) => ({
        id: ev.id,
        type: ev.type,
        severity: ev.severity,
        summary: ev.summary,
        messageId: ev.messageId,
        timestamp: ev.timestamp.toISOString(),
      })),
      trainerSupportSuggested,
      tokenUsage,
      estimatedCost,
    })
  })
)

sessionRouter.get(
  '/session/:sessionId',
  rateLimit,
  asyncHandler(async (req: Request, res: Response) => {
    const { sessionId } = sessionIdParamSchema.parse(req.params)

    const session = getSession(sessionId)
    if (!session) {
      throw new AppError('Session not found', 404)
    }

    const durationSeconds =
      typeof session.durationSeconds === 'number'
        ? session.durationSeconds
        : Math.max(0, Math.floor((session.updatedAt.getTime() - session.createdAt.getTime()) / 1000))
    const dialogueMessageCount = session.messages.filter(
      (m) => m.role === 'user' || m.role === 'resident'
    ).length

    const tokenUsage = getTotalTokenUsage(sessionId)
    const estimatedCost = calculateEstimatedCost(tokenUsage)
    const evaluation = getSessionEvaluation(sessionId)

    res.json({
      sessionId: session.id,
      status: session.status,
      createdAt: session.createdAt.toISOString(),
      updatedAt: session.updatedAt.toISOString(),
      ...(session.endedAt ? { endedAt: session.endedAt.toISOString() } : {}),
      durationSeconds,
      messageCount: session.messages.length,
      dialogueMessageCount,
      emotionalState: session.emotionalState,
      emotionalStateHistory: session.emotionalStateHistory.map((entry) => ({
        state: entry.state,
        timestamp: entry.timestamp.toISOString(),
        ...(entry.messageId ? { messageId: entry.messageId } : {}),
      })),
      sessionStage: session.sessionStage,
      consentStatus: session.consentStatus,
      safetyEvents: serializeSafetyEvents(session),
      tokenUsage,
      estimatedCost,
      evaluationStatus: session.evaluationStatus ?? (evaluation ? evaluation.status : 'idle'),
      ...(session.evaluationError ? { evaluationError: session.evaluationError } : {}),
      ...(evaluation ? { evaluation } : {}),
      messages: session.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        timestamp: m.timestamp.toISOString(),
        ...(m.nonverbalCue ? { nonverbalCue: m.nonverbalCue } : {}),
      })),
    })
  })
)

sessionRouter.get(
  '/session/:sessionId/evaluation',
  rateLimit,
  asyncHandler(async (req: Request, res: Response) => {
    const { sessionId } = sessionIdParamSchema.parse(req.params)

    const session = getSession(sessionId)
    if (!session) {
      throw new AppError('Session not found', 404)
    }

    const evaluation = getSessionEvaluation(sessionId)
    if (!evaluation) {
      res.status(404).json({
        status: 'error',
        message: 'Evaluation not found for this session',
        evaluationStatus: session.evaluationStatus ?? 'idle',
      })
      return
    }

    const tokenUsage = getTotalTokenUsage(sessionId)
    const estimatedCost = calculateEstimatedCost(tokenUsage)

    res.json({
      sessionId,
      evaluation,
      tokenUsage,
      estimatedCost,
      cached: true,
    })
  })
)

sessionRouter.post(
  '/session/:sessionId/evaluate',
  rateLimit,
  asyncHandler(async (req: Request, res: Response) => {
    const { sessionId } = sessionIdParamSchema.parse(req.params)
    const forceRetry = req.query.retry === 'true'

    const session = getSession(sessionId)
    if (!session) {
      throw new AppError('Session not found', 404)
    }
    if (session.status === 'expired') {
      throw new AppError('Session has expired and cannot be evaluated', 410)
    }
    if (session.status !== 'completed') {
      throw new AppError('Session must be completed before evaluation', 400)
    }

    // Return cached successful evaluation unless explicitly retrying a failed one
    const cached = getSessionEvaluation(sessionId)
    if (cached && !forceRetry) {
      const tokenUsage = getTotalTokenUsage(sessionId)
      const estimatedCost = calculateEstimatedCost(tokenUsage)
      res.json({
        sessionId,
        evaluation: cached,
        tokenUsage,
        estimatedCost,
        cached: true,
      })
      return
    }

    if (!tryAcquireEvaluationLock(sessionId)) {
      throw new AppError('Evaluation is already in progress for this session.', 409)
    }

    setSessionEvaluationState(sessionId, 'in_progress', undefined, { persist: false })

    try {
      const evaluation = await evaluateSession(session)

      if (evaluation.usage.totalTokens > 0) {
        addTokenUsage(sessionId, 'evaluation', evaluation.usage, evaluation.model)
      }
      setSessionEvaluation(sessionId, evaluation)

      const tokenUsage = getTotalTokenUsage(sessionId)
      const estimatedCost = calculateEstimatedCost(tokenUsage)

      res.json({
        sessionId,
        evaluation,
        tokenUsage,
        estimatedCost,
        cached: false,
      })
    } catch (error) {
      const errMessage =
        error instanceof GeminiServiceError
          ? error.message
          : 'Unable to evaluate session right now. Please retry.'
      const statusCode = error instanceof GeminiServiceError ? error.statusCode : 502
      const code = error instanceof GeminiServiceError ? error.code : 'PROVIDER_ERROR'

      setSessionEvaluationState(sessionId, 'failed', errMessage)
      throw new AppError(errMessage, statusCode, { code })
    } finally {
      releaseEvaluationLock(sessionId)
    }
  })
)

sessionRouter.post(
  '/session/:sessionId/end',
  rateLimit,
  asyncHandler(async (req: Request, res: Response) => {
    const { sessionId } = sessionIdParamSchema.parse(req.params)
    const body = endSessionBodySchema.parse(req.body)
    if (body?.sessionId && body.sessionId !== sessionId) {
      throw new AppError('Session ID mismatch between URL and request body', 400)
    }

    const session = getSession(sessionId)
    if (!session) {
      throw new AppError('Session not found', 404)
    }

    const ended = endSession(sessionId)
    if (!ended) {
      throw new AppError('Failed to end session', 500)
    }

    res.json({
      sessionId: ended.id,
      status: ended.status,
      endedAt: (ended.endedAt ?? ended.updatedAt).toISOString(),
      durationSeconds:
        typeof ended.durationSeconds === 'number'
          ? ended.durationSeconds
          : Math.max(0, Math.floor((ended.updatedAt.getTime() - ended.createdAt.getTime()) / 1000)),
      messageCount: ended.messages.length,
    })
  })
)

sessionRouter.delete(
  '/session/:sessionId',
  rateLimit,
  asyncHandler(async (req: Request, res: Response) => {
    const { sessionId } = sessionIdParamSchema.parse(req.params)

    const session = getSession(sessionId)
    if (!session) {
      throw new AppError('Session not found', 404)
    }
    if (session.evaluationStatus === 'in_progress') {
      throw new AppError('Cannot delete a session while evaluation is in progress.', 409)
    }

    deleteSession(sessionId)
    res.json({ deleted: true, sessionId })
  })
)
