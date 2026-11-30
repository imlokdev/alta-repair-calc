import { onBeforeUnmount, ref } from 'vue'
import type { ToastMessage } from '../types'

export function useToast() {
  const toasts = ref<ToastMessage[]>([])
  const toastTimers = new Map<number, ReturnType<typeof setTimeout>>()
  let toastCounter = 0

  const removeToast = (id: number): void => {
    const timer = toastTimers.get(id)
    if (timer !== undefined) {
      clearTimeout(timer)
      toastTimers.delete(id)
    }
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  const addToast = (toast: Omit<ToastMessage, 'id'>): void => {
    const id = toastCounter++
    const wrappedOnClick = toast.onClick
      ? () => {
          toast.onClick?.()
          removeToast(id)
        }
      : undefined

    const wrappedAction = toast.action
      ? {
          ...toast.action,
          onClick: () => {
            toast.action?.onClick()
            removeToast(id)
          },
        }
      : undefined

    toasts.value.push({ ...toast, id, onClick: wrappedOnClick, action: wrappedAction })

    const duration = toast.action ? 10_000 : 5_000
    const timer = setTimeout(() => removeToast(id), duration)
    toastTimers.set(id, timer)
  }

  onBeforeUnmount(() => {
    toastTimers.forEach(timer => clearTimeout(timer))
    toastTimers.clear()
  })

  return {
    toasts,
    addToast,
    removeToast,
  }
}
