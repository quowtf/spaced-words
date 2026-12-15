import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createEmptyStudyData } from '../../shared/studySchema'
import { AuthProvider } from './AuthContext'
import { StudyProvider, useStudy } from './StudyContext'
import { loadCache } from '../lib/cache'
import { saveCache } from '../lib/cache'
import { CACHE_KEY } from '../lib/cache'
import { STORAGE_KEY } from '../lib/storage'
import type { StudyData } from '../types/study'
import type { StudyCard } from '../types/study'
import { words } from '../lib/words'
import { jsonResponse } from '../test/study'

const AUTH_FLAG_KEY = 'spaced-words:v1:auth'
const OFFLINE_WARNING =
  'Sin conexión: estás viendo la última copia guardada. Los cambios no se guardarán.'

function sampleData(): StudyData {
  return {
    ...createEmptyStudyData(),
    introducedWordIds: ['idiosincrasia'],
  }
}

function Probe() {
  const {
    data,
    persistenceMode,
    storageWarning,
    today,
    version,
    startSession,
    gradeCard,
  } = useStudy()
  const word = words[0]
  const card: StudyCard = {
    key: `${word.id}:reconocimiento`,
    word,
    cardType: 'reconocimiento',
    review: {
      wordId: word.id,
      cardType: 'reconocimiento',
      step: 0,
      dueDate: today,
      lastReviewed: null,
      reviews: 0,
      lapses: 0,
    },
  }

  return (
    <div>
      <span data-testid="mode">{persistenceMode}</span>
      <span data-testid="introduced">{data.introducedWordIds.length}</span>
      <span data-testid="version">{version}</span>
      {storageWarning && <p>{storageWarning}</p>}
      <button type="button" onClick={() => startSession()}>
        cambiar
      </button>
      <button type="button" onClick={() => gradeCard(card, 'good')}>
        calificar
      </button>
    </div>
  )
}

function renderProvider() {
  return render(
    <AuthProvider>
      <StudyProvider>
        <Probe />
      </StudyProvider>
    </AuthProvider>,
  )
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
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('carga remota', () => {
  it('carga el estado del servidor y escribe la caché', async () => {
    const data = sampleData()
    stubFetch(async (path) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      return jsonResponse(200, {
        data,
        version: 3,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    })

    renderProvider()

    expect(await screen.findByTestId('mode')).toHaveTextContent('server')
    expect(screen.getByTestId('introduced')).toHaveTextContent('1')
    expect(screen.getByTestId('version')).toHaveTextContent('3')
    expect(loadCache()).toMatchObject({ data, version: 3 })
  })

  it('marca anónimo ante un 401 del estado', async () => {
    stubFetch(async (path) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      return jsonResponse(401, { error: 'No autenticado.' })
    })

    renderProvider()

    await waitFor(() =>
      expect(window.localStorage.getItem(AUTH_FLAG_KEY)).toBeNull(),
    )
    expect(screen.getByText('Cargando tu progreso…')).toBeInTheDocument()
  })

  it('usa la caché en modo solo lectura si falla la red', async () => {
    saveCache({
      data: sampleData(),
      version: 2,
      syncedAt: '2026-12-14T09:00:00.000Z',
    })
    const mock = stubFetch(async (path) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      throw new TypeError('Failed to fetch')
    })

    renderProvider()

    expect(await screen.findByTestId('mode')).toHaveTextContent(
      'cache-readonly',
    )
    expect(screen.getByTestId('introduced')).toHaveTextContent('1')
    expect(screen.getByText(OFFLINE_WARNING)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'cambiar' }))
    await act(async () => {
      await Promise.resolve()
    })

    const writes = mock.mock.calls.filter(
      ([path, init]) => path === '/api/state' && init?.method === 'PUT',
    )
    expect(writes).toHaveLength(0)
  })

  it('muestra error con reintento si no hay red ni caché', async () => {
    let stateCalls = 0
    stubFetch(async (path) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      stateCalls += 1
      if (stateCalls === 1) {
        throw new TypeError('Failed to fetch')
      }
      return jsonResponse(200, {
        data: createEmptyStudyData(),
        version: 1,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    })

    renderProvider()

    expect(
      await screen.findByRole('heading', {
        name: 'No se pudo cargar tu progreso.',
      }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByTestId('mode')).toHaveTextContent('server')
  })
})

