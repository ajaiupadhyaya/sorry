export type ProspectStatus =
  | 'prospects'
  | 'outreach_queue'
  | 'contacted'
  | 'connected'
  | 'in_conversation'
  | 'qualified'
  | 'unqualified'
  | 'dead'

export type EmailVerificationStatus = 'unknown' | 'valid' | 'invalid' | 'risky'

export type Prospect = {
  id: number
  first_name?: string | null
  last_name?: string | null
  full_name?: string | null
  position?: string | null
  company_name: string
  company_domain?: string | null
  sector?: string | null
  linkedin_url?: string | null
  email?: string | null
  email_verification: EmailVerificationStatus
  custom_tags: string[]
  custom_note?: string | null
  status: ProspectStatus
  queue_rank: number
  last_contacted_at?: string | null
  added_at: string
  updated_at: string
}

export type TemplateCategory = 'linkedin_connect' | 'linkedin_followup' | 'email_initial' | 'email_followup'

export type Template = {
  id: number
  title: string
  category: TemplateCategory
  content: string
  created_at: string
  updated_at: string
}

export type Analytics = {
  total_prospects: number
  by_status: Record<ProspectStatus, number>
  contacted_today: number
  daily_limit: number
}

