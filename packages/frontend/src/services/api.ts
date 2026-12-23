const API_BASE = '/api'

export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/health`)
    return response.ok
  } catch {
    return false
  }
}

export interface HealthResponse {
  status: 'ok'
  timestamp: string
  uptime: number
  version: string
  environment: string
}

export async function getHealth(): Promise<HealthResponse | null> {
  try {
    const response = await fetch(`${API_BASE}/health`)
    if (!response.ok) return null
    return await response.json()
  } catch {
    return null
  }
}