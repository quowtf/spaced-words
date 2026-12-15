import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext'

const AUTH_FLAG_KEY = 'spaced-words:v1:auth'

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response
}

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>
}

function stubFetch(
  handler: (path: string, init?: RequestInit) => Promise<Response>,
) {
  const mock = vi.fn(handler)
  vi.stubGlobal('fetch', mock)
  return mock
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AuthProvider al montar', () => {
  it('pasa a authenticated y guarda la bandera con sesión válida', async () => {
    stubFetch(async () => jsonResponse(200, { authenticated: true }))

    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('authenticated'))
    expect(window.localStorage.getItem(AUTH_FLAG_KEY)).toBe('1')
  })

  it('pasa a anonymous y limpia la bandera sin sesión', async () => {
    window.localStorage.setItem(AUTH_FLAG_KEY, '1')
    stubFetch(async () => jsonResponse(200, { authenticated: false }))

    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => expect(result.current.status).toBe('anonymous'))
    expect(window.localStorage.getItem(AUTH_FLAG_KEY)).toBeNull()
  })

  it('pasa a anonymous con 401 aunque exista la bandera', async () => {
    window.localStorage.setItem(AUTH_FLAG_KEY, '1')
    stubFetch(async () => jsonResponse(401, { error: 'No autenticado.' }))

    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => expect(result.current.status).toBe('anonymous'))
    expect(window.localStorage.getItem(AUTH_FLAG_KEY)).toBeNull()
  })

  it('usa la bandera si la red falla', async () => {
    window.localStorage.setItem(AUTH_FLAG_KEY, '1')
    stubFetch(async () => {
      throw new TypeError('Failed to fetch')
    })

    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => expect(result.current.status).toBe('authenticated'))
  })

  it('pasa a anonymous si la red falla sin bandera', async () => {
    stubFetch(async () => {
      throw new TypeError('Failed to fetch')
    })

    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => expect(result.current.status).toBe('anonymous'))
  })

  it('usa la bandera ante un error 5xx', async () => {
    window.localStorage.setItem(AUTH_FLAG_KEY, '1')
    stubFetch(async () => jsonResponse(500, { error: 'Error interno.' }))

    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => expect(result.current.status).toBe('authenticated'))
  })
})

describe('login', () => {
  it('entra con la contraseña correcta', async () => {
    stubFetch(async (path) => {
      if (path === '/api/login') {
        return jsonResponse(200, { authenticated: true })
      }
      return jsonResponse(200, { authenticated: false })
    })

    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.status).toBe('anonymous'))

    let outcome: unknown
    await act(async () => {
      outcome = await result.current.login('secreta')
    })

    expect(outcome).toEqual({ ok: true })
    expect(result.current.status).toBe('authenticated')
    expect(window.localStorage.getItem(AUTH_FLAG_KEY)).toBe('1')
  })

  it('devuelve el mensaje del servidor con 401', async () => {
    stubFetch(async (path) => {
      if (path === '/api/login') {
        return jsonResponse(401, { error: 'Credenciales incorrectas.' })
      }
      return jsonResponse(200, { authenticated: false })
    })

    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.status).toBe('anonymous'))

    let outcome: unknown
    await act(async () => {
      outcome = await result.current.login('incorrecta')
    })

    expect(outcome).toEqual({
      ok: false,
      error: 'Credenciales incorrectas.',
    })
    expect(result.current.status).toBe('anonymous')
    expect(window.localStorage.getItem(AUTH_FLAG_KEY)).toBeNull()
  })
})

describe('logout y markAnonymous', () => {
  it('cierra sesión y limpia la bandera aunque falle la petición', async () => {
    window.localStorage.setItem(AUTH_FLAG_KEY, '1')
    const mock = stubFetch(async (path) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      throw new TypeError('Failed to fetch')
    })

    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.status).toBe('authenticated'))

    await act(async () => {
      await result.current.logout()
    })

    expect(result.current.status).toBe('anonymous')
    expect(window.localStorage.getItem(AUTH_FLAG_KEY)).toBeNull()
    expect(mock).toHaveBeenCalledWith('/api/logout', expect.anything())
  })

  it('markAnonymous limpia la bandera y deja anonymous', async () => {
    window.localStorage.setItem(AUTH_FLAG_KEY, '1')
    stubFetch(async () => jsonResponse(200, { authenticated: true }))

    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.status).toBe('authenticated'))

    act(() => {
      result.current.markAnonymous()
    })

    expect(result.current.status).toBe('anonymous')
    expect(window.localStorage.getItem(AUTH_FLAG_KEY)).toBeNull()
  })
})
