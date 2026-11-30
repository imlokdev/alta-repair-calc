<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { categories, mechanicsItems } from '../data/mechanics'
import type { CatalogCategory, HistoryRecord } from '../types'
import { useAuth } from '../composables/useAuth'
import { useCart, type CartSnapshot } from '../composables/useCart'
import { useHistory } from '../composables/useHistory'
import { useTheme } from '../composables/useTheme'
import { useToast } from '../composables/useToast'
import { ApiConfigError } from '../config/api'
import {
  isTimeoutError,
  sendCalculatorWebhook,
  WebhookHttpError,
} from '../services/webhookService'
import { sanitizePositiveIntegerString } from '../utils/inputHelpers'

import MechanicsSidebar from '../components/MechanicsSidebar.vue'
import CartSidebar from '../components/CartSidebar.vue'
import AppHeader from '../components/AppHeader.vue'
import ServiceCard from '../components/ServiceCard.vue'
import CheckoutBar from '../components/CheckoutBar.vue'
import HistoryModal from '../components/HistoryModal.vue'
import CalculatorModal from '../components/CalculatorModal.vue'
import ToastNotification from '../components/ToastNotification.vue'
import ReloginModal from '../components/ReloginModal.vue'

const SIDEBAR_PIN_KEY = 'alta_repair_sidebar_pinned'
const CART_PIN_KEY = 'alta_repair_cart_pinned'

const activeCategory = ref<CatalogCategory | ''>("KIT's")
const searchQuery = ref<string>('')
const showModal = ref<boolean>(false)
const showCalculator = ref<boolean>(false)
const highlightedRecordId = ref<number | null>(null)
const showReloginModal = ref<boolean>(false)
const reloginMessage = ref<string>('')
const isSidebarPinned = ref<boolean>(false)
const isCartPinned = ref<boolean>(false)
const checkoutBarRef = ref<InstanceType<typeof CheckoutBar> | null>(null)

const { isAuthenticated, getToken, login, logout } = useAuth()
const { isDarkMode, syncTheme, toggleTheme } = useTheme()
const { toasts, addToast, removeToast } = useToast()

const { history, loadHistory, addRecord, updateRecordStatus, clearHistory } = useHistory({
  onStorageError: () => {
    addToast({
      type: 'error',
      title: 'Armazenamento Cheio',
      message: 'Não foi possível salvar no navegador. Limpe o histórico para liberar espaço.',
    })
  },
})

const {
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
} = useCart()

const checkFailedCart = (): void => {
  if (!getToken()) return

  const failedCart = readFailedCartSnapshot()
  if (!failedCart) return

  addToast({
    type: 'info',
    title: 'Venda Interrompida',
    message: 'Detectamos uma venda que falhou devido à sessão expirada. Deseja restaurar?',
    clickable: false,
    action: {
      label: 'Restaurar Carrinho',
      onClick: async () => {
        await restoreFailedCartSnapshot(failedCart)
        addToast({
          type: 'success',
          title: 'Restaurado',
          message: 'Itens adicionados de volta ao carrinho!',
        })
      },
    },
  })
}

onMounted(() => {
  syncTheme()
  loadHistory()

  try {
    if (localStorage.getItem(SIDEBAR_PIN_KEY) === 'true') isSidebarPinned.value = true
    if (localStorage.getItem(CART_PIN_KEY) === 'true') isCartPinned.value = true
  } catch {
    // Ignora falha caso o acesso ao localStorage esteja bloqueado
  }

  checkFailedCart()
})

watch(isSidebarPinned, newVal => {
  try {
    localStorage.setItem(SIDEBAR_PIN_KEY, String(newVal))
  } catch {
    // Ignora falha de storage
  }
})

watch(isCartPinned, newVal => {
  try {
    localStorage.setItem(CART_PIN_KEY, String(newVal))
  } catch {
    // Ignora falha de storage
  }
})

const sidebarItems = computed(() => mechanicsItems.filter(item => item.category === 'MECÂNICA'))

const filteredItems = computed(() => {
  return mechanicsItems.filter(item => {
    if (item.category === 'MECÂNICA') return false
    if (searchQuery.value) {
      return item.name.toLowerCase().includes(searchQuery.value.toLowerCase())
    }
    if (!activeCategory.value) return true
    return item.category === activeCategory.value
  })
})

const handleLimpar = (silent = false): void => {
  clearCart()
  if (!silent) {
    addToast({
      type: 'info',
      title: 'Carrinho Limpo',
      message: 'Os itens selecionados foram removidos.',
    })
  }
}

const openHistoryWithHighlight = (id: number): void => {
  highlightedRecordId.value = id
  showModal.value = true
}

