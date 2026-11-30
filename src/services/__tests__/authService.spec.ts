import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  AUTH_STORAGE_KEYS,
  AuthError,
  exchangeOAuthCode,
  getAuthSession,
  resolveKnownApiErrorCode,
  sanitizeAvatarUrl,
  saveAuthSession,
} from '../authService'

describe('authService', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('valida URLs de avatar aceitando apenas HTTPS dos hosts do Discord', () => {
    expect(sanitizeAvatarUrl('https://cdn.discordapp.com/avatars/1/a.png')).toBe(
      'https://cdn.discordapp.com/avatars/1/a.png'
    )
    expect(sanitizeAvatarUrl('https://media.discordapp.net/attachments/1/a.png')).toBe(
      'https://media.discordapp.net/attachments/1/a.png'
    )
    expect(sanitizeAvatarUrl('http://cdn.discordapp.com/avatars/1/a.png')).toBe('')
    expect(sanitizeAvatarUrl('https://evil.example/track.png')).toBe('')
    expect(sanitizeAvatarUrl('javascript:alert(1)')).toBe('')
  })

  it('mapeia apenas códigos e prefixos conhecidos na allowlist fechada', () => {
    expect(resolveKnownApiErrorCode('expired_code')).toBe('expired_code')
    expect(resolveKnownApiErrorCode('  REQUIRE_APPROVAL: conta pendente')).toBe('require_approval')
    expect(resolveKnownApiErrorCode('REQUIRE_PROFILE: informe passaporte')).toBe('require_profile')
    expect(resolveKnownApiErrorCode('Acesse evil.site para desbloquear')).toBeNull()
  })

  it('faz rollback atômico se localStorage falhar no meio de saveAuthSession', () => {
    const originalSetItem = Storage.prototype.setItem
    let calls = 0
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string
    ) {
      calls++
      if (calls === 2) {
        throw new DOMException('Quota exceeded', 'QuotaExceededError')
      }
      return originalSetItem.call(this, key, value)
    })

    expect(() =>
      saveAuthSession({
        token: 'jwt-123',
        name: 'Gabriel',
      })
    ).toThrow(AuthError)

    expect(localStorage.getItem(AUTH_STORAGE_KEYS.token)).toBeNull()
    expect(getAuthSession().isAuthenticated).toBe(false)
  })

  it('executa exchangeOAuthCode sem Authorization e deduplica chamadas concorrentes por code', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ access_token: 'jwt-valido' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    )
    vi.stubGlobal('fetch', fetchMock)

    const [tokenA, tokenB] = await Promise.all([
      exchangeOAuthCode('code-unico'),
      exchangeOAuthCode('code-unico'),
    ])

    expect(tokenA).toBe('jwt-valido')
    expect(tokenB).toBe('jwt-valido')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const firstCall = fetchMock.mock.calls[0]
    if (!firstCall) {
      throw new Error('Esperava-se ao menos uma chamada para fetch.')
    }

    const [url, init] = firstCall
    expect(typeof url).toBe('string')
    expect(String(url).endsWith('/api/v1/auth/oauth/exchange')).toBe(true)
    expect(init?.method).toBe('POST')
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(JSON.parse(String(init?.body))).toEqual({
      code: 'code-unico',
      client: 'CALCULATOR',
    })
  })

  it('trata corpo JSON null sem lançar TypeError e mapeia erros HTTP de negócio', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('null', {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
    )

    await expect(exchangeOAuthCode('code-null')).rejects.toMatchObject({
      name: 'AuthError',
      code: 'invalid_response',
    })

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'REQUIRE_APPROVAL: pendente' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        })
      )
    )

    await expect(exchangeOAuthCode('code-approval')).rejects.toMatchObject({
      name: 'AuthError',
      code: 'require_approval',
    })
  })
})
