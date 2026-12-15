// @vitest-environment node
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SESSION_COOKIE_NAME, signSessionToken } from '../auth'
import { createMemoryStateStore } from '../stateStore'
import { createEmptyStudyData } from '../../shared/studySchema'
import type { StudyData } from '../../src/types/study'
import { handleState } from './state'

const SECRET = 'secreto-de-prueba-con-mas-de-32-caracteres'
const ORIGINAL_SECRET = process.env.AUTH_SECRET

interface FakeResponse {
  res: VercelResponse
  headers: Record<string, string>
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
    setHeader(name: string, value: string) {
      fake.headers[name] = value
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
  cookie?: string
  body?: unknown
  origin?: string | null
}): VercelRequest {
  const headers: Record<string, string> = { host: 'example.com' }
  if (options.cookie) {
    headers.cookie = options.cookie
  }
  if (options.origin !== null) {
    headers.origin = options.origin ?? 'https://example.com'
  }

  return {
    method: options.method ?? 'GET',
    headers,
    body: options.body,
  } as unknown as VercelRequest
}

async function sessionCookie(): Promise<string> {
  const token = await signSessionToken(SECRET)
  return `${SESSION_COOKIE_NAME}=${token}`
}

function sampleData(): StudyData {
  return {
    ...createEmptyStudyData(),
    introducedWordIds: ['idiosincrasia'],
  }
}

beforeEach(() => {
  process.env.AUTH_SECRET = SECRET
})

afterEach(() => {
  if (ORIGINAL_SECRET === undefined) {
    delete process.env.AUTH_SECRET
  } else {
    process.env.AUTH_SECRET = ORIGINAL_SECRET
  }
})

describe('handleState GET', () => {
  it('responde 401 sin sesión', async () => {
    const fake = createResponse()

    await handleState(
      createRequest({ method: 'GET' }),
      fake.res,
      createMemoryStateStore(),
    )

    expect(fake.statusCode).toBe(401)
    expect(fake.payload).toEqual({ error: 'No autenticado.' })
  })

  it('crea y devuelve una fila vacía si no existe', async () => {
    const fake = createResponse()

    await handleState(
      createRequest({ method: 'GET', cookie: await sessionCookie() }),
      fake.res,
      createMemoryStateStore(),
    )

    expect(fake.statusCode).toBe(200)
    expect(fake.payload).toMatchObject({
      data: createEmptyStudyData(),
      version: 1,
    })
    const payload = fake.payload as { updatedAt: string }
    expect(Number.isNaN(Date.parse(payload.updatedAt))).toBe(false)
  })

  it('devuelve la fila existente sin modificarla', async () => {
    const data = sampleData()
    const updatedAt = '2026-12-01T10:00:00.000Z'
    const store = createMemoryStateStore({ data, version: 7, updatedAt })
    const fake = createResponse()

    await handleState(
      createRequest({ method: 'GET', cookie: await sessionCookie() }),
      fake.res,
      store,
    )

    expect(fake.statusCode).toBe(200)
    expect(fake.payload).toEqual({ data, version: 7, updatedAt })
  })

  it('fija Content-Type y Cache-Control: no-store', async () => {
    const fake = createResponse()

    await handleState(
      createRequest({ method: 'GET', cookie: await sessionCookie() }),
      fake.res,
      createMemoryStateStore(),
    )

    expect(fake.headers['Content-Type']).toBe(
      'application/json; charset=utf-8',
    )
    expect(fake.headers['Cache-Control']).toBe('no-store')
  })

  it('responde 500 si la configuración de auth es inválida', async () => {
    delete process.env.AUTH_SECRET
    const fake = createResponse()

    await handleState(
      createRequest({ method: 'GET', cookie: 'sw_session=token' }),
      fake.res,
      createMemoryStateStore(),
    )

    expect(fake.statusCode).toBe(500)
    expect(fake.payload).toEqual({ error: 'Error interno.' })
  })

  it('responde 405 con un método no permitido', async () => {
    const fake = createResponse()

    await handleState(
      createRequest({ method: 'DELETE' }),
      fake.res,
      createMemoryStateStore(),
    )

    expect(fake.statusCode).toBe(405)
    expect(fake.payload).toEqual({ error: 'Método no permitido.' })
  })
})

