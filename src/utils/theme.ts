const THEME_STORAGE_KEY = 'alta_repair_theme'

export function getStoredThemeIsDark(): boolean {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) !== 'light'
  } catch {
    return true
  }
}

export function applyTheme(isDark: boolean, persist = true): boolean {
  document.documentElement.classList.toggle('dark', isDark)

  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light')
    } catch {
      // Ignora erro caso localStorage esteja indisponível ou sem cota
    }
  }

  return isDark
}

export function initializeTheme(): boolean {
  return applyTheme(getStoredThemeIsDark(), false)
}
