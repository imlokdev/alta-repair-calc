import { ref } from 'vue'
import type { HistoryRecord, WebhookPayload } from '../types'
import { sanitizePositiveIntegerString } from '../utils/inputHelpers'

const HISTORY_STORAGE_KEY = 'alta_repair_history'
const MAX_HISTORY_RECORDS = 100

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isValidSyncStatus(value: unknown): value is NonNullable<HistoryRecord['syncStatus']> {
  return value === 'pending' || value === 'success' || value === 'error'
}

function isValidWebhookPayload(value: unknown): value is WebhookPayload {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const candidate = value as Record<string, unknown>

  return (
    sanitizePositiveIntegerString(candidate.passportId) !== '' &&
    isNonNegativeInteger(candidate.kitAvancadoQty) &&
    isNonNegativeInteger(candidate.ceraDeluxeQty) &&
    isNonNegativeInteger(candidate.ceraPremiumQty) &&
    isNonNegativeInteger(candidate.ceraSimplesQty)
  )
}

function isValidHistoryRecord(value: unknown): value is HistoryRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const candidate = value as Record<string, unknown>

  const hasValidBaseFields =
    typeof candidate.id === 'number' &&
    Number.isFinite(candidate.id) &&
    typeof candidate.time === 'string' &&
    (typeof candidate.passportId === 'string' || typeof candidate.passportId === 'number') &&
    typeof candidate.total === 'number' &&
    Number.isFinite(candidate.total) &&
    typeof candidate.summary === 'string' &&
    typeof candidate.kitsText === 'string' &&
    typeof candidate.cerasText === 'string'

  if (!hasValidBaseFields) return false

  if (candidate.syncStatus !== undefined && !isValidSyncStatus(candidate.syncStatus)) {
    return false
  }

  if (candidate.webhookPayload !== undefined && !isValidWebhookPayload(candidate.webhookPayload)) {
    return false
  }

  return true
}

function readHistoryFromStorage(): HistoryRecord[] {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(HISTORY_STORAGE_KEY)
  } catch {
    return []
  }

  if (!raw) return []

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      localStorage.removeItem(HISTORY_STORAGE_KEY)
      return []
    }

    let recoveredPending = false

    const records = parsed
      .filter(isValidHistoryRecord)
      .slice(0, MAX_HISTORY_RECORDS)
      .map(record => {
        const nextStatus = record.syncStatus === 'pending' ? 'error' : record.syncStatus
        if (record.syncStatus === 'pending') {
          recoveredPending = true
        }

        return {
          ...record,
          passportId: String(record.passportId),
          syncStatus: nextStatus,
          webhookPayload: record.webhookPayload
            ? {
                ...record.webhookPayload,
                passportId: sanitizePositiveIntegerString(record.webhookPayload.passportId),
              }
            : undefined,
        }
      })

    if (recoveredPending) {
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(records))
      } catch {
        // Ignora erro de cota durante normalização pós-reload
      }
    }

    return records
  } catch {
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY)
    } catch {
      // Ignora caso localStorage esteja bloqueado
    }
    return []
  }
}

export interface UseHistoryOptions {
  onStorageError?: () => void
}

export function useHistory(options: UseHistoryOptions = {}) {
  const history = ref<HistoryRecord[]>([])

  const persistHistory = (): void => {
    if (history.value.length > MAX_HISTORY_RECORDS) {
      history.value = history.value.slice(0, MAX_HISTORY_RECORDS)
    }

    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.value))
    } catch {
      options.onStorageError?.()
    }
  }

  const loadHistory = (): void => {
    history.value = readHistoryFromStorage()
  }

  const addRecord = (record: HistoryRecord): void => {
    history.value.unshift(record)
    persistHistory()
  }

  const updateRecordStatus = (
    id: number,
    status: NonNullable<HistoryRecord['syncStatus']>,
    updateOptions?: { dropPayload?: boolean }
  ): void => {
    const record = history.value.find(item => item.id === id)
    if (!record) return

    record.syncStatus = status
    if (updateOptions?.dropPayload) {
      record.webhookPayload = undefined
    }
    persistHistory()
  }

  const clearHistory = (): void => {
    history.value = []
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY)
    } catch {
      // Ignora falha de acesso ao storage
    }
  }

  return {
    history,
    loadHistory,
    addRecord,
    updateRecordStatus,
    clearHistory,
  }
}
