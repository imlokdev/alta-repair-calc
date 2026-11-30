import { beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { mechanicsItems } from '../../data/mechanics'
import { useCart } from '../useCart'
import { useHistory } from '../useHistory'

describe('useCart', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('sincroniza preço dinâmico de guinc_vei com kmValue e limpa KM ao zerar', async () => {
    const cart = useCart()
    const guincho = mechanicsItems.find(item => item.id === 'guinc_vei')
    if (!guincho) {
      throw new Error('Item guinc_vei não encontrado no catálogo.')
    }

    cart.kmValue.value = '10'
    await nextTick()

    expect(cart.quantities.value['guinc_vei']).toBe(1)
    expect(cart.getItemUnitPrice(guincho)).toBe(500)
    expect(cart.grandTotal.value).toBe(500)

    cart.setQuantity('guinc_vei', 0)
    expect(cart.kmValue.value).toBe('')
    expect(cart.grandTotal.value).toBe(0)
  })

  it('rejeita inteiros inseguros em setQuantity e snapshots sem itens', () => {
    const cart = useCart()
    cart.setQuantity('kit_ava', Number.MAX_SAFE_INTEGER + 10)
    expect(cart.quantities.value['kit_ava']).toBe(0)

    localStorage.setItem(
      'alta_repair_failed_cart',
      JSON.stringify({ quantities: { kit_ava: 0 }, passportId: '10', kmValue: '' })
    )
    expect(cart.readFailedCartSnapshot()).toBeNull()
    expect(localStorage.getItem('alta_repair_failed_cart')).toBeNull()
  })

  it('preserva guinc_vei ao restaurar snapshot sem kmValue mesmo quando kmValue anterior era > 0', async () => {
    const cart = useCart()
    cart.kmValue.value = '8'
    await nextTick()

    await cart.restoreFailedCartSnapshot({
      quantities: { guinc_vei: 2, kit_ava: 1 },
      passportId: '777',
      kmValue: '',
    })

    expect(cart.kmValue.value).toBe('')
    expect(cart.quantities.value['guinc_vei']).toBe(2)
    expect(cart.quantities.value['kit_ava']).toBe(1)
  })
})

describe('useHistory', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('recupera registros pending para error no reload e remove propriedades extras do payload', () => {
    localStorage.setItem(
      'alta_repair_history',
      JSON.stringify([
        {
          id: 1,
          time: '12:00',
          passportId: '999',
          total: 2200,
          summary: '1x Kit Avançado',
          kitsText: '1x Kit Avançado | ID: 999',
          cerasText: '',
          syncStatus: 'pending',
          webhookPayload: {
            passportId: '999',
            kitAvancadoQty: 1,
            ceraDeluxeQty: 0,
            ceraPremiumQty: 0,
            ceraSimplesQty: 0,
            extraField: 'should-be-stripped',
          },
        },
        {
          id: 2,
          time: '12:01',
          passportId: '100',
          total: 600,
          summary: 'inválido sem itens no webhook',
          kitsText: '',
          cerasText: '',
          syncStatus: 'error',
          webhookPayload: {
            passportId: '100',
            kitAvancadoQty: 0,
            ceraDeluxeQty: 0,
            ceraPremiumQty: 0,
            ceraSimplesQty: 0,
          },
        },
      ])
    )

    const { history, loadHistory } = useHistory()
    loadHistory()

    expect(history.value).toHaveLength(1)
    expect(history.value[0]?.syncStatus).toBe('error')
    expect(history.value[0]?.webhookPayload).toEqual({
      passportId: '999',
      kitAvancadoQty: 1,
      ceraDeluxeQty: 0,
      ceraPremiumQty: 0,
      ceraSimplesQty: 0,
    })
  })
})
