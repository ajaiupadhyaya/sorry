import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { apiFetch } from '../lib/api'
import { setToken } from '../lib/auth'

export function LoginPage() {
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  return (
    <div className="flex min-h-full items-center justify-center bg-zinc-50 p-6 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mb-6">
          <div className="text-lg font-semibold">Sign in</div>
          <div className="text-sm text-zinc-500">Manage LinkedIn + email outreach in one place.</div>
        </div>

        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault()
            setError(null)
            setLoading(true)
            try {
              const body = new URLSearchParams()
              body.set('username', email)
              body.set('password', password)
              const data = await apiFetch<{ access_token: string; token_type: string }>('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body,
              })
              setToken(data.access_token)
              nav('/app/pipeline')
            } catch (err: any) {
              setError(err?.message ?? 'Login failed')
            } finally {
              setLoading(false)
            }
          }}
        >
          <div>
            <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Email</div>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
          </div>
          <div>
            <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Password</div>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          {error && <div className="text-sm text-red-600">{error}</div>}

          <Button className="w-full" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <div className="mt-4 text-sm text-zinc-600 dark:text-zinc-300">
          New here? <Link className="underline" to="/register">Create an account</Link>
        </div>
      </div>
    </div>
  )
}

