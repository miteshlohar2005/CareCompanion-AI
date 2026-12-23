import { Request, Response, NextFunction } from 'express'
import { ZodError } from 'zod'

export class AppError extends Error {
  public readonly statusCode: number
  public readonly isOperational: boolean
  public readonly details?: unknown

  constructor(message: string, statusCode: number = 500, details?: unknown) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = true
    this.details = details

    Object.setPrototypeOf(this, AppError.prototype)
  }
}

export function errorHandler(
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (error instanceof AppError) {
    console.error('[http] app_error', {
      statusCode: error.statusCode,
      message: error.message,
    })
    const response: Record<string, unknown> = {
      status: 'error',
      message: error.message,
    }
    if (error.details) {
      response.details = error.details
    }
    return res.status(error.statusCode).json(response)
  }

  if (error instanceof ZodError) {
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed',
      details: error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    })
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed',
    })
  }

  const statusErr = error as Error & { status?: number; statusCode?: number; type?: string }
  if (statusErr.type === 'entity.too.large' || statusErr.status === 413 || statusErr.statusCode === 413) {
    return res.status(413).json({
      status: 'error',
      message: 'Request payload is too large',
    })
  }

  console.error('[http] unexpected_error', {
    name: error.name,
  })

  return res.status(500).json({
    status: 'error',
    message: 'Internal server error',
  })
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}
