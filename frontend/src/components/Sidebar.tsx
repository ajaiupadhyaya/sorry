import { BarChart3, FileText, Inbox, LayoutGrid, Settings, UploadCloud } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const nav = [
  { to: '/app/queue', label: "Today's Queue", icon: Inbox },
  { to: '/app/pipeline', label: 'Pipeline', icon: LayoutGrid },
  { to: '/app/templates', label: 'Templates', icon: FileText },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/app/import', label: 'Import', icon: UploadCloud },
  { to: '/app/settings', label: 'Settings', icon: Settings },
]

export function Sidebar() {
  return (
    <aside className="flex h-full w-60 flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="px-4 py-4">
        <div className="text-sm font-semibold">Smart Outreach</div>
        <div className="text-xs text-zinc-500">Dashboard</div>
      </div>
      <nav className="flex-1 px-2">
        {nav.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                [
                  'mb-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm',
                  isActive
                    ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100'
                    : 'text-zinc-600 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-900/60',
                ].join(' ')
              }
            >
              <Icon size={16} />
              {item.label}
            </NavLink>
          )
        })}
      </nav>
      <div className="px-4 py-3 text-xs text-zinc-500">
        Notion/Linear-style MVP
      </div>
    </aside>
  )
}

