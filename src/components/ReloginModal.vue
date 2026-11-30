<script setup lang="ts">
defineProps<{
  show: boolean
  message: string
}>()

const emit = defineEmits<{
  (e: 'login'): void
  (e: 'close'): void
}>()
</script>

<template>
  <div
    v-if="show"
    class="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm"
  >
    <div
      class="bg-white dark:bg-[#151822] rounded-3xl shadow-2xl w-full max-w-sm p-6 text-center border border-slate-200 dark:border-[#1e2330]"
    >
      <div
        class="w-16 h-16 rounded-full bg-red-100 dark:bg-red-500/10 flex items-center justify-center mx-auto mb-4 border-4 border-red-50 dark:border-red-500/20"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-8 w-8 text-red-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
      </div>
      <h3 class="font-black text-lg text-slate-900 dark:text-white uppercase tracking-wider mb-2">
        Sessão Expirada
      </h3>
      <p class="text-xs text-slate-500 dark:text-gray-400 mb-6">
        {{ message || 'Sua sessão foi desconectada. Por favor, faça login novamente para continuar sincronizando.' }}
      </p>
      <div class="flex flex-col gap-3">
        <button
          @click="emit('login')"
          class="cursor-pointer w-full py-3 rounded-xl font-black text-xs uppercase tracking-widest text-white bg-[#5865F2] hover:bg-[#4752C4] transition shadow-lg shadow-[#5865F2]/20"
        >
          Fazer Login Novamente
        </button>
        <button
          @click="emit('close')"
          class="cursor-pointer w-full py-3 rounded-xl font-bold text-xs uppercase tracking-widest text-slate-500 hover:text-slate-700 dark:text-gray-400 dark:hover:text-white transition bg-slate-100 dark:bg-[#1e2330]"
        >
          Continuar Offline
        </button>
      </div>
    </div>
  </div>
</template>
