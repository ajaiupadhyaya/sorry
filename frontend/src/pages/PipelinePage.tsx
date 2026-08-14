import { DndProvider, useDrag, useDrop } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'
import { useMemo, useState } from 'react'
import { ExternalLink, Mail, NotebookPen, Plus, Sparkles } from 'lucide-react'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { Modal } from '../components/Modal'
import { Textarea } from '../components/Textarea'
import { getMyProfile } from '../lib/myProfile'
import { renderTemplate } from '../lib/merge'
import { useAddNote, useAnalytics, useCreateProspect, useFindEmail, useGmailStatus, useMarkContacted, useMoveStage, useProspects, useSendEmail, useTemplates } from '../lib/queries'
import type { Prospect, ProspectStatus, Template } from '../lib/types'

const ItemType = 'PROSPECT_CARD'

const columns: Array<{ key: ProspectStatus; label: string }> = [
  { key: 'prospects', label: 'Prospects' },
  { key: 'outreach_queue', label: 'Outreach Queue' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'connected', label: 'Connected' },
  { key: 'in_conversation', label: 'In Conversation' },
  { key: 'qualified', label: 'Qualified' },
  { key: 'unqualified', label: 'Unqualified' },
  { key: 'dead', label: 'Dead' },
]

function EmailBadge({ status }: { status: Prospect['email_verification'] }) {
  const color =
    status === 'valid'
      ? 'bg-emerald-500'
      : status === 'invalid'
        ? 'bg-red-500'
        : status === 'risky'
          ? 'bg-amber-500'
          : 'bg-zinc-400'
  return (
    <span className="inline-flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      {status}
    </span>
  )
}

