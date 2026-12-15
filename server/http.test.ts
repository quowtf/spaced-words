// @vitest-environment node
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { describe, expect, it } from 'vitest'
import {
  hasValidOrigin,
  HttpError,
  readJsonBody,
  sendError,
  sendJson,
} from './http'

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

function requestWithBody(body: unknown): VercelRequest {
  return { body } as VercelRequest
}

describe('sendJson y sendError', () => {
  it('fija cabeceras, estado y cuerpo', () => {
    const fake = createResponse()

    sendJson(fake.res, 200, { ok: true })

    expect(fake.statusCode).toBe(200)
    expect(fake.payload).toEqual({ ok: true })
    expect(fake.headers['Content-Type']).toBe(
      'application/json; charset=utf-8',
    )
    expect(fake.headers['Cache-Control']).toBe('no-store')
  })

  it('sendError envuelve el mensaje en { error }', () => {
    const fake = createResponse()

    sendError(fake.res, 403, 'Origen no permitido.')

    expect(fake.statusCode).toBe(403)
    expect(fake.payload).toEqual({ error: 'Origen no permitido.' })
  })
})

describe('readJsonBody', () => {
  it('acepta un objeto ya parseado', async () => {
    const body = { password: 'secreta' }

    await expect(readJsonBody(requestWithBody(body))).resolves.toEqual(body)
  })

  it('parsea texto JSON', async () => {
    await expect(
      readJsonBody(requestWithBody('{"password":"secreta"}')),
    ).resolves.toEqual({ password: 'secreta' })
  })

  it('parsea un Buffer', async () => {
    const buffer = Buffer.from('{"version":1}', 'utf8')

    await expect(readJsonBody(requestWithBody(buffer))).resolves.toEqual({
      version: 1,
    })
  })

  it('rechaza JSON inválido con 400', async () => {
    await expect(readJsonBody(requestWithBody('{no-json'))).rejects.toMatchObject(
      { status: 400, message: 'Solicitud inválida.' },
    )
  })

  it('rechaza un cuerpo ausente con 400', async () => {
    await expect(readJsonBody(requestWithBody(undefined))).rejects.toBeInstanceOf(
      HttpError,
    )
    await expect(readJsonBody(requestWithBody(null))).rejects.toMatchObject({
      status: 400,
    })
  })

  it('rechaza texto que supera maxBytes con 413', async () => {
    await expect(
      readJsonBody(requestWithBody('{"a":"texto demasiado largo"}'), 10),
    ).rejects.toMatchObject({
      status: 413,
      message: 'El progreso es demasiado grande.',
    })
  })

  it('rechaza un objeto que supera maxBytes con 413', async () => {
    await expect(
      readJsonBody(requestWithBody({ a: 'x'.repeat(50) }), 10),
    ).rejects.toMatchObject({ status: 413 })
  })
})

describe('hasValidOrigin', () => {
  it('acepta el mismo host', () => {
    expect(
      hasValidOrigin({
        headers: { origin: 'https://example.com', host: 'example.com' },
      }),
    ).toBe(true)
  })

  it('acepta el host de x-forwarded-host', () => {
    expect(
      hasValidOrigin({
        headers: {
          origin: 'https://app.vercel.app',
          host: 'interno',
          'x-forwarded-host': 'app.vercel.app, otro.com',
        },
      }),
    ).toBe(true)
  })

  it('rechaza un host distinto', () => {
    expect(
      hasValidOrigin({
        headers: { origin: 'https://evil.com', host: 'example.com' },
      }),
    ).toBe(false)
  })

  it('rechaza cuando falta Origin', () => {
    expect(hasValidOrigin({ headers: { host: 'example.com' } })).toBe(false)
  })

  it('rechaza una URL inválida', () => {
    expect(
      hasValidOrigin({ headers: { origin: 'no-es-url', host: 'example.com' } }),
    ).toBe(false)
  })
})
