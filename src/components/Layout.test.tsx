import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { StudyProvider } from '../context/StudyContext'
import { createEmptyStudyData } from '../lib/srs'
import { Layout } from './Layout'

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response
}

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <AuthProvider>
        <StudyProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<p>Contenido de prueba</p>} />
            </Route>
          </Routes>
        </StudyProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

function stubFetch(stateData = createEmptyStudyData()) {
  const mock = vi.fn(async (path: string) => {
    if (path === '/api/session') {
      return jsonResponse(200, { authenticated: true })
    }
    if (path === '/api/state') {
      return jsonResponse(200, {
        data: stateData,
        version: 1,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    }
    if (path === '/api/logout') {
      return jsonResponse(200, { authenticated: false })
    }
    return jsonResponse(404, { error: 'No encontrado.' })
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Layout', () => {
  it('muestra la navegación y la racha', async () => {
    const data = createEmptyStudyData()
    data.streak = {
      current: 3,
      longest: 3,
      lastStudyDate: '2026-12-14',
    }
    stubFetch(data)

    renderLayout()

    expect(await screen.findByText('3 días')).toBeInTheDocument()
    expect(screen.getAllByText('Inicio').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Biblioteca').length).toBeGreaterThan(0)
  })

  it('pulsa Cerrar sesión y llama al endpoint', async () => {
    const user = userEvent.setup()
    const mock = stubFetch()
    renderLayout()

    const button = await screen.findByRole('button', { name: 'Cerrar sesión' })
    await user.click(button)

    await waitFor(() =>
      expect(mock).toHaveBeenCalledWith('/api/logout', expect.anything()),
    )
  })

  it('muestra el pie de progreso en la cuenta y no el texto antiguo', async () => {
    stubFetch()
    renderLayout()

    await screen.findByRole('button', { name: 'Cerrar sesión' })

    expect(
      screen.getByText('Progreso guardado en tu cuenta.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Progreso guardado solo en este navegador.'),
    ).not.toBeInTheDocument()
  })
})
