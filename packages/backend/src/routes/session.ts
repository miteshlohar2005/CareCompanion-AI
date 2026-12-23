import { Router, Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import { createSession, getSession, addMessage, updateSession, endSession } from '@session/index.js'
import {
  generateMargaretResponse,
  getAiServiceStatus,
  GeminiServiceError,
  isGeminiConfigured,
} from '@services/margaret.js'
import { asyncHandler, AppError } from '@middleware/errorHandler.js'
import { config } from '@config/index.js'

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

    const updatedSession = updateSession(sessionId, {
      emotionalState: aiResponse.emotionalState,
      sessionStage: aiResponse.sessionStage,
      consentStatus: aiResponse.consentStatus,
    })
    if (!updatedSession) {
      throw new AppError('Session lost after response', 500)
    }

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
      sessionStage: session.sessionStage,
      consentStatus: session.consentStatus,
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
