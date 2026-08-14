import { Navigate, Route, Routes } from 'react-router-dom'
import { DashboardLayout } from './pages/DashboardLayout'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { RequireAuth } from './pages/RequireAuth'
import { PipelinePage } from './pages/PipelinePage'
import { QueuePage } from './pages/QueuePage'
import { TemplatesPage } from './pages/TemplatesPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { SettingsPage } from './pages/SettingsPage'
import { ImportPage } from './pages/ImportPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/app/pipeline" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<RequireAuth />}>
        <Route path="/app" element={<DashboardLayout />}>
          <Route path="pipeline" element={<PipelinePage />} />
          <Route path="queue" element={<QueuePage />} />
          <Route path="templates" element={<TemplatesPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="import" element={<ImportPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route index element={<Navigate to="pipeline" replace />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
