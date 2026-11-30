<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useRoute, useRouter, type LocationQueryValue } from 'vue-router'
import { AuthError, exchangeOAuthCode, saveAuthSession } from '../services/authService'

const route = useRoute()
const router = useRouter()

let isUnmounted = false

onBeforeUnmount(() => {
  isUnmounted = true
})

const extractSingleQueryParam = (
  value: LocationQueryValue | LocationQueryValue[] | undefined
): string => {
  return typeof value === 'string' ? value.trim() : ''
}

const redirectToAuthError = async (error: unknown): Promise<void> => {
  if (isUnmounted) return

  const message =
    error instanceof AuthError && error.message
      ? error.message
      : 'Não foi possível concluir a autenticação. Tente novamente.'

  await router.replace({
    name: 'AuthError',
    query: { message },
  })
}

onMounted(async () => {
  const code = extractSingleQueryParam(route.query.code)
  const legacyToken = extractSingleQueryParam(route.query.token)
  const name = extractSingleQueryParam(route.query.name)
  const avatar = extractSingleQueryParam(route.query.avatar)
  const passport = extractSingleQueryParam(route.query.passaporte)

  // Remove imediatamente code/token e metadados da URL preservando o state do vue-router
  if (window.location.search) {
    window.history.replaceState(window.history.state, document.title, window.location.pathname)
  }

  if (code) {
    try {
      const accessToken = await exchangeOAuthCode(code)
      saveAuthSession({
        token: accessToken,
        name,
        avatar,
        passport,
      })
      if (!isUnmounted) {
        await router.replace('/')
      }
    } catch (error: unknown) {
      await redirectToAuthError(error)
    }
    return
  }

  // Fallback legado (?token=) mantido para migração sem downtime até desligamento na API (31/12/2026)
  if (legacyToken) {
    try {
      saveAuthSession({
        token: legacyToken,
        name,
        avatar,
        passport,
      })
    } catch (error: unknown) {
      await redirectToAuthError(error)
      return
    }
  }

  if (!isUnmounted) {
    await router.replace('/')
  }
})
</script>

<template>
  <div class="h-screen w-screen flex items-center justify-center bg-[#f4f6f8] dark:bg-[#0b0e14]">
    <div class="flex flex-col items-center gap-4">
      <div class="w-12 h-12 border-4 border-[#ffca28] border-t-transparent rounded-full animate-spin"></div>
      <p class="text-[#ffca28] font-bold tracking-widest uppercase text-sm">Sincronizando conta...</p>
    </div>
  </div>
</template>