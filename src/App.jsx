import { Navigate, Route, Routes } from 'react-router-dom'
import Shell from './components/Shell'
import { useAuth } from './context/AuthContext'
import AnalyticsPage from './pages/AnalyticsPage'
import GatePage from './pages/GatePage'
import GuestsPage from './pages/GuestsPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import PassPage from './pages/PassPage'
import SetupPage from './pages/SetupPage'
import StaffPage from './pages/StaffPage'
import WelcomePage from './pages/WelcomePage'

function Guard({ children, adminOnly = false }) {
  const { user, ready, isAdmin } = useAuth()
  if (!ready) return <p className="muted">Loading…</p>
  if (!user) return <Navigate to="/" replace />
  if (adminOnly && !isAdmin) return <Navigate to="/gate" replace />
  return children
}

function RootPage() {
  const { user, isAdmin, entry } = useAuth()
  if (user) return <Navigate to={isAdmin ? '/admin' : '/gate'} replace />
  if (entry === 'guest') return <Navigate to="/guest" replace />
  if (entry === 'staff') return <Navigate to="/login" replace />
  return <WelcomePage />
}

export default function App() {
  const { ready, mode } = useAuth()

  if (!ready) return <div className="setup">Loading TiFe '26…</div>
  if (!mode) return <SetupPage />

  return (
    <Shell>
      <Routes>
        <Route path="/" element={<RootPage />} />
        <Route path="/guest" element={<HomePage />} />
        <Route path="/pass" element={<PassPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/gate"
          element={
            <Guard>
              <GatePage />
            </Guard>
          }
        />
        <Route
          path="/admin"
          element={
            <Guard adminOnly>
              <GuestsPage />
            </Guard>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <Guard adminOnly>
              <AnalyticsPage />
            </Guard>
          }
        />
        <Route
          path="/admin/staff"
          element={
            <Guard adminOnly>
              <StaffPage />
            </Guard>
          }
        />
      </Routes>
    </Shell>
  )
}
