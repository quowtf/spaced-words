import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ApiError, apiRequest } from '../lib/api'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export type LoginResult = { ok: true } | { ok: false; error: string }

export interface AuthContextValue {
  status: AuthStatus
  login(password: string): Promise<LoginResult>
  logout(): Promise<void>
  markAnonymous(): void
}

const AUTH_FLAG_KEY = 'spaced-words:v1:auth'

function readKnownSession(): boolean {
  try {
    return window.localStorage.getItem(AUTH_FLAG_KEY) === '1'
  } catch {
    return false
  }
}

function saveKnownSession(): void {
  try {
    window.localStorage.setItem(AUTH_FLAG_KEY, '1')
  } catch {
    // La cookie sigue siendo la única credencial; la bandera es solo una pista.
  }
}

function clearKnownSession(): void {
  try {
    window.localStorage.removeItem(AUTH_FLAG_KEY)
  } catch {
    // Nada que limpiar si el almacenamiento no está disponible.
  }
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')

  useEffect(() => {
    let active = true

    async function checkSession() {
      try {
        const session = await apiRequest<{ authenticated: boolean }>(
          '/api/session',
        )
        if (!active) {
          return
        }

        if (session.authenticated) {
          saveKnownSession()
          setStatus('authenticated')
        } else {
          clearKnownSession()
          setStatus('anonymous')
        }
      } catch (error) {
        if (!active) {
          return
        }

        if (error instanceof ApiError && error.status === 401) {
          clearKnownSession()
          setStatus('anonymous')
          return
        }

        setStatus(readKnownSession() ? 'authenticated' : 'anonymous')
      }
    }

    void checkSession()

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (password: string): Promise<LoginResult> => {
    try {
      await apiRequest('/api/login', {
        method: 'POST',
        body: JSON.stringify({ password }),
      })
      saveKnownSession()
      setStatus('authenticated')
      return { ok: true }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return { ok: false, error: error.message }
      }
      if (error instanceof ApiError) {
        return {
          ok: false,
          error: 'No se pudo iniciar sesión. Inténtalo de nuevo.',
        }
      }
      return { ok: false, error: 'No se pudo conectar con el servidor.' }
    }
  }, [])

  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiRequest('/api/logout', { method: 'POST' })
    } catch {
      // Cerrar sesión localmente aunque falle la petición.
    } finally {
      clearKnownSession()
      setStatus('anonymous')
    }
  }, [])

  const markAnonymous = useCallback((): void => {
    clearKnownSession()
    setStatus('anonymous')
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ status, login, logout, markAnonymous }),
    [status, login, logout, markAnonymous],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider.')
  }
  return context
}
