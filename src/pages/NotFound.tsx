import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="max-w-lg text-center">
        <p className="eyebrow">Error 404</p>
        <h1 className="display-title mt-3 text-5xl text-ink">
          Esta palabra no está en la biblioteca.
        </h1>
        <p className="mt-4 text-sm leading-6 text-ink-soft">
          Puede que el enlace esté mal escrito o que la ficha todavía no exista.
        </p>
        <Link
          to="/biblioteca"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper transition hover:bg-terracotta-dark"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Volver a la biblioteca
        </Link>
      </div>
    </div>
  )
}
