import { NavLink, useNavigate } from 'react-router-dom'
import Logo from './Logo'
import { EVENT } from '../lib/constants'
import { useAuth } from '../context/AuthContext'

export default function Shell({ children }) {
  const { user, logout, isAdmin, entry } = useAuth()
  const navigate = useNavigate()
  const hideNav = !user && entry !== 'staff'

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink to={user ? (isAdmin ? '/admin' : '/gate') : entry === 'guest' ? '/guest' : '/'} className="brand">
          <Logo />
        </NavLink>
        {hideNav ? null : (
          <nav>
            {user ? (
              <>
                <NavLink to="/gate">Gate</NavLink>
                <NavLink to="/guest">Guest pass</NavLink>
                {isAdmin ? <NavLink to="/admin">Guests</NavLink> : null}
                {isAdmin ? <NavLink to="/admin/analytics">Analytics</NavLink> : null}
                {isAdmin ? <NavLink to="/admin/staff">Admins</NavLink> : null}
                <button type="button" className="ghost light" onClick={handleLogout}>
                  Sign out
                </button>
              </>
            ) : (
              <NavLink to="/" end>
                Back
              </NavLink>
            )}
          </nav>
        )}
      </header>
      <main>{children}</main>
      <footer>
        <p>{EVENT.couple}</p>
      </footer>
    </div>
  )
}