describe('guardado básico', () => {
  it('envía un PUT con debounce y actualiza versión y caché', async () => {
    let resolvePut: (response: Response) => void = () => {}
    const putResponse = new Promise<Response>((resolve) => {
      resolvePut = resolve
    })

    const mock = stubFetch(async (path, init) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      if (init?.method === 'PUT') {
        return putResponse
      }
      return jsonResponse(200, {
        data: createEmptyStudyData(),
        version: 1,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    })

    renderProvider()
    await screen.findByTestId('mode')

    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'cambiar' }))
    await act(async () => {
      vi.advanceTimersByTime(400)
    })

    const putCall = mock.mock.calls.find(
      ([path, init]) => path === '/api/state' && init?.method === 'PUT',
    )
    expect(putCall).toBeDefined()
    const body = JSON.parse(String(putCall?.[1]?.body))
    expect(body.version).toBe(1)
    expect(body.data.introducedWordIds).toHaveLength(3)

    await act(async () => {
      resolvePut(
        jsonResponse(200, {
          version: 2,
          updatedAt: '2026-12-14T10:05:00.000Z',
        }),
      )
    })

    expect(screen.getByTestId('version')).toHaveTextContent('2')
    expect(loadCache()?.version).toBe(2)
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(window.localStorage.getItem(CACHE_KEY)).not.toBeNull()
  })

  it('avisa si el guardado falla', async () => {
    const mock = stubFetch(async (path, init) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      if (init?.method === 'PUT') {
        throw new TypeError('Failed to fetch')
      }
      return jsonResponse(200, {
        data: createEmptyStudyData(),
        version: 1,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    })

    renderProvider()
    await screen.findByTestId('mode')

    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'cambiar' }))
    await act(async () => {
      vi.advanceTimersByTime(400)
    })

    expect(
      screen.getByText(
        'No se pudo guardar el progreso. Revisa tu conexión; el siguiente cambio volverá a intentarlo.',
      ),
    ).toBeInTheDocument()
    expect(mock).toHaveBeenCalled()
  })
})

function putCalls(mock: ReturnType<typeof stubFetch>) {
  return mock.mock.calls.filter(
    ([path, init]) => path === '/api/state' && init?.method === 'PUT',
  )
}

