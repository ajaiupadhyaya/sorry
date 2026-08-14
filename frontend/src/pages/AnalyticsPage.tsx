import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAnalytics } from '../lib/queries'
import type { ProspectStatus } from '../lib/types'

const labels: Record<ProspectStatus, string> = {
  prospects: 'Prospects',
  outreach_queue: 'Outreach',
  contacted: 'Contacted',
  connected: 'Connected',
  in_conversation: 'Conversation',
  qualified: 'Qualified',
  unqualified: 'Unqualified',
  dead: 'Dead',
}

export function AnalyticsPage() {
  const { data, isLoading } = useAnalytics()

  const chartData = useMemo(() => {
    if (!data) return []
    return (Object.keys(data.by_status) as ProspectStatus[]).map((k) => ({
      status: labels[k] ?? k,
      count: data.by_status[k] ?? 0,
    }))
  }, [data])

  return (
    <div className="space-y-4">
      <div>
        <div className="text-lg font-semibold">Analytics</div>
        <div className="text-sm text-zinc-500">Basic funnel + activity tracking (MVP).</div>
      </div>

      {isLoading || !data ? (
        <div className="text-sm text-zinc-500">Loading…</div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <div className="text-xs text-zinc-500">Total prospects</div>
            <div className="text-2xl font-semibold">{data.total_prospects}</div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <div className="text-xs text-zinc-500">Contacted today</div>
            <div className="text-2xl font-semibold">
              {data.contacted_today}/{data.daily_limit}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <div className="text-xs text-zinc-500">Acceptance rate (proxy)</div>
            <div className="text-2xl font-semibold">
              {data.by_status.contacted > 0
                ? Math.round((100 * (data.by_status.connected ?? 0)) / data.by_status.contacted)
                : 0}
              %
            </div>
            <div className="text-xs text-zinc-500">Connected / Contacted</div>
          </div>

          <div className="lg:col-span-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <div className="mb-3 text-sm font-medium">Pipeline distribution</div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#18181b" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 text-xs text-zinc-500">
              Note: open/reply tracking requires email integration (Phase 2).
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

