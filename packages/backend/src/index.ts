import express, { Request, Response, NextFunction } from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { healthRouter } from '@routes/health.js'
import { errorHandler } from '@middleware/errorHandler.js'
import { requestLogger } from '@middleware/requestLogger.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(requestLogger)

app.get('/', (_req: Request, res: Response) => {
  res.json({
    name: 'CareCompanion AI Backend',
    version: '1.0.0',
    status: 'running',
    timestamp: new Date().toISOString(),
  })
})

app.use('/api', healthRouter)

app.use((_req: Request, _res: Response, next: NextFunction) => {
  const error = new Error('Not Found') as Error & { statusCode?: number }
  error.statusCode = 404
  next(error)
})

app.use(errorHandler)

const shouldStartServer = !process.env.VITEST && process.env.NODE_ENV !== 'test'

if (shouldStartServer) {
  const server = app.listen(PORT, () => {
    console.log(`🚀 CareCompanion AI Backend running on http://localhost:${PORT}`)
    console.log(`📊 Health check: http://localhost:${PORT}/api/health`)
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