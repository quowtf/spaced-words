import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function safePath(path: string): string {
  return path.startsWith('/') && !path.startsWith('//') ? path : '/'
}

function destinationFrom(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from

  if (typeof from === 'string') {
    return safePath(from)
  }

  if (from && typeof from === 'object') {
    const location = from as {
      pathname?: unknown
      search?: unknown
      hash?: unknown
    }
    if (typeof location.pathname === 'string') {
      const search = typeof location.search === 'string' ? location.search : ''
      const hash = typeof location.hash === 'string' ? location.hash : ''
      return safePath(`${location.pathname}${search}${hash}`)
    }
  }

  return '/'
}

export function Login() {
  const { status, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const destination = destinationFrom(location.state)

  useEffect(() => {
    if (error) {
      errorRef.current?.focus()
    }
  }, [error])

  if (status === 'authenticated') {
    return <Navigate to={destination} replace />
  }

  const busy = status === 'loading' || submitting

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) {
      return
    }

    setError(null)
    setSubmitting(true)
    const result = await login(password)
    setSubmitting(false)

    if (result.ok) {
      navigate(destination, { replace: true })
      return
    }

    setError(result.error)
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-terracotta text-paper">
            <span className="font-display text-xl italic leading-none">s</span>
          </span>
          <span className="leading-none">
            <span className="block font-display text-2xl font-medium tracking-tight text-ink">
              spaced words
            </span>
            <span className="mt-1 block text-[9px] font-medium uppercase tracking-[0.22em] text-ink-soft">
              vocabulario en contexto
            </span>
          </span>
        </div>

        <div className="paper-card p-7 sm:p-9">
          <p className="eyebrow">Acceso</p>
          <h1 className="display-title mt-3 text-4xl text-ink">
            Entra a tu estudio.
          </h1>
          <p className="mt-3 text-sm leading-6 text-ink-soft">
            Una sola contraseña protege tu progreso. La sesión dura treinta
            días en este navegador.
          </p>

          <form className="mt-7 space-y-5" onSubmit={handleSubmit} noValidate>
            <div className="space-y-2">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-ink"
              >
                Contraseña
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={busy}
                className="w-full rounded-xl border border-line bg-card px-4 py-3 text-sm text-ink shadow-sm outline-none transition focus:border-terracotta/60 disabled:opacity-60"
              />
            </div>

            {error && (
              <p
                ref={errorRef}
                role="alert"
                tabIndex={-1}
                className="rounded-lg border border-terracotta/30 bg-terracotta/5 px-3 py-2 text-sm text-terracotta-dark"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || password.length === 0}
              className="w-full rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper transition hover:bg-terracotta-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Entrando…' : 'Entrar'}
            </button>

            {status === 'loading' && (
              <p className="text-center text-xs text-ink-soft" role="status">
                Comprobando sesión…
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}
