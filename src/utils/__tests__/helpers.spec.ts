import { describe, expect, it, vi } from 'vitest'
import { formatCurrency } from '../formatters'
import {
  parsePositiveKm,
  preventInvalidChars,
  sanitizePositiveIntegerString,
} from '../inputHelpers'

describe('formatCurrency', () => {
  it('formata valores no padrão pt-BR com duas casas decimais', () => {
    expect(formatCurrency(0)).toBe('0,00')
    expect(formatCurrency(150)).toBe('150,00')
    expect(formatCurrency(4200.5)).toBe('4.200,50')
  })
})

describe('inputHelpers', () => {
  it('sanitiza apenas inteiros positivos seguros', () => {
    expect(sanitizePositiveIntegerString(' 1234 ')).toBe('1234')
    expect(sanitizePositiveIntegerString(42)).toBe('42')
    expect(sanitizePositiveIntegerString('0')).toBe('')
    expect(sanitizePositiveIntegerString('-5')).toBe('')
    expect(sanitizePositiveIntegerString('12.5')).toBe('')
    expect(sanitizePositiveIntegerString('abc')).toBe('')
    expect(sanitizePositiveIntegerString('Infinity')).toBe('')
    expect(sanitizePositiveIntegerString('99999999999999999999')).toBe('')
  })

  it('converte KM positivo válido e retorna 0 para entradas inválidas', () => {
    expect(parsePositiveKm('15')).toBe(15)
    expect(parsePositiveKm('0')).toBe(0)
    expect(parsePositiveKm('abc')).toBe(0)
    expect(parsePositiveKm(Infinity)).toBe(0)
  })

  it('bloqueia caracteres inválidos mas preserva atalhos com modificadores', () => {
    const blockedEvent = {
      key: '-',
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent
    preventInvalidChars(blockedEvent)
    expect(blockedEvent.preventDefault).toHaveBeenCalledOnce()

    const zoomShortcutEvent = {
      key: '-',
      ctrlKey: true,
      metaKey: false,
      altKey: false,
      preventDefault: vi.fn(),
    } as unknown as KeyboardEvent
    preventInvalidChars(zoomShortcutEvent)
    expect(zoomShortcutEvent.preventDefault).not.toHaveBeenCalled()
  })
})
