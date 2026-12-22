import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AccessCard from '../components/AccessCard'
import { EVENT } from '../lib/constants'
import { extractCode } from '../lib/codes'
import { getStore } from '../lib/store'
import { useAuth } from '../context/AuthContext'

export default function HomePage() {
  const { user, clearEntry } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [guest, setGuest] = useState(null)
  const [error, setError] = useState('')

  async function lookup(event) {
    event.preventDefault()
    setError('')
    setGuest(null)
    const store = getStore()
    const code = extractCode(query)
    const found = code ? await store.findByCode(code) : await store.findByPhone(query)
    if (!found) {
      setError('No guest matched that phone number or code.')
      return
    }
    setGuest(found)
  }

  return (
    <section className="hero-page">
      <p className="eyebrow">{EVENT.couple}</p>
      <h1>Collect your TiFe '26 pass</h1>
      <p className="lede">Enter your phone number or 4-digit code to open the temporary access card.</p>
      <form className="lookup" onSubmit={lookup}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Phone number or 4-digit code"
          required
        />
        <button type="submit">Open pass</button>
      </form>
      {error ? <p className="error">{error}</p> : null}
      {guest ? (
        <div className="pass-wrap">
          <AccessCard guest={guest} />
          <Link className="text-link" to={`/pass?code=${guest.code}`}>
            Open full pass page
          </Link>
        </div>
      ) : null}
      {!user ? (
        <p className="muted">
          Staff member?{' '}
          <button
            type="button"
            className="text-button"
            onClick={() => {
              clearEntry()
              navigate('/')
            }}
          >
            Go back
          </button>
        </p>
      ) : null}
    </section>
  )
}
