import { useMemo } from 'react'
import { ExternalLink, Mail, Plus, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { useAnalytics, useMarkContacted, useProspects } from '../lib/queries'
import type { Prospect } from '../lib/types'

export function QueuePage() {
  const { data: prospects = [], isLoading } = useProspects()
  const { data: analytics } = useAnalytics()
  const markContacted = useMarkContacted()

  const queue = useMemo(() => {
    const inQueue = prospects.filter(
      (p) => p.status === 'outreach_queue' || p.status === 'prospects'
    )
    inQueue.sort((a, b) => a.queue_rank - b.queue_rank)
    const limit = analytics?.daily_limit ?? 20
    const contacted = analytics?.contacted_today ?? 0
    const remaining = Math.max(0, limit - contacted)
    return { items: inQueue.slice(0, Math.max(remaining, 20)), contacted, limit }
  }, [prospects, analytics])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-lg font-semibold">Today&apos;s Queue</div>
          <div className="text-sm text-zinc-500">
            {queue.contacted}/{queue.limit} contacted today · {queue.items.length} in queue
          </div>
        </div>
        <Link to="/app/pipeline">
          <Button variant="secondary">
            <Plus size={16} /> Pipeline
          </Button>
        </Link>
      </div>

      {queue.contacted >= queue.limit && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          You&apos;ve reached your recommended daily limit ({queue.limit}). Add more in Settings if needed.
        </div>
      )}

      {isLoading ? (
        <div className="text-sm text-zinc-500">Loading…</div>
      ) : queue.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-950">
          <div className="text-sm font-medium text-zinc-600 dark:text-zinc-300">Queue empty</div>
          <div className="mt-2 text-xs text-zinc-500">
            Add prospects and move them to Outreach Queue in the Pipeline.
          </div>
          <Link to="/app/pipeline">
            <Button className="mt-4">Go to Pipeline</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {queue.items.map((p: Prospect) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="min-w-0 flex-1">
                <div className="font-medium">
                  {(p.full_name ?? [p.first_name, p.last_name].filter(Boolean).join(' ')) || 'Unnamed'}
                </div>
                <div className="text-sm text-zinc-500">
                  {p.position ? `${p.position} @ ` : ''}{p.company_name}
                </div>
                {p.email && <div className="text-xs text-zinc-500">{p.email}</div>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {p.linkedin_url && (
                  <a
                    href={p.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800"
                  >
                    <ExternalLink size={14} /> LinkedIn
                  </a>
                )}
                <Link to="/app/pipeline">
                  <Button variant="secondary" title="Open pipeline to copy personalized message">
                    <Sparkles size={14} /> Copy msg
                  </Button>
                </Link>
                {p.email && (
                  <a href={`mailto:${p.email}`}>
                    <Button variant="secondary">
                      <Mail size={14} /> Email
                    </Button>
                  </a>
                )}
                <Button
                  onClick={() => markContacted.mutate(p.id)}
                  disabled={queue.contacted >= queue.limit}
                >
                  Mark contacted
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
