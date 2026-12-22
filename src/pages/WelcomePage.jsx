import Logo from '../components/Logo'
import { EVENT } from '../lib/constants'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function WelcomePage() {
  const { chooseEntry } = useAuth()
  const navigate = useNavigate()

  function enterAsGuest() {
    chooseEntry('guest')
    navigate('/guest')
  }

  function enterAsStaff() {
    chooseEntry('staff')
    navigate('/login')
  }

  return (
    <section className="welcome">
      <Logo variant="black" />
      <p className="eyebrow">{EVENT.couple}</p>
      <h1>Welcome to TiFe '26</h1>
      <p className="lede">How are you coming to the platform?</p>
      <div className="welcome-grid">
        <button type="button" className="welcome-card" onClick={enterAsGuest}>
          <span>Guest</span>
          <strong>Open my access pass</strong>
        </button>
        <button type="button" className="welcome-card" onClick={enterAsStaff}>
          <span>Staff</span>
          <strong>Sign in for gate or admin</strong>
        </button>
      </div>
    </section>
  )
}
