import { API_ENDPOINTS, API_TIMEOUT_MS, getApiBaseUrl } from '../config/api'
import type { WebhookPayload } from '../types'

export class WebhookHttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'WebhookHttpError'
    this.status = status
  }
}

export function isTimeoutError(error: unknown): boolean {
  return error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError')
}

function extractErrorMessage(raw: unknown): string {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return ''
  const message = (raw as Record<string, unknown>).message
  return typeof message === 'string' ? message.trim() : ''
}

async function parseWebhookErrorResponse(response: Response): Promise<WebhookHttpError> {
  const rawError: unknown = await response.json().catch(() => null)
  const serverMessage = extractErrorMessage(rawError)
  return new WebhookHttpError(response.status, serverMessage)
}

export async function sendCalculatorWebhook(payload: WebhookPayload, token: string): Promise<void> {
  const apiBaseUrl = getApiBaseUrl()

  const response = await fetch(`${apiBaseUrl}${API_ENDPOINTS.calculatorWebhook}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  })

  if (!response.ok) {
    throw await parseWebhookErrorResponse(response)
  }
}
