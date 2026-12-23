import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import Spinner from '../components/Spinner'
import { getStore } from '../lib/store'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { login, createFirstAdmin, user, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [needsSetup, setNeedsSetup] = useState(false)
  const [checkingSetup, setCheckingSetup] = useState(true)
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [signedIn, setSignedIn] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    getStore()
      .getSetupState()
      .then((state) => setNeedsSetup(!state.setupComplete))
      .catch((err) => setError(err.message))
      .finally(() => setCheckingSetup(false))
  }, [])

  useEffect(() => {
    if (user && !signedIn && !submitting) {
      navigate(isAdmin ? '/admin' : '/gate', { replace: true })
    }
  }, [user, isAdmin, signedIn, submitting, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const profile = needsSetup ? await createFirstAdmin(form) : await login(form.email, form.password)
      setSignedIn(profile)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (signedIn) {
    const admin = signedIn.role === 'admin'
    return (
      <section className="narrow panel">
        <p className="eyebrow">{admin ? 'Admin' : 'Gate staff'}</p>
        <h1>{admin ? 'Signed in as admin' : 'Signed in as staff'}</h1>
        <p className="muted">
          {admin
            ? 'You can manage guests, analytics, admins, and the gate desk.'
            : 'You can use the gate desk and open a guest pass.'}
        </p>
        <button type="button" onClick={() => navigate(admin ? '/admin' : '/gate')}>
          Continue
        </button>
      </section>
    )
  }

  if (checkingSetup) {
    return (
      <section className="narrow panel">
        <Spinner label="Checking staff access…" />
      </section>
    )
  }

  return (
    <section className="narrow panel">
      <h1>{needsSetup ? 'Create the first admin' : 'Staff sign in'}</h1>
      <form className="stack" onSubmit={handleSubmit}>
        {needsSetup ? (
          <label>
            Name
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              disabled={submitting}
            />
          </label>
        ) : null}
        <label>
          Email
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
            disabled={submitting}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            disabled={submitting}
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <Button type="submit" loading={submitting} loadingLabel={needsSetup ? 'Creating admin…' : 'Signing in…'}>
          {needsSetup ? 'Create admin' : 'Sign in'}
        </Button>
      </form>
    </section>
  )
}
