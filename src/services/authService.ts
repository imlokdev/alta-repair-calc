import { API_ENDPOINTS, API_TIMEOUT_MS, getApiBaseUrl } from '../config/api'

export const AUTH_UPDATED_EVENT = 'auth-updated'

export const AUTH_STORAGE_KEYS = {
  token: 'alta_repair_token',
  userName: 'alta_repair_user_name',
  userAvatar: 'alta_repair_user_avatar',
  userPassport: 'alta_repair_user_passport',
} as const

const ALLOWED_AVATAR_HOSTS = new Set([
  'cdn.discordapp.com',
  'media.discordapp.net',
])

export interface AuthSession {
  isAuthenticated: boolean
  token: string | null
  userName: string
  userAvatar: string
  userPassport: string
}

export interface SaveAuthSessionInput {
  token: string
  name?: string
  avatar?: string
  passport?: string
}

export type AuthErrorCode =
  | 'invalid_code'
  | 'expired_code'
  | 'rate_limited'
  | 'timeout'
  | 'network'
  | 'invalid_response'
  | 'storage_failed'
  | 'server_error'
  | 'unknown'

export const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  invalid_code: 'Código de autenticação ausente ou inválido.',
  expired_code: 'O código de autenticação expirou ou já foi utilizado. Faça login novamente.',
  rate_limited: 'Muitas tentativas de login em sequência. Aguarde um minuto e tente novamente.',
  timeout: 'Tempo esgotado ao validar seu login. Tente novamente.',
  network: 'Não foi possível conectar ao servidor de autenticação. Tente novamente.',
  invalid_response: 'Resposta inválida do servidor de autenticação.',
  storage_failed:
    'Não foi possível salvar sua sessão no navegador. Verifique o espaço disponível ou as permissões de armazenamento.',
  server_error: 'Falha ao concluir a autenticação com o servidor.',
  unknown: 'Ocorreu um erro desconhecido durante a autenticação. Verifique sua conta e tente novamente.',
}

export function isAuthErrorCode(value: string): value is AuthErrorCode {
  return Object.hasOwn(AUTH_ERROR_MESSAGES, value)
}

export class AuthError extends Error {
  readonly code: AuthErrorCode

  constructor(code: AuthErrorCode, message?: string) {
    super(message || AUTH_ERROR_MESSAGES[code])
    this.name = 'AuthError'
    this.code = code
  }
}

function toJsonRecord(raw: unknown): Record<string, unknown> {
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    return raw as Record<string, unknown>
  }
  return {}
}

export function sanitizeAvatarUrl(rawUrl?: string | null): string {
  if (!rawUrl) return ''

  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:' || !ALLOWED_AVATAR_HOSTS.has(parsed.hostname)) {
      return ''
    }
    return parsed.toString()
  } catch {
    return ''
  }
}

export function getAuthToken(): string | null {
  const token = localStorage.getItem(AUTH_STORAGE_KEYS.token)?.trim()
  return token ? token : null
}

export function getAuthSession(): AuthSession {
  const token = getAuthToken()
  return {
    isAuthenticated: Boolean(token),
    token,
    userName: localStorage.getItem(AUTH_STORAGE_KEYS.userName)?.trim() || 'Usuário',
    userAvatar: sanitizeAvatarUrl(localStorage.getItem(AUTH_STORAGE_KEYS.userAvatar)),
    userPassport: localStorage.getItem(AUTH_STORAGE_KEYS.userPassport)?.trim() || '',
  }
}

export function notifyAuthUpdated(): void {
  window.dispatchEvent(new Event(AUTH_UPDATED_EVENT))
}

export function saveAuthSession(input: SaveAuthSessionInput): void {
  const token = input.token.trim()
  if (!token) return

  try {
    localStorage.setItem(AUTH_STORAGE_KEYS.token, token)

    const name = input.name?.trim()
    if (name) {
      localStorage.setItem(AUTH_STORAGE_KEYS.userName, name)
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEYS.userName)
    }

    const safeAvatar = sanitizeAvatarUrl(input.avatar)
    if (safeAvatar) {
      localStorage.setItem(AUTH_STORAGE_KEYS.userAvatar, safeAvatar)
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEYS.userAvatar)
    }

    const passport = input.passport?.trim()
    if (passport) {
      localStorage.setItem(AUTH_STORAGE_KEYS.userPassport, passport)
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEYS.userPassport)
    }
  } catch {
    clearAuthSession()
    throw new AuthError('storage_failed')
  }

  notifyAuthUpdated()
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEYS.token)
    localStorage.removeItem(AUTH_STORAGE_KEYS.userName)
    localStorage.removeItem(AUTH_STORAGE_KEYS.userAvatar)
    localStorage.removeItem(AUTH_STORAGE_KEYS.userPassport)
  } catch {
    // Ignora falha caso o acesso ao localStorage esteja bloqueado
  }
  notifyAuthUpdated()
}

export function redirectToDiscordLogin(): void {
  window.location.href = `${getApiBaseUrl()}${API_ENDPOINTS.discordLogin}`
}

const inFlightCodeExchanges = new Map<string, Promise<string>>()

async function performOAuthCodeExchange(trimmedCode: string): Promise<string> {
  const apiBaseUrl = getApiBaseUrl()

  let response: Response
  try {
    // Chamada pública: não envia header Authorization nem dispara fluxo global de 401
    response = await fetch(`${apiBaseUrl}${API_ENDPOINTS.oauthExchange}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        code: trimmedCode,
        client: 'CALCULATOR',
      }),
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    })
  } catch (error) {
    if (error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      throw new AuthError('timeout')
    }
    throw new AuthError('network')
  }

  const rawPayload: unknown = await response.json().catch(() => null)
  const payload = toJsonRecord(rawPayload)

  if (!response.ok) {
    if (response.status === 401) {
      throw new AuthError('expired_code')
    }
    if (response.status === 429) {
      throw new AuthError('rate_limited')
    }
    if (typeof payload.message === 'string' && payload.message.trim()) {
      throw new AuthError('server_error', payload.message.trim())
    }
    throw new AuthError('server_error')
  }

  const accessToken = payload.access_token
  if (typeof accessToken !== 'string' || !accessToken.trim()) {
    throw new AuthError('invalid_response')
  }

  return accessToken.trim()
}

export async function exchangeOAuthCode(code: string): Promise<string> {
  const trimmedCode = code.trim()
  if (!trimmedCode) {
    throw new AuthError('invalid_code')
  }

  const existingExchange = inFlightCodeExchanges.get(trimmedCode)
  if (existingExchange) {
    return existingExchange
  }

  const exchangePromise = performOAuthCodeExchange(trimmedCode).finally(() => {
    inFlightCodeExchanges.delete(trimmedCode)
  })

  inFlightCodeExchanges.set(trimmedCode, exchangePromise)
  return exchangePromise
}
