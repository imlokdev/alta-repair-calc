const BLOCKED_NUMERIC_KEYS = new Set(['e', 'E', '+', '-', '.', ','])

export function preventInvalidChars(event: KeyboardEvent): void {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (BLOCKED_NUMERIC_KEYS.has(event.key)) {
    event.preventDefault()
  }
}

export function sanitizePositiveIntegerString(value: unknown): string {
  if (typeof value !== 'string' && typeof value !== 'number') return ''
  const trimmed = String(value).trim()
  if (!/^\d+$/.test(trimmed)) return ''
  const parsed = Number(trimmed)
  return Number.isSafeInteger(parsed) && parsed > 0 ? trimmed : ''
}

export function parsePositiveKm(value: unknown): number {
  const sanitized = sanitizePositiveIntegerString(value)
  if (!sanitized) return 0
  const km = Number(sanitized)
  return Number.isFinite(km) && km > 0 ? km : 0
}
