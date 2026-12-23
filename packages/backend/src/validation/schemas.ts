import { z } from 'zod'

export const startSessionSchema = z.object({
  residentId: z.string().min(1, 'Resident ID is required'),
  scenarioId: z.string().optional(),
  learningObjectives: z.array(z.string()).optional(),
})

export const sendMessageSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID'),
  content: z.string().min(1, 'Message content is required').max(2000, 'Message too long'),
  role: z.enum(['user', 'system']).default('user'),
})

export const endSessionSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID'),
})

export const feedbackRequestSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID'),
})

export const trainerSupportSchema = z.object({
  sessionId: z.string().uuid('Invalid session ID'),
  reason: z.string().min(1, 'Reason is required').max(500, 'Reason too long'),
  type: z.enum(['pause', 'exit', 'guidance']).default('guidance'),
})

export type StartSessionInput = z.infer<typeof startSessionSchema>
export type SendMessageInput = z.infer<typeof sendMessageSchema>
export type EndSessionInput = z.infer<typeof endSessionSchema>
export type FeedbackRequestInput = z.infer<typeof feedbackRequestSchema>
export type TrainerSupportInput = z.infer<typeof trainerSupportSchema>