describe('handleState PUT', () => {
  async function putRequest(
    store: ReturnType<typeof createMemoryStateStore>,
    body: unknown,
    options: { cookie?: string; origin?: string | null } = {},
  ) {
    const fake = createResponse()
    await handleState(
      createRequest({
        method: 'PUT',
        cookie: options.cookie ?? (await sessionCookie()),
        origin: options.origin,
        body,
      }),
      fake.res,
      store,
    )
    return fake
  }

  it('guarda los datos e incrementa la versión', async () => {
    const store = createMemoryStateStore()
    await store.getOrCreate()
    const data = sampleData()

    const fake = await putRequest(store, { data, version: 1 })

    expect(fake.statusCode).toBe(200)
    expect(fake.payload).toMatchObject({ version: 2 })
    expect(
      Number.isNaN(Date.parse((fake.payload as { updatedAt: string }).updatedAt)),
    ).toBe(false)

    const row = await store.getOrCreate()
    expect(row.version).toBe(2)
    expect(row.data).toEqual(data)
  })

  it('rechaza una versión vieja con 409 sin modificar la fila', async () => {
    const data = sampleData()
    const store = createMemoryStateStore({
      data,
      version: 3,
      updatedAt: '2026-12-01T10:00:00.000Z',
    })

    const fake = await putRequest(store, {
      data: { ...data, introducedWordIds: ['otra'] },
      version: 2,
    })

    expect(fake.statusCode).toBe(409)
    expect(fake.payload).toEqual({ error: 'Conflicto de versión.' })
    const row = await store.getOrCreate()
    expect(row.version).toBe(3)
    expect(row.data).toEqual(data)
  })

  it('responde 400 con cuerpos inválidos', async () => {
    const store = createMemoryStateStore()
    await store.getOrCreate()
    const data = sampleData()

    const bodies = [
      { version: 1 },
      { data, version: 0 },
      { data, version: '1' },
      { data: { ...data, version: 2 }, version: 1 },
      { data, version: 1, extra: true },
    ]

    for (const body of bodies) {
      const fake = await putRequest(store, body)
      expect(fake.statusCode).toBe(400)
      expect(fake.payload).toEqual({ error: 'Solicitud inválida.' })
    }
  })

  it('responde 401 sin sesión', async () => {
    const store = createMemoryStateStore()
    const fake = createResponse()

    await handleState(
      createRequest({ method: 'PUT', body: { data: sampleData(), version: 1 } }),
      fake.res,
      store,
    )

    expect(fake.statusCode).toBe(401)
    expect(fake.payload).toEqual({ error: 'No autenticado.' })
  })

  it('responde 403 con origen inválido o ausente', async () => {
    const store = createMemoryStateStore()
    await store.getOrCreate()

    const bad = await putRequest(
      store,
      { data: sampleData(), version: 1 },
      { origin: 'https://evil.com' },
    )
    expect(bad.statusCode).toBe(403)
    expect(bad.payload).toEqual({ error: 'Origen no permitido.' })

    const missing = await putRequest(
      store,
      { data: sampleData(), version: 1 },
      { origin: null },
    )
    expect(missing.statusCode).toBe(403)
  })

  it('responde 413 con un cuerpo mayor de 512 KB', async () => {
    const store = createMemoryStateStore()
    await store.getOrCreate()

    const fake = await putRequest(store, {
      data: sampleData(),
      version: 1,
      padding: 'x'.repeat(600 * 1024),
    })

    expect(fake.statusCode).toBe(413)
    expect(fake.payload).toEqual({ error: 'El progreso es demasiado grande.' })
  })

  it('tras un PUT correcto, GET devuelve los datos y la versión nuevos', async () => {
    const store = createMemoryStateStore()
    await store.getOrCreate()
    const data = sampleData()
    const cookie = await sessionCookie()

    await handleState(
      createRequest({ method: 'PUT', cookie, body: { data, version: 1 } }),
      createResponse().res,
      store,
    )

    const fake = createResponse()
    await handleState(
      createRequest({ method: 'GET', cookie }),
      fake.res,
      store,
    )

    expect(fake.statusCode).toBe(200)
    expect(fake.payload).toMatchObject({ data, version: 2 })
  })

  it('responde 405 con un método no permitido', async () => {
    const fake = createResponse()

    await handleState(
      createRequest({ method: 'PATCH', cookie: await sessionCookie() }),
      fake.res,
      createMemoryStateStore(),
    )

    expect(fake.statusCode).toBe(405)
  })
})
