import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Copy, Mail } from 'lucide-react'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { getToken } from '../lib/auth'
import { applyTheme, getTheme, type Theme } from '../lib/theme'
import { getMyProfile, setMyProfile } from '../lib/myProfile'
import { useDeleteIntegrationKey, useGmailAuthorize, useGmailStatus, useIntegrationKeys, useMe, useSetIntegrationKey, useUpdateMe } from '../lib/queries'

export function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { data: me } = useMe()
  const updateMe = useUpdateMe()

  const { data: keys = [] } = useIntegrationKeys()
  const { data: gmailStatus } = useGmailStatus()
  const gmailAuthorize = useGmailAuthorize()

  const [gmailError, setGmailError] = useState<string | null>(null)

  useEffect(() => {
    const err = searchParams.get('gmail_error')
    if (err) setGmailError(err)
    if (searchParams.get('gmail_connected') || err) {
      setSearchParams((p) => {
        p.delete('gmail_connected')
        p.delete('gmail_error')
        return p
      }, { replace: true })
    }
  }, [])
  const setKey = useSetIntegrationKey()
  const delKey = useDeleteIntegrationKey()

  const [theme, setTheme] = useState<Theme>(getTheme())
  const [dailyLimit, setDailyLimit] = useState<number>(me?.daily_outreach_limit ?? 20)

  const [hunterKey, setHunterKey] = useState('')
  const hasHunter = useMemo(() => keys.some((k) => k.provider === 'hunter' && k.is_active), [keys])

  const [my, setMy] = useState(getMyProfile())

  useEffect(() => {
    if (me) setDailyLimit(me.daily_outreach_limit)
  }, [me])

  return (
    <div className="space-y-4">
      <div>
        <div className="text-lg font-semibold">Settings</div>
        <div className="text-sm text-zinc-500">API keys are stored encrypted in the database (with your server key).</div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mb-3 text-sm font-medium">Appearance</div>
          <div className="flex items-center justify-between">
            <div className="text-sm text-zinc-600 dark:text-zinc-300">Theme</div>
            <select
              className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
              value={theme}
              onChange={(e) => {
                const t = e.target.value as Theme
                setTheme(t)
                applyTheme(t)
              }}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mb-3 text-sm font-medium">Daily limit</div>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              value={dailyLimit}
              onChange={(e) => setDailyLimit(Number(e.target.value))}
              min={1}
              max={500}
            />
            <Button
              onClick={() => {
                updateMe.mutate({ daily_outreach_limit: dailyLimit } as any)
              }}
            >
              Save
            </Button>
          </div>
          <div className="mt-2 text-xs text-zinc-500">Used to warn/stop you when you hit your recommended daily outreach.</div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mb-3 text-sm font-medium">API token (Chrome extension)</div>
          <div className="text-xs text-zinc-500">Copy this token into the extension popup to add LinkedIn profiles with one click.</div>
          <div className="mt-2 flex items-center gap-2">
            <Input readOnly value={getToken() ? '••••••••' + (getToken()?.slice(-12) ?? '') : 'Not logged in'} className="font-mono text-xs" />
            <Button
              variant="secondary"
              onClick={async () => {
                const t = getToken()
                if (t) await navigator.clipboard.writeText(t)
              }}
              disabled={!getToken()}
            >
              <Copy size={14} /> Copy
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mb-3 text-sm font-medium">Gmail</div>
          <div className="text-xs text-zinc-500">Send emails directly from the dashboard. Requires Google Cloud OAuth setup.</div>
          <div className="mt-2">
            {gmailStatus?.connected ? (
              <div className="text-sm text-emerald-600 dark:text-emerald-400">Connected</div>
            ) : (
              <Button
                variant="secondary"
                disabled={gmailAuthorize.isPending}
                onClick={async () => {
                  const res = await gmailAuthorize.mutateAsync()
                  if (res?.authorization_url) window.location.href = res.authorization_url
                }}
              >
                <Mail size={14} /> Connect Gmail
              </Button>
            )}
          </div>
          {gmailError && (
            <div className="mt-2 text-xs text-red-600">{gmailError}</div>
          )}
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mb-3 text-sm font-medium">Hunter.io</div>
          <div className="text-xs text-zinc-500">Required for “Find email”.</div>
          <div className="mt-3 flex items-center gap-2">
            <Input value={hunterKey} onChange={(e) => setHunterKey(e.target.value)} placeholder={hasHunter ? 'Key saved (enter to overwrite)' : 'Enter API key'} />
            <Button
              onClick={() => {
                if (!hunterKey.trim()) return
                setKey.mutate({ provider: 'hunter', value: hunterKey.trim() })
                setHunterKey('')
              }}
            >
              Save
            </Button>
            {hasHunter && (
              <Button variant="secondary" onClick={() => delKey.mutate('hunter')}>
                Remove
              </Button>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mb-3 text-sm font-medium">My profile (merge fields)</div>
          <div className="grid grid-cols-1 gap-2">
            <Input
              value={my.my_name ?? ''}
              onChange={(e) => setMy((s) => ({ ...s, my_name: e.target.value }))}
              placeholder="My name ({my_name})"
            />
            <Input
              value={my.my_company ?? ''}
              onChange={(e) => setMy((s) => ({ ...s, my_company: e.target.value }))}
              placeholder="My company ({my_company})"
            />
            <Input
              value={my.my_position ?? ''}
              onChange={(e) => setMy((s) => ({ ...s, my_position: e.target.value }))}
              placeholder="My position ({my_position})"
            />
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  setMyProfile(my)
                }}
              >
                Save
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