function ProspectCard({
  p,
  onOpenComposer,
  onAddNote,
  onMarkContacted,
  onFindEmail,
  onSendEmail,
  gmailConnected,
}: {
  p: Prospect
  onOpenComposer: (p: Prospect) => void
  onAddNote: (p: Prospect) => void
  onMarkContacted: (p: Prospect) => void
  onFindEmail: (p: Prospect) => void
  onSendEmail: (p: Prospect) => void
  gmailConnected: boolean
}) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: ItemType,
    item: { id: p.id },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  }))

  return (
    <div
      ref={drag}
      className={[
        'rounded-xl border border-zinc-200 bg-white p-3 shadow-sm',
        'dark:border-zinc-800 dark:bg-zinc-950',
        isDragging ? 'opacity-60' : '',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">
            {(p.full_name ?? [p.first_name, p.last_name].filter(Boolean).join(' ')) || 'Unnamed'}
          </div>
          <div className="truncate text-xs text-zinc-500">
            {p.position ? `${p.position} @ ${p.company_name}` : p.company_name}
          </div>
        </div>
        <div className="text-xs text-zinc-500">{p.sector ?? ''}</div>
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        {(p.custom_tags ?? []).slice(0, 4).map((t) => (
          <span key={t} className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
            {t}
          </span>
        ))}
      </div>

      <div className="mt-2 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="truncate text-zinc-600 dark:text-zinc-300">{p.email ?? 'No email yet'}</div>
          <EmailBadge status={p.email_verification} />
        </div>
        {p.linkedin_url && (
          <a
            href={p.linkedin_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-zinc-600 underline hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"
          >
            LinkedIn <ExternalLink size={12} />
          </a>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => onOpenComposer(p)}>
          <Sparkles size={14} /> Copy msg
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            if (!p.email) return onFindEmail(p)
            if (gmailConnected) return onSendEmail(p)
            const subject = encodeURIComponent('Quick question')
            const body = encodeURIComponent('Hi there —')
            window.location.href = `mailto:${p.email}?subject=${subject}&body=${body}`
          }}
        >
          <Mail size={14} /> Email
        </Button>
        <Button variant="secondary" onClick={() => onMarkContacted(p)}>
          Mark contacted
        </Button>
        <Button variant="secondary" onClick={() => onAddNote(p)}>
          <NotebookPen size={14} /> Note
        </Button>
      </div>
    </div>
  )
}

function Column({
  status,
  label,
  prospects,
  onDropProspect,
  children,
}: {
  status: ProspectStatus
  label: string
  prospects: Prospect[]
  onDropProspect: (id: number, status: ProspectStatus) => void
  children: (p: Prospect) => JSX.Element
}) {
  const [{ isOver }, drop] = useDrop(
    () => ({
      accept: ItemType,
      drop: (item: { id: number }) => onDropProspect(item.id, status),
      collect: (monitor) => ({ isOver: monitor.isOver() }),
    }),
    [status, onDropProspect],
  )

  return (
    <div
      ref={drop}
      className={[
        'flex h-full min-w-[280px] flex-col rounded-xl border border-zinc-200 bg-zinc-50',
        'dark:border-zinc-800 dark:bg-zinc-900/20',
        isOver ? 'ring-2 ring-zinc-300 dark:ring-zinc-700' : '',
      ].join(' ')}
    >
      <div className="flex items-center justify-between border-b border-zinc-200 px-3 py-2 dark:border-zinc-800">
        <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">{label}</div>
        <div className="text-xs text-zinc-500">{prospects.length}</div>
      </div>
      <div className="flex-1 space-y-2 overflow-auto p-2">{prospects.map((p) => children(p))}</div>
    </div>
  )
}

export function PipelinePage() {
  const { data: prospects = [], isLoading } = useProspects()
  const { data: templates = [] } = useTemplates()
  const { data: analytics } = useAnalytics()
  const { data: gmailStatus } = useGmailStatus()

  const moveStage = useMoveStage()
  const sendEmail = useSendEmail()
  const markContacted = useMarkContacted()
  const addNote = useAddNote()
  const findEmail = useFindEmail()
  const createProspect = useCreateProspect()

  const [search, setSearch] = useState('')
  const [composerOpen, setComposerOpen] = useState(false)
  const [composerProspect, setComposerProspect] = useState<Prospect | null>(null)
  const [composerTemplateId, setComposerTemplateId] = useState<number | null>(null)
  const [composerCustomNote, setComposerCustomNote] = useState('')

  const [noteOpen, setNoteOpen] = useState(false)
  const [noteProspect, setNoteProspect] = useState<Prospect | null>(null)
  const [noteText, setNoteText] = useState('')

  const [sendEmailOpen, setSendEmailOpen] = useState(false)
  const [sendEmailProspect, setSendEmailProspect] = useState<Prospect | null>(null)
  const [sendEmailSubject, setSendEmailSubject] = useState('')
  const [sendEmailBody, setSendEmailBody] = useState('')

  const [newOpen, setNewOpen] = useState(false)
  const [newForm, setNewForm] = useState({
    full_name: '',
    position: '',
    company_name: '',
    company_domain: '',
    sector: '',
    linkedin_url: '',
  })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return prospects
    return prospects.filter((p) => {
      const blob = [
        p.full_name,
        p.first_name,
        p.last_name,
        p.position,
        p.company_name,
        p.sector,
        p.email,
        p.linkedin_url,
        ...(p.custom_tags ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return blob.includes(q)
    })
  }, [prospects, search])

  const byStatus = useMemo(() => {
    const map = new Map<ProspectStatus, Prospect[]>()
    for (const c of columns) map.set(c.key, [])
    for (const p of filtered) map.get(p.status)?.push(p)
    return map
  }, [filtered])

  const selectedTemplate: Template | undefined = composerTemplateId
    ? templates.find((t) => t.id === composerTemplateId)
    : templates[0]

  const preview = composerProspect && selectedTemplate
    ? renderTemplate(selectedTemplate.content, composerProspect, getMyProfile(), { custom_note: composerCustomNote })
    : ''

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-lg font-semibold">Pipeline</div>
          <div className="text-sm text-zinc-500">
            {analytics ? `You’ve sent ${analytics.contacted_today}/${analytics.daily_limit} today` : ' '}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Input className="w-72" placeholder="Search prospects…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Button onClick={() => setNewOpen(true)}>
            <Plus size={16} /> Add prospect
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-sm text-zinc-500">Loading…</div>
      ) : (
        <DndProvider backend={HTML5Backend}>
          <div className="flex gap-3 overflow-auto pb-2">
            {columns.map((c) => (
              <Column
                key={c.key}
                status={c.key}
                label={c.label}
                prospects={byStatus.get(c.key) ?? []}
                onDropProspect={(id, status) => moveStage.mutate({ id, status })}
              >
                {(p) => (
                  <ProspectCard
                    key={p.id}
                    p={p}
                    onOpenComposer={(pp) => {
                      setComposerProspect(pp)
                      setComposerTemplateId(templates[0]?.id ?? null)
                      setComposerCustomNote('')
                      setComposerOpen(true)
                    }}
                    onAddNote={(pp) => {
                      setNoteProspect(pp)
                      setNoteText('')
                      setNoteOpen(true)
                    }}
                    onMarkContacted={(pp) => markContacted.mutate(pp.id)}
                    onFindEmail={(pp) => findEmail.mutate({ id: pp.id, verify: true })}
                    onSendEmail={(pp) => {
                      setSendEmailProspect(pp)
                      const template = templates.find((t) => t.category === 'email_initial') ?? templates[0]
                      const body = template ? renderTemplate(template.content, pp, getMyProfile()) : `Hi ${(pp.first_name || pp.full_name || '').split(' ')[0] || 'there'} —`
                      setSendEmailSubject(`Quick question about ${pp.company_name}`)
                      setSendEmailBody(body)
                      setSendEmailOpen(true)
                    }}
                    gmailConnected={gmailStatus?.connected ?? false}
                  />
                )}
              </Column>
            ))}
          </div>
        </DndProvider>
      )}

      <Modal
        title="Copy personalized message"
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
      >
        {!composerProspect ? (
          <div className="text-sm text-zinc-500">No prospect selected.</div>
        ) : templates.length === 0 ? (
          <div className="text-sm text-zinc-500">Add a template on the Templates page first.</div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Template</div>
                <select
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                  value={composerTemplateId ?? selectedTemplate?.id ?? ''}
                  onChange={(e) => setComposerTemplateId(Number(e.target.value))}
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">LinkedIn char count</div>
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900/20">
                  {preview.length}/300
                </div>
              </div>
            </div>

            <div>
              <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Personal touch ({'{custom_note}'})</div>
              <Input value={composerCustomNote} onChange={(e) => setComposerCustomNote(e.target.value)} placeholder="e.g. Loved your recent post on…" />
            </div>

            <div>
              <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Preview</div>
              <Textarea rows={8} value={preview} readOnly />
            </div>

            <div className="flex items-center justify-between">
              <div className="text-xs text-zinc-500">
                Variables supported: {'{first_name}'}, {'{company}'}, {'{position}'}, {'{custom_note}'}, {'{my_name}'}…
              </div>
              <Button
                onClick={async () => {
                  await navigator.clipboard.writeText(preview)
                  setComposerOpen(false)
                }}
              >
                Copy to clipboard
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal title="Add note" open={noteOpen} onClose={() => setNoteOpen(false)}>
        <div className="space-y-3">
          <div className="text-sm font-medium">
            {noteProspect?.full_name ?? noteProspect?.company_name ?? ''}
          </div>
          <Textarea rows={6} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Add a quick note…" />
          <div className="flex justify-end">
            <Button
              onClick={() => {
                if (!noteProspect) return
                addNote.mutate({ id: noteProspect.id, note: noteText })
                setNoteOpen(false)
              }}
            >
              Save note
            </Button>
          </div>
        </div>
      </Modal>

      <Modal title="Add prospect" open={newOpen} onClose={() => setNewOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            createProspect.mutate(
              {
                full_name: newForm.full_name || undefined,
                position: newForm.position || undefined,
                company_name: newForm.company_name,
                company_domain: newForm.company_domain || undefined,
                sector: newForm.sector || undefined,
                linkedin_url: newForm.linkedin_url || undefined,
                status: 'prospects',
                custom_tags: [],
              } as any,
              {
                onSuccess: () => {
                  setNewOpen(false)
                  setNewForm({ full_name: '', position: '', company_name: '', company_domain: '', sector: '', linkedin_url: '' })
                },
              },
            )
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Full name</div>
              <Input value={newForm.full_name} onChange={(e) => setNewForm((s) => ({ ...s, full_name: e.target.value }))} />
            </div>
            <div>
              <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Desired role / position</div>
              <Input value={newForm.position} onChange={(e) => setNewForm((s) => ({ ...s, position: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Company *</div>
              <Input required value={newForm.company_name} onChange={(e) => setNewForm((s) => ({ ...s, company_name: e.target.value }))} />
            </div>
            <div>
              <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Company domain</div>
              <Input value={newForm.company_domain} onChange={(e) => setNewForm((s) => ({ ...s, company_domain: e.target.value }))} placeholder="example.com" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Sector</div>
              <Input value={newForm.sector} onChange={(e) => setNewForm((s) => ({ ...s, sector: e.target.value }))} />
            </div>
            <div>
              <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">LinkedIn URL</div>
              <Input value={newForm.linkedin_url} onChange={(e) => setNewForm((s) => ({ ...s, linkedin_url: e.target.value }))} />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-xs text-zinc-500">Tip: add company domain to enable Hunter enrichment.</div>
            <Button type="submit" disabled={createProspect.isPending}>
              {createProspect.isPending ? 'Saving…' : 'Add'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal title="Send email via Gmail" open={sendEmailOpen} onClose={() => setSendEmailOpen(false)}>
        {sendEmailProspect && (
          <div className="space-y-3">
            <div className="text-sm text-zinc-600 dark:text-zinc-300">
              To: {sendEmailProspect.email}
            </div>
            <div>
              <div className="mb-1 text-xs font-medium">Subject</div>
              <Input value={sendEmailSubject} onChange={(e) => setSendEmailSubject(e.target.value)} />
            </div>
            <div>
              <div className="mb-1 text-xs font-medium">Body</div>
              <Textarea rows={10} value={sendEmailBody} onChange={(e) => setSendEmailBody(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setSendEmailOpen(false)}>Cancel</Button>
              <Button
                onClick={() => {
                  sendEmail.mutate(
                    { prospect_id: sendEmailProspect.id, subject: sendEmailSubject, body: sendEmailBody },
                    { onSuccess: () => { setSendEmailOpen(false); markContacted.mutate(sendEmailProspect.id) } }
                  )
                }}
                disabled={sendEmail.isPending}
              >
                {sendEmail.isPending ? 'Sending…' : 'Send'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

