import dotenv from 'dotenv'

dotenv.config()

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',

  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-1.5-pro',
  },

  speech: {
    recognitionLang: process.env.SPEECH_RECOGNITION_LANG || 'en-US',
    synthesisVoice: process.env.SPEECH_SYNTHESIS_VOICE || '',
  },

  session: {
    maxDurationMinutes: parseInt(process.env.MAX_SESSION_DURATION_MINUTES || '30', 10),
    maxMessages: parseInt(process.env.MAX_SESSION_MESSAGES || '50', 10),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
} as const

export type Config = typeof config