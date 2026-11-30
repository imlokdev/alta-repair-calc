const API_VERSION_PREFIX = '/api/v1'
const DEV_FALLBACK_API_URL = 'http://localhost:3000/api/v1'

export const API_TIMEOUT_MS = 10_000

export const API_ENDPOINTS = {
  discordLogin: '/auth/calculator/discord',
  oauthExchange: '/auth/oauth/exchange',
  calculatorWebhook: '/calculator/webhook',
} as const

function normalizeApiBaseUrl(rawUrl: string): string {
  const withoutTrailingSlashes = rawUrl.trim().replace(/\/+$/, '')

  if (withoutTrailingSlashes.endsWith(API_VERSION_PREFIX)) {
    return withoutTrailingSlashes
  }

  return `${withoutTrailingSlashes}${API_VERSION_PREFIX}`
}

export class ApiConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ApiConfigError'
  }
}

export function getApiBaseUrl(): string {
  const configuredUrl = import.meta.env.VITE_API_URL?.trim()

  if (configuredUrl) {
    return normalizeApiBaseUrl(configuredUrl)
  }

  if (import.meta.env.PROD) {
    throw new ApiConfigError('Configuração ausente: VITE_API_URL não definida para produção.')
  }

  return normalizeApiBaseUrl(DEV_FALLBACK_API_URL)
}
