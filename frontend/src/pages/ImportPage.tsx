import { useState } from 'react'
import { Button } from '../components/Button'
import { apiFetch } from '../lib/api'

export function ImportPage() {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  return (
    <div className="space-y-4">
      <div>
        <div className="text-lg font-semibold">Import</div>
        <div className="text-sm text-zinc-500">Upload CSV (supports: company, sector, desired_role; plus optional name, email, linkedin_url, domain).</div>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <div className="space-y-3">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              setResult(null)
              setError(null)
              setFile(e.target.files?.[0] ?? null)
            }}
          />

          <Button
            disabled={!file || loading}
            onClick={async () => {
              if (!file) return
              setLoading(true)
              setError(null)
              setResult(null)
              try {
                const fd = new FormData()
                fd.append('file', file)
                const res = await apiFetch('/api/import/csv', { method: 'POST', body: fd })
                setResult(res)
              } catch (err: any) {
                setError(err?.message ?? 'Import failed')
              } finally {
                setLoading(false)
              }
            }}
          >
            {loading ? 'Importing…' : 'Import CSV'}
          </Button>

          {error && <div className="text-sm text-red-600">{error}</div>}

          {result && (
            <div className="rounded-lg bg-zinc-50 p-3 text-sm text-zinc-800 dark:bg-zinc-900/30 dark:text-zinc-100">
              <div className="font-medium">Import result</div>
              <pre className="mt-2 overflow-auto text-xs">{JSON.stringify(result, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

