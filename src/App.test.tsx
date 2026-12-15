import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes } from './App'
import { AuthProvider } from './context/AuthContext'
import { createEmptyStudyData } from '../shared/studySchema'

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response
}

function stubFetch(
  handler: (path: string, init?: RequestInit) => Promise<Response>,
) {
  const mock = vi.fn(handler)
  vi.stubGlobal('fetch', mock)
  return mock
}

function renderApp(initialEntries: string[]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  )
}

function sessionMock(authenticated: boolean) {
  return stubFetch(async (path) => {
    if (path === '/api/session') {
      return jsonResponse(200, { authenticated })
    }
    if (path === '/api/state') {
      return jsonResponse(200, {
        data: createEmptyStudyData(),
        version: 1,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    }
    if (path === '/api/login') {
      return jsonResponse(200, { authenticated: true })
    }
    return jsonResponse(404, { error: 'No encontrado.' })
  })
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('rutas protegidas', () => {
  it('manda a /login a un visitante anónimo', async () => {
    sessionMock(false)

    renderApp(['/'])

    expect(await screen.findByLabelText('Contraseña')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('no redirige mientras la sesión está cargando', async () => {
    let resolveSession: (response: Response) => void = () => {}
    stubFetch(
      () =>
        new Promise<Response>((resolve) => {
          resolveSession = resolve
        }),
    )

    renderApp(['/'])

    expect(screen.getByText('Cargando…')).toBeInTheDocument()
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument()

    await act(async () => {
      resolveSession(jsonResponse(200, { authenticated: false }))
    })

    expect(await screen.findByLabelText('Contraseña')).toBeInTheDocument()
  })

  it('redirige a / un usuario autenticado que entra a /login', async () => {
    sessionMock(true)

    renderApp(['/login'])

    expect(
      await screen.findByRole('heading', { name: /Aprende palabras/i }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument()
  })

  it('mantiene funcionando una ficha con sesión', async () => {
    sessionMock(true)

    renderApp(['/palabra/idiosincrasia'])

    expect(
      await screen.findByRole('heading', { name: /idiosincrasia/i }),
    ).toBeInTheDocument()
  })
})

describe('formulario de login', () => {
  it('muestra un error con contraseña incorrecta y no navega', async () => {
    const user = userEvent.setup()
    stubFetch(async (path) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: false })
      }
      if (path === '/api/login') {
        return jsonResponse(401, { error: 'Credenciales incorrectas.' })
      }
      return jsonResponse(404, { error: 'No encontrado.' })
    })

    renderApp(['/'])

    const input = await screen.findByLabelText('Contraseña')
    await user.type(input, 'incorrecta')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Credenciales incorrectas.',
    )
    expect(screen.getByLabelText('Contraseña')).toHaveValue('incorrecta')
  })

  it('entra y vuelve a la ruta original', async () => {
    const user = userEvent.setup()
    sessionMock(false)

    renderApp(['/biblioteca'])

    const input = await screen.findByLabelText('Contraseña')
    await user.type(input, 'secreta')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(
      await screen.findByRole('heading', { name: 'Todas las palabras' }),
    ).toBeInTheDocument()
  })

  it('no permite enviar mientras la sesión sigue cargando', async () => {
    let resolveSession: (response: Response) => void = () => {}
    stubFetch(
      () =>
        new Promise<Response>((resolve) => {
          resolveSession = resolve
        }),
    )

    renderApp(['/'])

    const button = screen.queryByRole('button', { name: 'Entrar' })
    if (button) {
      expect(button).toBeDisabled()
    }

    await act(async () => {
      resolveSession(jsonResponse(200, { authenticated: false }))
    })

    const input = await screen.findByLabelText('Contraseña')
    await waitFor(() => expect(input).toBeEnabled())
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeDisabled()

    await userEvent.type(input, 'secreta')
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled()
  })
})
