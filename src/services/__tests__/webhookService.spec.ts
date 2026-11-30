import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  sanitizeWebhookPayload,
  sendCalculatorWebhook,
  WebhookHttpError,
} from '../webhookService'

describe('webhookService', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('rejeita payloads sem itens válidos e remove propriedades extras do contrato', () => {
    expect(
      sanitizeWebhookPayload({
        passportId: '123',
        kitAvancadoQty: 0,
        ceraDeluxeQty: 0,
        ceraPremiumQty: 0,
        ceraSimplesQty: 0,
      })
    ).toBeNull()

    expect(
      sanitizeWebhookPayload({
        passportId: 'abc',
        kitAvancadoQty: 1,
        ceraDeluxeQty: 0,
        ceraPremiumQty: 0,
        ceraSimplesQty: 0,
      })
    ).toBeNull()

    const sanitized = sanitizeWebhookPayload({
      passportId: ' 456 ',
      kitAvancadoQty: 2,
      ceraDeluxeQty: 0,
      ceraPremiumQty: 1,
      ceraSimplesQty: 0,
      campoExtraIndevido: 'x',
    })

    expect(sanitized).toEqual({
      passportId: '456',
      kitAvancadoQty: 2,
      ceraDeluxeQty: 0,
      ceraPremiumQty: 1,
      ceraSimplesQty: 0,
    })
  })

  it('recusa token vazio ou payload sem itens sem disparar fetch', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      sendCalculatorWebhook(
        {
          passportId: '10',
          kitAvancadoQty: 1,
          ceraDeluxeQty: 0,
          ceraPremiumQty: 0,
          ceraSimplesQty: 0,
        },
        '   '
      )
    ).rejects.toBeInstanceOf(WebhookHttpError)

    await expect(
      sendCalculatorWebhook(
        {
          passportId: '10',
          kitAvancadoQty: 0,
          ceraDeluxeQty: 0,
          ceraPremiumQty: 0,
          ceraSimplesQty: 0,
        },
        'token-valido'
      )
    ).rejects.toMatchObject({ status: 400 })

    expect(fetchMock).not.toHaveBeenCalled()
  })
})
