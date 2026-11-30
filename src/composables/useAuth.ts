import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  AUTH_STORAGE_KEYS,
  AUTH_UPDATED_EVENT,
  clearAuthSession,
  getAuthSession,
  getAuthToken,
  redirectToDiscordLogin,
  type AuthSession,
} from '../services/authService'

const AUTH_STORAGE_KEY_SET = new Set<string>(Object.values(AUTH_STORAGE_KEYS))

const session = ref<AuthSession>(getAuthSession())
let subscriberCount = 0

function syncAuth(): void {
  session.value = getAuthSession()
}

function handleStorage(event: StorageEvent): void {
  if (event.key === null || AUTH_STORAGE_KEY_SET.has(event.key)) {
    syncAuth()
  }
}

export function useAuth() {
  let isSubscribed = false

  onMounted(() => {
    syncAuth()
    if (subscriberCount === 0) {
      window.addEventListener(AUTH_UPDATED_EVENT, syncAuth)
      window.addEventListener('storage', handleStorage)
    }
    subscriberCount++
    isSubscribed = true
  })

  onBeforeUnmount(() => {
    if (!isSubscribed) return
    isSubscribed = false
    subscriberCount = Math.max(0, subscriberCount - 1)
    if (subscriberCount === 0) {
      window.removeEventListener(AUTH_UPDATED_EVENT, syncAuth)
      window.removeEventListener('storage', handleStorage)
    }
  })

  return {
    isAuthenticated: computed(() => session.value.isAuthenticated),
    userName: computed(() => session.value.userName),
    userAvatar: computed(() => session.value.userAvatar),
    userPassport: computed(() => session.value.userPassport),
    getToken: getAuthToken,
    syncAuth,
    login: redirectToDiscordLogin,
    logout: clearAuthSession,
  }
}
