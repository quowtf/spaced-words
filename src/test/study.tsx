import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { createEmptyStudyData } from '../../shared/studySchema'
import { AuthProvider } from '../context/AuthContext'
import { StudyProvider } from '../context/StudyContext'
import type { StudyData } from '../types/study'

export function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response
}

export interface MockApiOptions {
  data?: StudyData
  version?: number
  session?: boolean
  stateError?: boolean
  stateStatus?: number
}

export function mockApi(options: MockApiOptions = {}) {
  const data = options.data ?? createEmptyStudyData()
  const version = options.version ?? 1
  const session = options.session ?? true

  const mock = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/session') {
      return jsonResponse(200, { authenticated: session })
    }

    if (path === '/api/login') {
      return jsonResponse(200, { authenticated: true })
    }

    if (path === '/api/logout') {
      return jsonResponse(200, { authenticated: false })
    }

    if (path === '/api/state') {
      if (init?.method === 'PUT') {
        const body = JSON.parse(String(init.body)) as { version: number }
        return jsonResponse(200, {
          version: body.version + 1,
          updatedAt: '2026-12-14T10:00:00.000Z',
        })
      }

      if (options.stateError) {
        throw new TypeError('Failed to fetch')
      }
      if (options.stateStatus && options.stateStatus !== 200) {
        return jsonResponse(options.stateStatus, { error: 'Error interno.' })
      }
      return jsonResponse(200, {
        data,
        version,
        updatedAt: '2026-12-14T10:00:00.000Z',
      })
    }

    return jsonResponse(404, { error: 'No encontrado.' })
  })

  vi.stubGlobal('fetch', mock)
  return mock
}

export function renderWithStudy(
  children: ReactNode,
  initialEntries: string[] = ['/'],
) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <StudyProvider>{children}</StudyProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}