const handleWebhookError = (
  recordId: number,
  error: unknown,
  cartSnapshot?: CartSnapshot
): void => {
  if (error instanceof WebhookHttpError) {
    if (error.status === 401) {
      updateRecordStatus(recordId, 'error')
      logout()

      if (cartSnapshot) {
        saveFailedCartSnapshot(cartSnapshot)
      }

      const fallbackMessage = 'Sessão inválida ou sem permissão.'
      reloginMessage.value = (error.message || fallbackMessage).replace(
        /^(REQUIRE_APPROVAL|REQUIRE_PROFILE):\s*/,
        ''
      )
      showReloginModal.value = true
      return
    }

    if (error.status === 429) {
      updateRecordStatus(recordId, 'error')
      addToast({
        type: 'error',
        title: 'Muitas Requisições',
        message:
          error.message ||
          'Limite de envios atingido. Aguarde alguns instantes e reenvie pelo histórico.',
      })
      return
    }

    if (error.status >= 400 && error.status < 500) {
      updateRecordStatus(recordId, 'error', { dropPayload: true })
      addToast({
        type: 'error',
        title: 'Envio Rejeitado',
        message:
          error.message ||
          `O servidor rejeitou o envio (HTTP ${error.status}). Copie os textos manualmente no histórico.`,
      })
      return
    }

    updateRecordStatus(recordId, 'error')
    addToast({
      type: 'error',
      title: 'Erro no Servidor',
      message: 'O servidor apresentou instabilidade. Você pode tentar reenviar pelo histórico.',
    })
    return
  }

  updateRecordStatus(recordId, 'error')
  if (error instanceof ApiConfigError) {
    addToast({
      type: 'error',
      title: 'Erro de Configuração',
      message: 'URL da API não configurada.',
    })
  } else if (isTimeoutError(error)) {
    addToast({
      type: 'error',
      title: 'Tempo Esgotado',
      message: 'O servidor demorou para responder. Reenvie pelo histórico.',
    })
  } else {
    addToast({
      type: 'error',
      title: 'Erro de Sincronização',
      message: 'Falha ao enviar para o Discord. Você pode tentar reenviar no histórico.',
    })
  }
}

const handleFinalizar = (): void => {
  if (grandTotal.value === 0) return

  const normalizedPassport = sanitizePositiveIntegerString(passportId.value)
  if (!normalizedPassport) {
    showPassportWarning.value = true
    checkoutBarRef.value?.focusPassportInput()
    addToast({
      type: 'error',
      title: 'Aviso',
      message: 'Preencha um Passaporte válido (apenas números inteiros positivos)!',
    })
    return
  }

  const token = getToken()
  const orderData = buildOrderData(normalizedPassport)
  const recordId = Date.now()
  const willSyncWebhook = Boolean(token && orderData.hasWebhookItems)

  const record: HistoryRecord = {
    id: recordId,
    time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    passportId: normalizedPassport,
    total: grandTotal.value,
    summary: itemsInOrder.value,
    kitsText: orderData.kitsText,
    cerasText: orderData.cerasText,
    syncStatus: willSyncWebhook ? 'pending' : undefined,
    webhookPayload: willSyncWebhook ? orderData.payload : undefined,
  }

  addRecord(record)
  handleLimpar(true)

  const toastMessage = willSyncWebhook
    ? 'Atendimento registrado. Sincronizando com o Discord...'
    : token
      ? 'Atendimento salvo localmente no histórico.'
      : 'Salvo localmente no histórico. Copie os textos manualmente.'

  addToast({
    type: 'success',
    title: 'Venda Salva!',
    message: toastMessage,
    clickable: true,
    onClick: () => openHistoryWithHighlight(recordId),
  })

  if (willSyncWebhook && token) {
    sendCalculatorWebhook(orderData.payload, token)
      .then(() => {
        updateRecordStatus(recordId, 'success')
      })
      .catch((error: unknown) => {
        handleWebhookError(recordId, error, orderData.cartSnapshot)
      })
  }
}

const handleResend = (record: HistoryRecord): void => {
  if (record.syncStatus === 'pending') return

  const token = getToken()
  if (!token) {
    addToast({ type: 'error', title: 'Erro', message: 'Faça login para reenviar o log.' })
    return
  }
  if (!record.webhookPayload) return

  updateRecordStatus(record.id, 'pending')

  sendCalculatorWebhook(record.webhookPayload, token)
    .then(() => {
      updateRecordStatus(record.id, 'success')
      addToast({
        type: 'success',
        title: 'Reenviado',
        message: 'Log enviado com sucesso para o Discord!',
      })
    })
    .catch((error: unknown) => {
      handleWebhookError(record.id, error)
    })
}

