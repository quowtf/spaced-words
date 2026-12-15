// @vitest-environment node
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SESSION_COOKIE_NAME, signSessionToken } from '../auth'
import { loginHandler, logoutHandler, sessionHandler } from './auth'

const PASSWORD = 'contraseña-de-prueba-bien-larga'
const SECRET = 'secreto-de-prueba-con-mas-de-32-caracteres'
const ORIGINAL_PASSWORD = process.env.APP_PASSWORD
const ORIGINAL_SECRET = process.env.AUTH_SECRET

interface FakeResponse {
  res: VercelResponse
  headers: Record<string, string | string[] | number>
  statusCode: number | null
  payload: unknown
}

function createResponse(): FakeResponse {
  const fake: FakeResponse = {
    res: null as unknown as VercelResponse,
    headers: {},
    statusCode: null,
    payload: undefined,
  }

  const res = {
    setHeader(name: string, value: string | string[] | number) {
      fake.headers[name.toLowerCase()] = value
      return res
    },
    status(code: number) {
      fake.statusCode = code
      return res
    },
    json(body: unknown) {
      fake.payload = body
      return res
    },
  }

  fake.res = res as unknown as VercelResponse
  return fake
}

function createRequest(options: {
  method?: string
  body?: unknown
  origin?: string | null
  cookie?: string
}): VercelRequest {
  const headers: Record<string, string> = { host: 'example.com' }
  if (options.origin !== null) {
    headers.origin = options.origin ?? 'https://example.com'
  }
  if (options.cookie) {
    headers.cookie = options.cookie
  }

  return {
    method: options.method ?? 'POST',
    headers,
    body: options.body,
  } as unknown as VercelRequest
}

function cookieHeaderOf(fake: FakeResponse): string {
  return String(fake.headers['set-cookie'] ?? '')
}

beforeEach(() => {
  process.env.APP_PASSWORD = PASSWORD
  process.env.AUTH_SECRET = SECRET
})

afterEach(() => {
  vi.useRealTimers()
  if (ORIGINAL_PASSWORD === undefined) {
    delete process.env.APP_PASSWORD
  } else {
    process.env.APP_PASSWORD = ORIGINAL_PASSWORD
  }
  if (ORIGINAL_SECRET === undefined) {
    delete process.env.AUTH_SECRET
  } else {
    process.env.AUTH_SECRET = ORIGINAL_SECRET
  }
})

describe('loginHandler', () => {
  it('responde 405 con un método distinto', async () => {
    const fake = createResponse()

    await loginHandler(createRequest({ method: 'GET' }), fake.res)

    expect(fake.statusCode).toBe(405)
    expect(fake.payload).toEqual({ error: 'Método no permitido.' })
  })

  it('responde 403 sin origen válido', async () => {
    const fake = createResponse()

    await loginHandler(
      createRequest({ method: 'POST', origin: 'https://evil.com' }),
      fake.res,
    )

    expect(fake.statusCode).toBe(403)
    expect(fake.payload).toEqual({ error: 'Origen no permitido.' })
  })

  it('entra con la contraseña correcta y fija la cookie', async () => {
    const fake = createResponse()

    await loginHandler(
      createRequest({ method: 'POST', body: { password: PASSWORD } }),
      fake.res,
    )

    expect(fake.statusCode).toBe(200)
    expect(fake.payload).toEqual({ authenticated: true })
    const cookie = cookieHeaderOf(fake)
    expect(cookie).toContain(`${SESSION_COOKIE_NAME}=`)
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('Secure')
    expect(cookie).toContain('SameSite=Lax')
    expect(cookie).toContain('Max-Age=2592000')
  })

  it('responde 401 genérico con retardo y sin cookie', async () => {
    vi.useFakeTimers()
    const fake = createResponse()
    let settled = false

    const promise = loginHandler(
      createRequest({ method: 'POST', body: { password: 'incorrecta' } }),
      fake.res,
    ).then(() => {
      settled = true
    })

    await Promise.resolve()
    expect(settled).toBe(false)
    await vi.advanceTimersByTimeAsync(349)
    expect(settled).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    await promise

    expect(settled).toBe(true)
    expect(fake.statusCode).toBe(401)
    expect(fake.payload).toEqual({ error: 'Credenciales incorrectas.' })
    expect(fake.headers['set-cookie']).toBeUndefined()
  })

  it('responde 400 con un cuerpo inválido', async () => {
    const fake = createResponse()

    await loginHandler(
      createRequest({ method: 'POST', body: { password: 123 } }),
      fake.res,
    )

    expect(fake.statusCode).toBe(400)
    expect(fake.payload).toEqual({ error: 'Solicitud inválida.' })
  })

  it('responde 400 si el cuerpo no es JSON válido', async () => {
    const fake = createResponse()

    await loginHandler(
      createRequest({ method: 'POST', body: '{roto' }),
      fake.res,
    )

    expect(fake.statusCode).toBe(400)
  })

  it('responde 500 si falta APP_PASSWORD', async () => {
    delete process.env.APP_PASSWORD
    const fake = createResponse()

    await loginHandler(
      createRequest({ method: 'POST', body: { password: PASSWORD } }),
      fake.res,
    )

    expect(fake.statusCode).toBe(500)
    expect(fake.payload).toEqual({ error: 'Error interno.' })
  })

  it('responde 500 si AUTH_SECRET es inválido', async () => {
    process.env.AUTH_SECRET = 'corto'
    const fake = createResponse()

    await loginHandler(
      createRequest({ method: 'POST', body: { password: PASSWORD } }),
      fake.res,
    )

    expect(fake.statusCode).toBe(500)
    expect(fake.payload).toEqual({ error: 'Error interno.' })
  })

  it('responde 403 si falta Origin', async () => {
    const fake = createResponse()

    await loginHandler(
      createRequest({ method: 'POST', origin: null, body: { password: PASSWORD } }),
      fake.res,
    )

    expect(fake.statusCode).toBe(403)
  })
})

