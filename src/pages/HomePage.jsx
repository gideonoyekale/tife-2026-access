import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AccessCard from '../components/AccessCard'
import Button from '../components/Button'
import { EVENT } from '../lib/constants'
import { extractCode } from '../lib/codes'
import { canCollectDigital } from '../lib/guestModel'
import { getStore } from '../lib/store'
import { useAuth } from '../context/AuthContext'

export default function HomePage() {
  const { user, clearEntry } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [guest, setGuest] = useState(null)
  const [error, setError] = useState('')
  const [lookingUp, setLookingUp] = useState(false)

  async function lookup(event) {
    event.preventDefault()
    setError('')
    setGuest(null)
    setLookingUp(true)
    try {
      const store = getStore()
      const code = extractCode(query)
      const found = code ? await store.findByCode(code) : await store.findByPhone(query)
      if (!found) {
        setError('No guest matched that phone number or code.')
        return
      }
      if (!canCollectDigital(found)) {
        setError('Physical card already given. Use the printed card at the gate.')
        return
      }
      setGuest(await store.collectDigital(found.id))
    } catch (err) {
      setError(err.message || 'Could not look up that pass. Try again.')
    } finally {
      setLookingUp(false)
    }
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
          disabled={lookingUp}
        />
        <Button type="submit" loading={lookingUp} loadingLabel="Looking up…">
          Open pass
        </Button>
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
