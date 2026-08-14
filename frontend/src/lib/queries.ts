import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from './api'
import type { Analytics, Prospect, ProspectStatus, Template } from './types'

export function useProspects() {
  return useQuery({
    queryKey: ['prospects'],
    queryFn: () => apiFetch<Prospect[]>('/api/prospects'),
  })
}

export function useCreateProspect() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<Prospect> & { company_name: string }) =>
      apiFetch<Prospect>('/api/prospects', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['prospects'] })
      await qc.invalidateQueries({ queryKey: ['analytics'] })
    },
  })
}

export function useMoveStage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: ProspectStatus }) =>
      apiFetch<Prospect>(`/api/prospects/${id}/move-stage`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['prospects'] })
      await qc.invalidateQueries({ queryKey: ['analytics'] })
    },
  })
}

export function useMarkContacted() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiFetch<Prospect>(`/api/prospects/${id}/mark-contacted`, { method: 'POST' }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['prospects'] })
      await qc.invalidateQueries({ queryKey: ['analytics'] })
    },
  })
}

export function useAddNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, note }: { id: number; note: string }) =>
      apiFetch<Prospect>(`/api/prospects/${id}/note?note=${encodeURIComponent(note)}`, { method: 'POST' }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['prospects'] })
    },
  })
}

export function useFindEmail() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, verify }: { id: number; verify?: boolean }) =>
      apiFetch<Prospect>(`/api/prospects/${id}/find-email?verify=${verify ?? true}`, { method: 'POST' }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['prospects'] })
    },
  })
}

export function useTemplates() {
  return useQuery({
    queryKey: ['templates'],
    queryFn: () => apiFetch<Template[]>('/api/templates'),
  })
}

export function useCreateTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<Template> & { title: string; category: string; content: string }) =>
      apiFetch<Template>('/api/templates', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['templates'] })
    },
  })
}

export function useUpdateTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: Partial<Template> }) =>
      apiFetch<Template>(`/api/templates/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['templates'] })
    },
  })
}

export function useDeleteTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => apiFetch<void>(`/api/templates/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['templates'] })
    },
  })
}

export function useAnalytics() {
  return useQuery({
    queryKey: ['analytics'],
    queryFn: () => apiFetch<Analytics>('/api/analytics'),
  })
}

export type Me = { id: number; email: string; daily_outreach_limit: number }

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () => apiFetch<Me>('/api/integrations/me'),
  })
}

export function useUpdateMe() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: Partial<Me>) =>
      apiFetch<Me>('/api/integrations/me', { method: 'PATCH', body: JSON.stringify(patch) }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['me'] })
      await qc.invalidateQueries({ queryKey: ['analytics'] })
    },
  })
}

export type IntegrationKey = { provider: string; is_active: boolean; created_at: string }

export function useIntegrationKeys() {
  return useQuery({
    queryKey: ['integrationKeys'],
    queryFn: () => apiFetch<IntegrationKey[]>('/api/integrations'),
  })
}

export function useSetIntegrationKey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: { provider: 'hunter' | 'apollo' | 'clearbit' | 'gmail' | 'anthropic'; value: string }) =>
      apiFetch<IntegrationKey>('/api/integrations', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['integrationKeys'] })
    },
  })
}

export function useDeleteIntegrationKey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (provider: string) => apiFetch<void>(`/api/integrations/${provider}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['integrationKeys'] })
    },
  })
}

export function useGmailStatus() {
  return useQuery({
    queryKey: ['gmailStatus'],
    queryFn: () => apiFetch<{ connected: boolean }>('/api/integrations/gmail/status'),
  })
}

export function useGmailAuthorize() {
  return useMutation({
    mutationFn: () => apiFetch<{ authorization_url: string }>('/api/integrations/gmail/authorize'),
  })
}

export function useSendEmail() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: { prospect_id: number; subject: string; body: string }) =>
      apiFetch<{ sent: boolean }>('/api/integrations/gmail/send', { method: 'POST', body: JSON.stringify(payload) }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['prospects'] })
      await qc.invalidateQueries({ queryKey: ['analytics'] })
    },
  })
}
