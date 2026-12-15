// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest'
import {
  buildClearSessionCookie,
  buildSessionCookie,
  getAuthSecret,
  hasValidSession,
  readSessionCookie,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from './auth'

const SECRET = 'secreto-de-prueba-con-mas-de-32-caracteres'
const ORIGINAL_SECRET = process.env.AUTH_SECRET

afterEach(() => {
  if (ORIGINAL_SECRET === undefined) {
    delete process.env.AUTH_SECRET
  } else {
    process.env.AUTH_SECRET = ORIGINAL_SECRET
  }
})

describe('signSessionToken y verifySessionToken', () => {
  it('firma y verifica un token válido', async () => {
    const token = await signSessionToken(SECRET)

    await expect(verifySessionToken(token, SECRET)).resolves.toBe(true)
  })

  it('rechaza un token manipulado', async () => {
    const token = await signSessionToken(SECRET)
    const tampered = `${token.slice(0, -2)}xx`

    await expect(verifySessionToken(tampered, SECRET)).resolves.toBe(false)
  })

  it('rechaza un token expirado', async () => {
    const issued = new Date('2026-01-01T00:00:00.000Z')
    const token = await signSessionToken(SECRET, issued)
    const later = new Date(
      issued.getTime() + (SESSION_MAX_AGE_SECONDS + 1) * 1000,
    )

    await expect(verifySessionToken(token, SECRET, later)).resolves.toBe(false)
  })

  it('acepta el token justo antes de expirar', async () => {
    const issued = new Date('2026-01-01T00:00:00.000Z')
    const token = await signSessionToken(SECRET, issued)
    const almost = new Date(
      issued.getTime() + (SESSION_MAX_AGE_SECONDS - 60) * 1000,
    )

    await expect(verifySessionToken(token, SECRET, almost)).resolves.toBe(true)
  })

  it('rechaza un token firmado con otro secreto', async () => {
    const token = await signSessionToken(SECRET)

    await expect(
      verifySessionToken(token, 'otro-secreto-tambien-largo-para-probar'),
    ).resolves.toBe(false)
  })

  it('lanza al firmar con un secreto corto', async () => {
    await expect(signSessionToken('corto')).rejects.toThrow()
  })

  it('devuelve false al verificar con un secreto inválido', async () => {
    const token = await signSessionToken(SECRET)

    await expect(verifySessionToken(token, 'corto')).resolves.toBe(false)
    await expect(verifySessionToken(token, undefined)).resolves.toBe(false)
  })
})

describe('cookies', () => {
  it('construye la cookie de sesión con sus atributos', () => {
    const cookie = buildSessionCookie('token123')

    expect(cookie).toBe(
      `${SESSION_COOKIE_NAME}=token123; Max-Age=${SESSION_MAX_AGE_SECONDS}; Path=/; HttpOnly; Secure; SameSite=Lax`,
    )
  })

  it('construye la cookie de borrado con Max-Age=0', () => {
    const cookie = buildClearSessionCookie()

    expect(cookie).toContain(`${SESSION_COOKIE_NAME}=; Max-Age=0`)
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('Secure')
    expect(cookie).toContain('SameSite=Lax')
  })

  it('lee la cookie de sesión entre varias cookies', () => {
    expect(
      readSessionCookie(`otra=1; ${SESSION_COOKIE_NAME}=abc.def; ultima=2`),
    ).toBe('abc.def')
  })

  it('devuelve null si la cookie no está', () => {
    expect(readSessionCookie('otra=1; ultima=2')).toBeNull()
    expect(readSessionCookie(undefined)).toBeNull()
    expect(readSessionCookie('')).toBeNull()
    expect(readSessionCookie(`${SESSION_COOKIE_NAME}=`)).toBeNull()
  })
})

describe('getAuthSecret', () => {
  it('devuelve el secreto configurado', () => {
    process.env.AUTH_SECRET = SECRET

    expect(getAuthSecret()).toBe(SECRET)
  })

  it('lanza si falta el secreto', () => {
    delete process.env.AUTH_SECRET

    expect(() => getAuthSecret()).toThrow()
  })

  it('lanza si el secreto es corto', () => {
    process.env.AUTH_SECRET = 'corto'

    expect(() => getAuthSecret()).toThrow()
  })
})

describe('hasValidSession', () => {
  it('acepta una cookie de sesión válida', async () => {
    process.env.AUTH_SECRET = SECRET
    const token = await signSessionToken(SECRET)

    await expect(
      hasValidSession({ headers: { cookie: `foo=bar; sw_session=${token}` } }),
    ).resolves.toBe(true)
  })

  it('rechaza cuando no hay cookie', async () => {
    process.env.AUTH_SECRET = SECRET

    await expect(hasValidSession({ headers: {} })).resolves.toBe(false)
  })

  it('rechaza un token manipulado', async () => {
    process.env.AUTH_SECRET = SECRET

    await expect(
      hasValidSession({ headers: { cookie: 'sw_session=no-es-un-jwt' } }),
    ).resolves.toBe(false)
  })

  it('propaga el error si falta configuración', async () => {
    delete process.env.AUTH_SECRET

    await expect(
      hasValidSession({ headers: { cookie: 'sw_session=token' } }),
    ).rejects.toThrow()
  })
})