describe('cola de guardado', () => {
  it('agrupa dos cambios rápidos en un solo PUT con el último estado', async () => {
    const mock = stubFetch(async (path, init) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      if (init?.method === 'PUT') {
        return jsonResponse(200, {
          version: 2,
          updatedAt: '2026-12-14T10:05:00.000Z',
        })
      }
      return jsonResponse(200, {
        data: createEmptyStudyData(),
        version: 1,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    })

    renderProvider()
    await screen.findByTestId('mode')

    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'cambiar' }))
    fireEvent.click(screen.getByRole('button', { name: 'calificar' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400)
    })

    const calls = putCalls(mock)
    expect(calls).toHaveLength(1)
    const body = JSON.parse(String(calls[0]?.[1]?.body))
    expect(body.version).toBe(1)
    expect(body.data.introducedWordIds).toHaveLength(3)
    expect(body.data.reviews['quintaesencial:reconocimiento']).toBeDefined()
  })

  it('no solapa PUT y envía el último estado al terminar', async () => {
    const pending: Array<(response: Response) => void> = []
    const mock = stubFetch(async (path, init) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      if (init?.method === 'PUT') {
        return new Promise<Response>((resolve) => {
          pending.push(resolve)
        })
      }
      return jsonResponse(200, {
        data: createEmptyStudyData(),
        version: 1,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    })

    renderProvider()
    await screen.findByTestId('mode')

    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'cambiar' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400)
    })
    expect(pending).toHaveLength(1)
    expect(putCalls(mock)).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'calificar' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400)
    })
    expect(pending).toHaveLength(1)

    await act(async () => {
      pending[0](jsonResponse(200, { version: 2, updatedAt: 'x' }))
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(pending).toHaveLength(2)
    expect(putCalls(mock)).toHaveLength(2)

    const secondBody = JSON.parse(String(putCalls(mock)[1]?.[1]?.body))
    expect(secondBody.version).toBe(2)
    expect(secondBody.data.introducedWordIds).toHaveLength(3)
    expect(secondBody.data.reviews['quintaesencial:reconocimiento']).toBeDefined()

    await act(async () => {
      pending[1](jsonResponse(200, { version: 3, updatedAt: 'x' }))
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(screen.getByTestId('version')).toHaveTextContent('3')
  })

  it('ante 409 recarga el servidor, avisa y no reintenta la versión vieja', async () => {
    let stateCalls = 0
    const conflictData = sampleData()
    const mock = stubFetch(async (path, init) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      if (init?.method === 'PUT') {
        return jsonResponse(409, { error: 'Conflicto de versión.' })
      }
      stateCalls += 1
      if (stateCalls === 1) {
        return jsonResponse(200, {
          data: createEmptyStudyData(),
          version: 1,
          updatedAt: '2026-12-14T10:00:00.000Z',
        })
      }
      return jsonResponse(200, {
        data: conflictData,
        version: 5,
        updatedAt: '2026-12-14T11:00:00.000Z',
      })
    })

    renderProvider()
    await screen.findByTestId('mode')

    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'cambiar' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400)
    })

    expect(
      screen.getByText(
        'Había cambios más recientes en otro dispositivo. Se recargó el progreso del servidor.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByTestId('version')).toHaveTextContent('5')
    expect(screen.getByTestId('introduced')).toHaveTextContent('1')
    expect(putCalls(mock)).toHaveLength(1)
    expect(stateCalls).toBe(2)
  })

  it('tras un fallo de red, el siguiente cambio reintenta con la versión conservada', async () => {
    const mock = stubFetch(async (path, init) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      if (init?.method === 'PUT') {
        const body = JSON.parse(String(init.body)) as { version: number }
        if (body.version === 1) {
          throw new TypeError('Failed to fetch')
        }
        return jsonResponse(200, { version: 2, updatedAt: 'x' })
      }
      return jsonResponse(200, {
        data: createEmptyStudyData(),
        version: 1,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    })

    renderProvider()
    await screen.findByTestId('mode')

    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'cambiar' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400)
    })
    expect(
      screen.getByText(
        'No se pudo guardar el progreso. Revisa tu conexión; el siguiente cambio volverá a intentarlo.',
      ),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'calificar' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400)
    })

    const calls = putCalls(mock)
    expect(calls).toHaveLength(2)
    const retryBody = JSON.parse(String(calls[1]?.[1]?.body))
    expect(retryBody.version).toBe(1)
    expect(retryBody.data.introducedWordIds).toHaveLength(3)
    expect(retryBody.data.reviews['quintaesencial:reconocimiento']).toBeDefined()
  })

  it('ante 401 marca anónimo y no sigue enviando', async () => {
    const mock = stubFetch(async (path, init) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      if (init?.method === 'PUT') {
        return jsonResponse(401, { error: 'No autenticado.' })
      }
      return jsonResponse(200, {
        data: createEmptyStudyData(),
        version: 1,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    })

    renderProvider()
    await screen.findByTestId('mode')

    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'cambiar' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400)
    })

    expect(window.localStorage.getItem(AUTH_FLAG_KEY)).toBeNull()
    expect(putCalls(mock)).toHaveLength(1)
  })

  it('no envía PUT si se desmonta con el temporizador pendiente', async () => {
    const mock = stubFetch(async (path) => {
      if (path === '/api/session') {
        return jsonResponse(200, { authenticated: true })
      }
      return jsonResponse(200, {
        data: createEmptyStudyData(),
        version: 1,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    })

    const view = renderProvider()
    await screen.findByTestId('mode')

    vi.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: 'cambiar' }))
    view.unmount()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(400)
    })

    expect(putCalls(mock)).toHaveLength(0)
  })
})
