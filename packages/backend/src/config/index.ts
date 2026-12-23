import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'

dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
})

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function parseNonNegativeInt(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') return fallback
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite'

export function isValidGeminiModelName(model: string): boolean {
  const trimmed = model.trim()
  // Allow standard Gemini model IDs such as "gemini-3.5-flash-lite" or "models/gemini-..."
  return /^(models\/)?[a-zA-Z0-9._-]+$/.test(trimmed)
}

export const config = {
  port: parsePositiveInt(process.env.PORT, 3001),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',

  gemini: {
    apiKey: (process.env.GEMINI_API_KEY || '').trim(),
    model: (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim(),
    timeoutMs: parsePositiveInt(process.env.GEMINI_TIMEOUT_MS, 15000),
    maxRetries: parseNonNegativeInt(process.env.GEMINI_MAX_RETRIES, 2),
  },

  speech: {
    recognitionLang: process.env.SPEECH_RECOGNITION_LANG || 'en-US',
    synthesisVoice: process.env.SPEECH_SYNTHESIS_VOICE || '',
  },

  session: {
    maxDurationMinutes: parsePositiveInt(process.env.MAX_SESSION_DURATION_MINUTES, 30),
    maxMessages: parsePositiveInt(process.env.MAX_SESSION_MESSAGES, 50),
    ttlMinutes: parsePositiveInt(process.env.SESSION_TTL_MINUTES, 60),
  },

  rateLimit: {
    windowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60000),
    maxRequests: parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 30),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
} as const

export type Config = typeof config
