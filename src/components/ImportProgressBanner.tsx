import { useState } from 'react'
import { ArrowDownToLine } from 'lucide-react'
import { useStudy } from '../context/StudyContext'

export function ImportProgressBanner() {
  const {
    importCandidate,
    importError,
    importLegacyProgress,
    dismissImport,
  } = useStudy()
  const [importing, setImporting] = useState(false)

  if (!importCandidate) {
    return null
  }

  async function handleImport() {
    if (importing) {
      return
    }
    setImporting(true)
    try {
      await importLegacyProgress()
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="border-t border-gold/30 bg-gold/10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 py-3 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-2 text-sm text-warning">
          <ArrowDownToLine
            size={16}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <div>
            <p>
              Hay progreso guardado en este navegador. Puedes importarlo a tu
              cuenta.
            </p>
            {importError && (
              <p role="alert" className="mt-1 text-xs">
                {importError}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void handleImport()}
            disabled={importing}
            className="rounded-full bg-ink px-4 py-2 text-xs font-medium text-paper transition hover:bg-terracotta-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {importing ? 'Importando…' : 'Importar progreso'}
          </button>
          <button
            type="button"
            onClick={dismissImport}
            disabled={importing}
            className="rounded-full border border-line bg-card px-4 py-2 text-xs font-medium text-ink-soft transition hover:text-ink disabled:opacity-60"
          >
            Ahora no
          </button>
        </div>
      </div>
    </div>
  )
}
