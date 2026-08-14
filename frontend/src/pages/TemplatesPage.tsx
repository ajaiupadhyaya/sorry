import { useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { Modal } from '../components/Modal'
import { Textarea } from '../components/Textarea'
import { useCreateTemplate, useDeleteTemplate, useTemplates, useUpdateTemplate } from '../lib/queries'
import type { Template, TemplateCategory } from '../lib/types'

const categories: Array<{ key: TemplateCategory; label: string }> = [
  { key: 'linkedin_connect', label: 'LinkedIn connection request (300 chars)' },
  { key: 'linkedin_followup', label: 'LinkedIn follow-up' },
  { key: 'email_initial', label: 'Initial email outreach' },
  { key: 'email_followup', label: 'Email follow-up' },
]

export function TemplatesPage() {
  const { data: templates = [] } = useTemplates()
  const createTemplate = useCreateTemplate()
  const updateTemplate = useUpdateTemplate()
  const del = useDeleteTemplate()

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Template | null>(null)

  const [form, setForm] = useState<{ title: string; category: TemplateCategory; content: string }>({
    title: '',
    category: 'linkedin_connect',
    content: 'Hi {first_name} — quick question about {company}...',
  })

  const sorted = useMemo(() => [...templates].sort((a, b) => (a.updated_at < b.updated_at ? 1 : -1)), [templates])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-lg font-semibold">Templates</div>
          <div className="text-sm text-zinc-500">Reusable messages with merge fields.</div>
        </div>
        <Button
          onClick={() => {
            setEditing(null)
            setForm({
              title: '',
              category: 'linkedin_connect',
              content:
                'Hi {first_name} — I noticed your work at {company}. Would love to connect and learn how you approach {sector}. \n\n— {my_name}',
            })
            setOpen(true)
          }}
        >
          <Plus size={16} /> New template
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {sorted.map((t) => (
          <button
            key={t.id}
            className="rounded-xl border border-zinc-200 bg-white p-4 text-left shadow-sm hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700"
            onClick={() => {
              setEditing(t)
              setForm({ title: t.title, category: t.category, content: t.content })
              setOpen(true)
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{t.title}</div>
                <div className="text-xs text-zinc-500">{categories.find((c) => c.key === t.category)?.label ?? t.category}</div>
              </div>
              <div className="text-xs text-zinc-500">{new Date(t.updated_at).toLocaleDateString()}</div>
            </div>
            <div className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-200">
              {t.content}
            </div>
          </button>
        ))}
      </div>

      <Modal title={editing ? 'Edit template' : 'New template'} open={open} onClose={() => setOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (editing) {
              updateTemplate.mutate({ id: editing.id, patch: form })
            } else {
              createTemplate.mutate(form as any)
            }
            setOpen(false)
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Title</div>
              <Input value={form.title} onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))} />
            </div>
            <div>
              <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Category</div>
              <select
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                value={form.category}
                onChange={(e) => setForm((s) => ({ ...s, category: e.target.value as TemplateCategory }))}
              >
                {categories.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">Content</div>
            <Textarea rows={10} value={form.content} onChange={(e) => setForm((s) => ({ ...s, content: e.target.value }))} />
            <div className="mt-1 text-xs text-zinc-500">
              Merge fields: {'{first_name}'}, {'{last_name}'}, {'{full_name}'}, {'{company}'}, {'{position}'}, {'{sector}'}, {'{custom_note}'}, {'{my_name}'}, {'{my_company}'}, {'{my_position}'}
            </div>
          </div>

          <div className="flex items-center justify-between">
            {editing ? (
              <Button
                variant="danger"
                type="button"
                onClick={() => {
                  del.mutate(editing.id)
                  setOpen(false)
                }}
              >
                <Trash2 size={16} /> Delete
              </Button>
            ) : (
              <div />
            )}
            <div className="flex gap-2">
              <Button variant="secondary" type="button" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}

