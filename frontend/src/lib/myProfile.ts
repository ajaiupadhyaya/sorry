import type { MyProfile } from './merge'

const KEY = 'outreach_my_profile'

export function getMyProfile(): MyProfile {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return {}
    return JSON.parse(raw) as MyProfile
  } catch {
    return {}
  }
}

export function setMyProfile(p: MyProfile) {
  localStorage.setItem(KEY, JSON.stringify(p))
}

