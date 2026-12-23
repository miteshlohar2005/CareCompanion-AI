import express, { Request, Response, NextFunction } from 'express'
import cors from 'cors'
import { config, isValidGeminiModelName } from '@config/index.js'
import { healthRouter } from '@routes/health.js'
import { sessionRouter } from '@routes/session.js'
import { errorHandler } from '@middleware/errorHandler.js'
import { requestLogger } from '@middleware/requestLogger.js'

const app = express()
const PORT = config.port

app.use(
  cors({
    origin: config.frontendUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(requestLogger)

app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'CareCompanion Studio Backend',
    version: '1.0.0',
    status: 'running',
    timestamp: new Date().toISOString(),
  })
})

app.use('/api', healthRouter)
app.use('/api', sessionRouter)

app.use((_req: Request, _res: Response, next: NextFunction) => {
  const error = new Error('Not Found') as Error & { statusCode?: number }
  error.statusCode = 404
  next(error)
})

app.use(errorHandler)

const shouldStartServer = !process.env.VITEST && process.env.NODE_ENV !== 'test'

if (shouldStartServer) {
  const modelStatus = !config.gemini.apiKey
    ? 'not_configured'
    : isValidGeminiModelName(config.gemini.model)
      ? config.gemini.model
      : 'INVALID_FORMAT'

  const server = app.listen(PORT, () => {
    console.log(`CareCompanion Studio Backend running on http://localhost:${PORT}`)
    console.log(`Health check: http://localhost:${PORT}/api/health`)
    console.log(`Gemini model: ${modelStatus}`)
  })

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `Port ${PORT} is already in use. Stop the existing backend instance before starting another one (see README.md "Resolving Development Server Port Conflicts").`
      )
      process.exit(1)
    }
    console.error('Server failed to start:', err.code || err.message)
    process.exit(1)
  })

  process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...')
    server.close(() => {
      console.log('Server closed')
      process.exit(0)
    })
  })

  process.on('SIGINT', () => {
    console.log('SIGINT received. Shutting down gracefully...')
    server.close(() => {
      console.log('Server closed')
      process.exit(0)
    })
  })
}

export { app }
