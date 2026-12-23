import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import { app } from '../index.js'
import * as margaretService from '../services/margaret.js'

describe('Health Endpoints', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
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
    it('reports not_configured when AI key is absent', async () => {
      vi.spyOn(margaretService, 'getAiServiceStatus').mockReturnValue({
        state: 'not_configured',
        model: 'gemini-3.5-flash-lite',
        verified: false,
      })

      const response = await request(app).get('/api/health/ready').expect(200)
      expect(response.body).toMatchObject({
        status: 'ready',
        timestamp: expect.any(String),
        checks: {
          database: 'not_configured',
          ai_service: 'not_configured',
          ai_verified: false,
          speech_service: 'not_configured',
        },
      })
    })

    it('distinguishes configured from verified connected state', async () => {
      vi.spyOn(margaretService, 'getAiServiceStatus').mockReturnValue({
        state: 'configured',
        model: 'gemini-3.5-flash-lite',
        verified: false,
      })
      const unverified = await request(app).get('/api/health/ready').expect(200)
      expect(unverified.body.checks.ai_service).toBe('configured')
      expect(unverified.body.checks.ai_verified).toBe(false)

      vi.spyOn(margaretService, 'getAiServiceStatus').mockReturnValue({
        state: 'connected',
        model: 'gemini-3.5-flash-lite',
        verified: true,
        lastUpdatedAt: new Date().toISOString(),
      })
      const verified = await request(app).get('/api/health/ready').expect(200)
      expect(verified.body.checks.ai_service).toBe('connected')
      expect(verified.body.checks.ai_verified).toBe(true)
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
