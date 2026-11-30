import { API_ENDPOINTS, API_TIMEOUT_MS, getApiBaseUrl } from '../config/api'
import type { WebhookPayload } from '../types'
import { sanitizePositiveIntegerString } from '../utils/inputHelpers'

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

function isNonNegativeSafeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function sanitizeWebhookPayload(raw: unknown): WebhookPayload | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const candidate = raw as Record<string, unknown>

  const passportId = sanitizePositiveIntegerString(candidate.passportId)
  if (!passportId) return null

  const kitAvancadoQty = candidate.kitAvancadoQty
  const ceraDeluxeQty = candidate.ceraDeluxeQty
  const ceraPremiumQty = candidate.ceraPremiumQty
  const ceraSimplesQty = candidate.ceraSimplesQty

  if (
    !isNonNegativeSafeInteger(kitAvancadoQty) ||
    !isNonNegativeSafeInteger(ceraDeluxeQty) ||
    !isNonNegativeSafeInteger(ceraPremiumQty) ||
    !isNonNegativeSafeInteger(ceraSimplesQty)
  ) {
    return null
  }

  const totalItems = kitAvancadoQty + ceraDeluxeQty + ceraPremiumQty + ceraSimplesQty
  if (totalItems <= 0) return null

  return {
    passportId,
    kitAvancadoQty,
    ceraDeluxeQty,
    ceraPremiumQty,
    ceraSimplesQty,
  }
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
  const trimmedToken = token.trim()
  if (!trimmedToken) {
    throw new WebhookHttpError(401, 'Sessão inválida ou sem permissão.')
  }

  const sanitizedPayload = sanitizeWebhookPayload(payload)
  if (!sanitizedPayload) {
    throw new WebhookHttpError(400, 'Nenhum item válido para envio ao Discord.')
  }

  const apiBaseUrl = getApiBaseUrl()

  const response = await fetch(`${apiBaseUrl}${API_ENDPOINTS.calculatorWebhook}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${trimmedToken}`,
    },
    body: JSON.stringify(sanitizedPayload),
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  })

  if (!response.ok) {
    throw await parseWebhookErrorResponse(response)
  }
}
