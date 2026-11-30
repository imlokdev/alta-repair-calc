import { ref, watch, type Ref } from 'vue'

export function useDrawer(
  drawerRef: Ref<HTMLElement | null>,
  isPinned: () => boolean,
  onPinnedChange: (value: boolean) => void
) {
  const isOpen = ref(false)

  const togglePin = (): void => {
    const nextPinned = !isPinned()
    onPinnedChange(nextPinned)
    if (nextPinned) {
      isOpen.value = true
    }
  }

  const handleClickOutside = (event: MouseEvent): void => {
    if (!drawerRef.value) return
    if (event.target instanceof Node && !drawerRef.value.contains(event.target)) {
      isOpen.value = false
    }
  }

  watch(
    [isOpen, isPinned],
    ([open, pinned], _prev, onCleanup) => {
      if (open && !pinned) {
        document.addEventListener('click', handleClickOutside)
        onCleanup(() => {
          document.removeEventListener('click', handleClickOutside)
        })
      }
    },
    { immediate: true }
  )

  return {
    isOpen,
    togglePin,
  }
}
