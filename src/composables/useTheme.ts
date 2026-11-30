import { ref } from 'vue'
import { applyTheme, getStoredThemeIsDark } from '../utils/theme'

const isDarkMode = ref<boolean>(getStoredThemeIsDark())

export function useTheme() {
  const syncTheme = (): void => {
    isDarkMode.value = applyTheme(getStoredThemeIsDark(), false)
  }

  const toggleTheme = (dark?: boolean): void => {
    isDarkMode.value = applyTheme(dark ?? !isDarkMode.value, true)
  }

  return {
    isDarkMode,
    syncTheme,
    toggleTheme,
  }
}
