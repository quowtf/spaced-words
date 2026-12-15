import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createEmptyStudyData } from '../../shared/studySchema'
import { AuthProvider } from '../context/AuthContext'
import { StudyProvider, useStudy } from '../context/StudyContext'
import { loadCache } from '../lib/cache'
import { STORAGE_KEY } from '../lib/storage'
import type { StudyData } from '../types/study'
import { ImportProgressBanner } from './ImportProgressBanner'
import { jsonResponse } from '../test/study'

function legacyData(): StudyData {
  return {
    ...createEmptyStudyData(),
    introducedWordIds: ['quintaesencial'],
  }
}

function serverData(): StudyData {
  return {
    ...createEmptyStudyData(),
    introducedWordIds: ['idiosincrasia'],
  }
}

function Probe() {
  const { data, persistenceMode, startSession } = useStudy()

  return (
    <div>
      <span data-testid="mode">{persistenceMode}</span>
      <span data-testid="introduced">{data.introducedWordIds.length}</span>
      <button type="button" onClick={() => startSession()}>
        cambiar
      </button>
    </div>
  )
}

function setup(options: {
  data?: StudyData
  putError?: boolean
  putStatus?: number
} = {}) {
  const data = options.data ?? createEmptyStudyData()
  const mock = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/session') {
      return jsonResponse(200, { authenticated: true })
    }
    if (path === '/api/state') {
      if (init?.method === 'PUT') {
        if (options.putError) {
          throw new TypeError('Failed to fetch')
        }
        if (options.putStatus && options.putStatus !== 200) {
          return jsonResponse(options.putStatus, {
            error: 'Conflicto de versión.',
          })
        }
        const body = JSON.parse(String(init.body)) as { version: number }
        return jsonResponse(200, {
          version: body.version + 1,
          updatedAt: '2026-12-14T10:05:00.000Z',
        })
      }
      return jsonResponse(200, {
        data,
        version: 1,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    }
    return jsonResponse(404, { error: 'No encontrado.' })
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

function renderBanner() {
  return render(
    <AuthProvider>
      <StudyProvider>
        <ImportProgressBanner />
        <Probe />
      </StudyProvider>
    </AuthProvider>,
  )
}

function putCalls(mock: ReturnType<typeof setup>) {
  return mock.mock.calls.filter(
    ([path, init]) => path === '/api/state' && init?.method === 'PUT',
  )
}

const BANNER_TEXT =
  'Hay progreso guardado en este navegador. Puedes importarlo a tu cuenta.'

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ImportProgressBanner', () => {
  it('aparece con servidor vacío y progreso heredado válido', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyData()))
    setup()

    renderBanner()

    expect(await screen.findByText(BANNER_TEXT)).toBeInTheDocument()
  })

  it('importa con PUT, actualiza datos y borra la copia local', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyData()))
    const mock = setup()

    renderBanner()
    await screen.findByText(BANNER_TEXT)

    await user.click(screen.getByRole('button', { name: 'Importar progreso' }))

    await waitFor(() => expect(putCalls(mock)).toHaveLength(1))
    const body = JSON.parse(String(putCalls(mock)[0]?.[1]?.body))
    expect(body.version).toBe(1)
    expect(body.data.introducedWordIds).toEqual(['quintaesencial'])

    await waitFor(() =>
      expect(screen.queryByText(BANNER_TEXT)).not.toBeInTheDocument(),
    )
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(screen.getByTestId('introduced')).toHaveTextContent('1')
    expect(loadCache()?.version).toBe(2)
  })

  it('Ahora no oculta el aviso sin importar ni borrar', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyData()))
    const mock = setup()

    renderBanner()
    await screen.findByText(BANNER_TEXT)

    await user.click(screen.getByRole('button', { name: 'Ahora no' }))

    expect(screen.queryByText(BANNER_TEXT)).not.toBeInTheDocument()
    expect(putCalls(mock)).toHaveLength(0)
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull()
  })

  it('no aparece si el servidor ya tiene datos', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyData()))
    setup({ data: serverData() })

    renderBanner()

    await screen.findByTestId('mode')
    await waitFor(() => expect(screen.queryByText(BANNER_TEXT)).toBeNull())
    expect(screen.getByTestId('introduced')).toHaveTextContent('1')
  })

  it('no aparece con progreso heredado corrupto', async () => {
    window.localStorage.setItem(STORAGE_KEY, '{roto')
    setup()

    renderBanner()

    await screen.findByTestId('mode')
    await waitFor(() => expect(screen.queryByText(BANNER_TEXT)).toBeNull())
  })

  it('no aparece con progreso heredado vacío', async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(createEmptyStudyData()),
    )
    setup()

    renderBanner()

    await screen.findByTestId('mode')
    await waitFor(() => expect(screen.queryByText(BANNER_TEXT)).toBeNull())
  })

  it('si falla la importación conserva aviso y copia, y muestra error', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyData()))
    setup({ putError: true })

    renderBanner()
    await screen.findByText(BANNER_TEXT)

    await user.click(screen.getByRole('button', { name: 'Importar progreso' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo importar el progreso.',
    )
    expect(screen.getByText(BANNER_TEXT)).toBeInTheDocument()
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull()
  })

  it('desaparece si se empieza a estudiar antes de importar', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyData()))
    setup()

    renderBanner()
    await screen.findByText(BANNER_TEXT)

    await user.click(screen.getByRole('button', { name: 'cambiar' }))

    await waitFor(() =>
      expect(screen.queryByText(BANNER_TEXT)).not.toBeInTheDocument(),
    )
  })
})
