import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import { app } from '../index.js'

describe('Health Endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('GET /api/health', () => {
    it('returns health status', async () => {
      const response = await request(app).get('/api/health').expect(200)

      expect(response.body).toMatchObject({
        status: 'ok',
        timestamp: expect.any(String),
        uptime: expect.any(Number),
        version: expect.any(String),
        environment: expect.any(String),
      })
    })

    it('returns valid timestamp format', async () => {
      const response = await request(app).get('/api/health').expect(200)

      const timestamp = new Date(response.body.timestamp)
      expect(timestamp).toBeInstanceOf(Date)
      expect(timestamp.getTime()).not.toBeNaN()
    })

    it('returns uptime as positive number', async () => {
      const response = await request(app).get('/api/health').expect(200)

      expect(response.body.uptime).toBeGreaterThanOrEqual(0)
    })
  })

  describe('GET /api/health/ready', () => {
    it('returns ready status with checks', async () => {
      const response = await request(app).get('/api/health/ready').expect(200)

      expect(response.body).toMatchObject({
        status: 'ready',
        timestamp: expect.any(String),
        checks: {
          database: 'not_configured',
          ai_service: 'not_configured',
          speech_service: 'not_configured',
        },
      })
    })
  })

  describe('GET /api/health/live', () => {
    it('returns alive status', async () => {
      const response = await request(app).get('/api/health/live').expect(200)

      expect(response.body).toMatchObject({
        status: 'alive',
        timestamp: expect.any(String),
      })
    })
  })
})