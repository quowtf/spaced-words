import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest } from './api'

function fakeResponse(
  status: number,
  body: string,
): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => body,
  } as unknown as Response
}

function fetchMock(): ReturnType<typeof vi.fn> {
  const mock = vi.fn()
  vi.stubGlobal('fetch', mock)
  return mock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiRequest', () => {
  it('devuelve el JSON de una respuesta correcta', async () => {
    fetchMock().mockResolvedValue(
      fakeResponse(200, JSON.stringify({ authenticated: true })),
    )

    await expect(apiRequest('/api/session')).resolves.toEqual({
      authenticated: true,
    })
  })

  it('devuelve undefined si el cuerpo está vacío', async () => {
    fetchMock().mockResolvedValue(fakeResponse(204, ''))

    await expect(apiRequest('/api/logout')).resolves.toBeUndefined()
  })

  it('lanza ApiError con el mensaje del servidor', async () => {
    fetchMock().mockResolvedValue(
      fakeResponse(401, JSON.stringify({ error: 'Credenciales incorrectas.' })),
    )

    const error = await apiRequest('/api/login').catch((value: unknown) => value)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 401,
      message: 'Credenciales incorrectas.',
    })
  })

  it('lanza ApiError con mensaje genérico si el error no es JSON', async () => {
    fetchMock().mockResolvedValue(fakeResponse(500, '<html>error</html>'))

    await expect(apiRequest('/api/state')).rejects.toMatchObject({
      status: 500,
      message: 'La solicitud falló con el estado 500.',
    })
  })

  it('envía Content-Type JSON y credentials same-origin', async () => {
    const mock = fetchMock()
    mock.mockResolvedValue(fakeResponse(200, '{}'))

    await apiRequest('/api/login', { method: 'POST', body: '{"password":"x"}' })

    const init = mock.mock.calls[0][1] as RequestInit
    const headers = init.headers as Headers
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(init.credentials).toBe('same-origin')
  })

  it('respeta un Content-Type ya presente', async () => {
    const mock = fetchMock()
    mock.mockResolvedValue(fakeResponse(200, '{}'))

    await apiRequest('/api/state', {
      method: 'PUT',
      body: '{}',
      headers: { 'Content-Type': 'application/vnd.api+json' },
    })

    const init = mock.mock.calls[0][1] as RequestInit
    const headers = init.headers as Headers
    expect(headers.get('Content-Type')).toBe('application/vnd.api+json')
  })
})
