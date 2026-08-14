export function setToken(token: string) {
  localStorage.setItem('outreach_token', token)
}

export function clearToken() {
  localStorage.removeItem('outreach_token')
}

export function hasToken(): boolean {
  return Boolean(localStorage.getItem('outreach_token'))
}

export function getToken(): string | null {
  return localStorage.getItem('outreach_token')
}