const handleClearHistory = (): void => {
  clearHistory()
  addToast({
    type: 'info',
    title: 'Histórico Apagado',
    message: 'Todos os registros foram excluídos do navegador.',
  })
}

const handleLogin = (): void => {
  try {
    login()
  } catch (error) {
    addToast({
      type: 'error',
      title: 'Erro de Configuração',
      message: error instanceof Error ? error.message : 'URL da API não configurada.',
    })
  }
}
</script>

<template>
  <div
    class="h-screen flex flex-col bg-[#f4f6f8] dark:bg-[#0b0e14] transition-all duration-300 font-sans select-none overflow-hidden"
    :class="[
      isSidebarPinned ? 'md:pl-64 min-[1800px]:pl-0' : 'pl-0',
      isCartPinned ? 'md:pr-72 min-[1800px]:pr-0' : 'pr-0'
    ]"
  >
    <MechanicsSidebar
      :items="sidebarItems"
      :quantities="quantities"
      v-model:pinned="isSidebarPinned"
      @updateQuantity="updateQuantity"
    />

    <CartSidebar
      :items="mechanicsItems"
      :quantities="quantities"
      :getItemUnitPrice="getItemUnitPrice"
      v-model:pinned="isCartPinned"
      @updateQuantity="updateQuantity"
      @setQuantity="setQuantity"
    />

    <AppHeader
      v-model:searchQuery="searchQuery"
      :isDarkMode="isDarkMode"
      @toggleTheme="toggleTheme()"
      @openHistory="showModal = true"
      @openCalculator="showCalculator = true"
      @login="handleLogin"
    />

    <main class="flex-1 w-full max-w-7xl mx-auto px-4 flex flex-col gap-6 min-h-0">
      <div class="shrink-0 flex flex-wrap items-center gap-3">
        <button
          v-for="cat in categories"
          :key="cat"
          @click="activeCategory = activeCategory === cat ? '' : cat; searchQuery = ''"
          :class="[
            'cursor-pointer px-8 py-3 text-xs font-bold tracking-widest rounded-xl transition-all duration-200',
            activeCategory === cat && !searchQuery
              ? 'bg-[#ffca28] text-slate-900 shadow-lg shadow-yellow-500/20'
              : 'bg-transparent border border-slate-300 dark:border-gray-800 text-slate-500 dark:text-gray-500 hover:border-slate-400 dark:hover:border-gray-600'
          ]"
        >
          {{ cat }}
        </button>
      </div>

      <div class="flex-1 overflow-y-auto custom-scrollbar pr-2 pb-6 flex flex-col">
        <section
          v-if="filteredItems.length > 0"
          class="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-6 content-start mb-auto"
        >
          <ServiceCard
            v-for="item in filteredItems"
            :key="item.id"
            :item="item"
            :quantity="quantities[item.id] ?? 0"
            @updateQuantity="updateQuantity"
          />
        </section>
        <div v-else class="text-slate-500 dark:text-gray-500 text-sm mt-10 mb-auto">
          Nenhum serviço encontrado.
        </div>

        <footer
          class="mt-16 pb-2 w-full flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-gray-600 transition-colors"
        >
          <a
            href="https://github.com/imlokdev/alta-repair-calc"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center gap-2 hover:text-slate-900 dark:hover:text-white transition"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"
              />
            </svg>
            <span>Projeto Open Source</span>
          </a>
          <div class="hidden sm:block w-1 h-1 rounded-full bg-slate-300 dark:bg-gray-700"></div>
          <a
            href="https://github.com/imlokdev"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center gap-1 hover:text-[#ffca28] transition group"
          >
            <span>Desenvolvido por</span>
            <span class="text-slate-500 dark:text-gray-400 group-hover:text-[#ffca28] transition">
              Gabriel Santos
            </span>
          </a>
        </footer>
      </div>
    </main>

    <CheckoutBar
      ref="checkoutBarRef"
      :grandTotal="grandTotal"
      v-model:passportId="passportId"
      v-model:kmValue="kmValue"
      :showPassportWarning="showPassportWarning"
      @clear="handleLimpar(false)"
      @finalize="handleFinalizar"
    />

    <HistoryModal
      :show="showModal"
      :history="history"
      :highlightedId="highlightedRecordId"
      :isAuthenticated="isAuthenticated"
      @close="showModal = false; highlightedRecordId = null"
      @clearHistory="handleClearHistory"
      @notify="addToast"
      @resend="handleResend"
    />

    <CalculatorModal :show="showCalculator" @close="showCalculator = false" />

    <ToastNotification :toasts="toasts" @remove="removeToast" />

    <ReloginModal
      :show="showReloginModal"
      :message="reloginMessage"
      @login="handleLogin"
      @close="showReloginModal = false"
    />
  </div>
</template>
