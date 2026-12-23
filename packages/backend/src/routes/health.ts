import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { getAiServiceStatus } from '../services/margaret.js'

export const healthRouter = Router()

const healthResponseSchema = z.object({
  status: z.literal('ok'),
  timestamp: z.string(),
  uptime: z.number(),
  version: z.string(),
  environment: z.string(),
})

type HealthResponse = z.infer<typeof healthResponseSchema>

healthRouter.get('/health', (_req: Request, res: Response) => {
  const response: HealthResponse = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  }

  const validated = healthResponseSchema.safeParse(response)
  if (!validated.success) {
    console.error('Health response validation failed:', validated.error)
    return res.status(500).json({ status: 'error', message: 'Internal server error' })
  }

  res.json(validated.data)
})

healthRouter.get('/health/ready', (_req: Request, res: Response) => {
  const aiStatus = getAiServiceStatus()

  res.json({
    status: 'ready',
    timestamp: new Date().toISOString(),
    checks: {
      database: 'not_configured',
      ai_service: aiStatus.state,
      ai_verified: aiStatus.verified,
      speech_service: 'not_configured',
    },
    ...(aiStatus.lastErrorCode ? { ai_last_error_code: aiStatus.lastErrorCode } : {}),
  })
})

healthRouter.get('/health/live', (_req: Request, res: Response) => {
  res.json({
    status: 'alive',
    timestamp: new Date().toISOString(),
  })
})
