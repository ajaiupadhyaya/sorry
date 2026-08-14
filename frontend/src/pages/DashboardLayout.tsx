import { Outlet, useNavigate } from 'react-router-dom'
import { Sidebar } from '../components/Sidebar'
import { Button } from '../components/Button'
import { clearToken } from '../lib/auth'

export function DashboardLayout() {
  const nav = useNavigate()
  return (
    <div className="h-full w-full bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="flex h-full">
        <Sidebar />
        <main className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950">
            <div className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
              Outreach
            </div>
            <Button
              variant="secondary"
              onClick={() => {
                clearToken()
                nav('/login')
              }}
            >
              Sign out
            </Button>
          </header>
          <div className="min-h-0 flex-1 overflow-auto p-4">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

