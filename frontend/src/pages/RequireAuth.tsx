import { Navigate, Outlet } from 'react-router-dom'
import { hasToken } from '../lib/auth'

export function RequireAuth() {
  if (!hasToken()) return <Navigate to="/login" replace />
  return <Outlet />
}

