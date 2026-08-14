import type { Prospect } from './types'

export type MyProfile = {
  my_name?: string
  my_company?: string
  my_position?: string
}

export function renderTemplate(template: string, prospect: Prospect, my: MyProfile, extra?: { custom_note?: string }) {
  const fullName =
    prospect.full_name ??
    [prospect.first_name, prospect.last_name].filter(Boolean).join(' ') ??
    ''

  const vars: Record<string, string> = {
    '{first_name}': prospect.first_name ?? '',
    '{last_name}': prospect.last_name ?? '',
    '{full_name}': fullName,
    '{company}': prospect.company_name ?? '',
    '{position}': prospect.position ?? '',
    '{sector}': prospect.sector ?? '',
    '{custom_note}': extra?.custom_note ?? prospect.custom_note ?? '',
    '{my_name}': my.my_name ?? '',
    '{my_company}': my.my_company ?? '',
    '{my_position}': my.my_position ?? '',
    '{mutual_connections}': '',
  }

  let out = template
  for (const [k, v] of Object.entries(vars)) {
    out = out.split(k).join(v)
  }
  return out
}

