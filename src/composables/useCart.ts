import { computed, nextTick, ref, watch } from 'vue'
import { mechanicsItems } from '../data/mechanics'
import type { MechanicItem, WebhookPayload } from '../types'
import { parsePositiveKm, sanitizePositiveIntegerString } from '../utils/inputHelpers'

const FAILED_CART_STORAGE_KEY = 'alta_repair_failed_cart'
const GUINCHO_ITEM_ID = 'guinc_vei'
const KM_RATE = 50

export interface CartSnapshot {
  quantities: Record<string, number>
  passportId: string
  kmValue: string
}

export interface FinalizeOrderData {
  payload: WebhookPayload
  cartSnapshot: CartSnapshot
  kitsText: string
  cerasText: string
  hasWebhookItems: boolean
}

function createInitialQuantities(): Record<string, number> {
  return mechanicsItems.reduce<Record<string, number>>((acc, item) => {
    acc[item.id] = 0
    return acc
  }, {})
}

export function useCart() {
  const quantities = ref<Record<string, number>>(createInitialQuantities())
  const passportId = ref<string>('')
  const kmValue = ref<string>('')
  const showPassportWarning = ref<boolean>(false)

  let isRestoringCart = false

  watch(passportId, () => {
    if (passportId.value) {
      showPassportWarning.value = false
    }
  })

  watch(kmValue, newVal => {
    if (isRestoringCart) return
    const km = parsePositiveKm(newVal)
    if (Number.isFinite(km) && km > 0) {
      if ((quantities.value[GUINCHO_ITEM_ID] ?? 0) === 0) {
        quantities.value[GUINCHO_ITEM_ID] = 1
      }
    } else {
      quantities.value[GUINCHO_ITEM_ID] = 0
    }
  })

  const getItemUnitPrice = (item: MechanicItem): number => {
    const km = parsePositiveKm(kmValue.value)
    if (item.id === GUINCHO_ITEM_ID && Number.isFinite(km) && km > 0) {
      const dynamicPrice = km * KM_RATE
      if (Number.isFinite(dynamicPrice)) {
        return dynamicPrice
      }
    }
    return item.price
  }

  const grandTotal = computed<number>(() => {
    return mechanicsItems.reduce((total, item) => {
      const qty = quantities.value[item.id] ?? 0
      return total + qty * getItemUnitPrice(item)
    }, 0)
  })

  const itemsInOrder = computed<string>(() => {
    const selected = mechanicsItems.filter(item => (quantities.value[item.id] ?? 0) > 0)
    return selected.length === 0
      ? 'Nenhum item...'
      : selected.map(item => `${quantities.value[item.id]}x ${item.outputName}`).join(', ')
  })

  const updateQuantity = (itemId: string, change: number): void => {
    const next = (quantities.value[itemId] ?? 0) + change
    if (Number.isSafeInteger(next) && next >= 0) {
      quantities.value[itemId] = next
      if (itemId === GUINCHO_ITEM_ID && next === 0 && kmValue.value !== '') {
        kmValue.value = ''
      }
    }
  }

  const setQuantity = (itemId: string, value: number): void => {
    if (Number.isSafeInteger(value) && value >= 0) {
      quantities.value[itemId] = value
      if (itemId === GUINCHO_ITEM_ID && value === 0 && kmValue.value !== '') {
        kmValue.value = ''
      }
    }
  }

  const clearCart = (): void => {
    mechanicsItems.forEach(item => {
      quantities.value[item.id] = 0
    })
    passportId.value = ''
    kmValue.value = ''
    showPassportWarning.value = false
  }

  const buildOrderData = (normalizedPassport: string): FinalizeOrderData => {
    const payload: WebhookPayload = {
      passportId: normalizedPassport,
      kitAvancadoQty: quantities.value['kit_ava'] ?? 0,
      ceraDeluxeQty: quantities.value['cera_del'] ?? 0,
      ceraPremiumQty: quantities.value['cera_pre'] ?? 0,
      ceraSimplesQty: quantities.value['cera_sim'] ?? 0,
    }

    const cartSnapshot: CartSnapshot = {
      quantities: { ...quantities.value },
      passportId: normalizedPassport,
      kmValue: sanitizePositiveIntegerString(kmValue.value),
    }

    const kitsLines: string[] = []
    if (payload.kitAvancadoQty > 0) {
      kitsLines.push(`${payload.kitAvancadoQty}x Kit Avançado | ID: ${normalizedPassport}`)
    }

    const cerasLines: string[] = []
    mechanicsItems.forEach(item => {
      const qty = quantities.value[item.id] ?? 0
      if (qty > 0 && item.isCera) {
        cerasLines.push(`${qty}x ${item.outputName}`)
      }
    })

    const header = `ID: ${normalizedPassport}\n\n`
    const hasWebhookItems =
      payload.kitAvancadoQty > 0 ||
      payload.ceraDeluxeQty > 0 ||
      payload.ceraPremiumQty > 0 ||
      payload.ceraSimplesQty > 0

    return {
      payload,
      cartSnapshot,
      kitsText: kitsLines.join('\n'),
      cerasText: cerasLines.length > 0 ? header + cerasLines.join('\n') : '',
      hasWebhookItems,
    }
  }

  const saveFailedCartSnapshot = (snapshot: CartSnapshot): void => {
    try {
      localStorage.setItem(FAILED_CART_STORAGE_KEY, JSON.stringify(snapshot))
    } catch {
      // Ignora falha de cota no backup de carrinho
    }
  }

  const readFailedCartSnapshot = (): CartSnapshot | null => {
    let raw: string | null = null
    try {
      raw = localStorage.getItem(FAILED_CART_STORAGE_KEY)
    } catch {
      return null
    }

    if (!raw) return null

    try {
      const parsed: unknown = JSON.parse(raw)
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        localStorage.removeItem(FAILED_CART_STORAGE_KEY)
        return null
      }

      const candidate = parsed as Record<string, unknown>
      const rawQuantities = candidate.quantities
      if (typeof rawQuantities !== 'object' || rawQuantities === null || Array.isArray(rawQuantities)) {
        localStorage.removeItem(FAILED_CART_STORAGE_KEY)
        return null
      }

      const sanitizedQuantities: Record<string, number> = {}
      let hasSelectedItems = false
      const qtyRecord = rawQuantities as Record<string, unknown>
      for (const item of mechanicsItems) {
        if (Object.hasOwn(qtyRecord, item.id)) {
          const value = qtyRecord[item.id]
          if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
            const floored = Math.floor(value)
            if (Number.isSafeInteger(floored)) {
              sanitizedQuantities[item.id] = floored
              if (floored > 0) {
                hasSelectedItems = true
              }
            }
          }
        }
      }

      if (!hasSelectedItems) {
        localStorage.removeItem(FAILED_CART_STORAGE_KEY)
        return null
      }

      return {
        quantities: sanitizedQuantities,
        passportId: sanitizePositiveIntegerString(candidate.passportId),
        kmValue: sanitizePositiveIntegerString(candidate.kmValue),
      }
    } catch {
      try {
        localStorage.removeItem(FAILED_CART_STORAGE_KEY)
      } catch {
        // Ignora erro de storage
      }
      return null
    }
  }

  const restoreFailedCartSnapshot = async (snapshot: CartSnapshot): Promise<void> => {
    isRestoringCart = true
    try {
      kmValue.value = snapshot.kmValue
      passportId.value = snapshot.passportId
      for (const item of mechanicsItems) {
        quantities.value[item.id] = snapshot.quantities[item.id] ?? 0
      }
      await nextTick()
    } finally {
      isRestoringCart = false
    }

    try {
      localStorage.removeItem(FAILED_CART_STORAGE_KEY)
    } catch {
      // Ignora falha de storage
    }
  }

  return {
    quantities,
    passportId,
    kmValue,
    showPassportWarning,
    getItemUnitPrice,
    grandTotal,
    itemsInOrder,
    updateQuantity,
    setQuantity,
    clearCart,
    buildOrderData,
    saveFailedCartSnapshot,
    readFailedCartSnapshot,
    restoreFailedCartSnapshot,
  }
}