describe('logoutHandler', () => {
  it('expira la cookie y responde 200', async () => {
    const fake = createResponse()

    await logoutHandler(createRequest({ method: 'POST' }), fake.res)

    expect(fake.statusCode).toBe(200)
    expect(fake.payload).toEqual({ authenticated: false })
    expect(cookieHeaderOf(fake)).toContain('Max-Age=0')
  })

  it('no exige sesión válida', async () => {
    const fake = createResponse()

    await logoutHandler(createRequest({ method: 'POST' }), fake.res)

    expect(fake.statusCode).toBe(200)
  })

  it('responde 405 con un método distinto', async () => {
    const fake = createResponse()

    await logoutHandler(createRequest({ method: 'GET' }), fake.res)

    expect(fake.statusCode).toBe(405)
  })

  it('responde 403 sin origen válido', async () => {
    const fake = createResponse()

    await logoutHandler(
      createRequest({ method: 'POST', origin: 'https://evil.com' }),
      fake.res,
    )

    expect(fake.statusCode).toBe(403)
  })
})

describe('sessionHandler', () => {
  it('responde true con una cookie válida', async () => {
    const token = await signSessionToken(SECRET)
    const fake = createResponse()

    await sessionHandler(
      createRequest({
        method: 'GET',
        cookie: `${SESSION_COOKIE_NAME}=${token}`,
      }),
      fake.res,
    )

    expect(fake.statusCode).toBe(200)
    expect(fake.payload).toEqual({ authenticated: true })
  })

  it('responde false sin cookie', async () => {
    const fake = createResponse()

    await sessionHandler(createRequest({ method: 'GET' }), fake.res)

    expect(fake.statusCode).toBe(200)
    expect(fake.payload).toEqual({ authenticated: false })
  })

  it('responde false con un token manipulado', async () => {
    const fake = createResponse()

    await sessionHandler(
      createRequest({ method: 'GET', cookie: `${SESSION_COOKIE_NAME}=roto` }),
      fake.res,
    )

    expect(fake.payload).toEqual({ authenticated: false })
  })

  it('responde 405 con un método distinto', async () => {
    const fake = createResponse()

    await sessionHandler(createRequest({ method: 'POST' }), fake.res)

    expect(fake.statusCode).toBe(405)
  })

  it('responde 500 si falta AUTH_SECRET', async () => {
    delete process.env.AUTH_SECRET
    const fake = createResponse()

    await sessionHandler(createRequest({ method: 'GET' }), fake.res)

    expect(fake.statusCode).toBe(500)
    expect(fake.payload).toEqual({ error: 'Error interno.' })
  })
})
