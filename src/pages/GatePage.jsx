import { useCallback, useState } from 'react'
import Button from '../components/Button'
import QrScanner from '../components/QrScanner'
import { extractCode } from '../lib/codes'
import { accessTypeLabel, resolveAccessType } from '../lib/guestModel'
import { getStore } from '../lib/store'
import { useAuth } from '../context/AuthContext'

export default function GatePage() {
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [guest, setGuest] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [finding, setFinding] = useState(false)
  const [marking, setMarking] = useState(false)

  const findGuest = useCallback(async (value) => {
    setError('')
    setMessage('')
    setFinding(true)
    try {
      const store = getStore()
      const code = extractCode(value)
      let found = code ? await store.findByCode(code) : null
      if (!found) found = await store.findByPhone(value)
      if (!found && user) {
        const list = await store.listGuests()
        found = list.find((item) => item.name.toLowerCase().includes(String(value).trim().toLowerCase()))
      }
      if (!found) {
        setGuest(null)
        setError('No matching guest.')
        return
      }
      setGuest(found)
    } catch (err) {
      setGuest(null)
      setError(err.message || 'Could not look up that guest. Try again.')
    } finally {
      setFinding(false)
    }
  }, [user])

  const onScan = useCallback(
    (text) => {
      const code = extractCode(text)
      if (code) findGuest(code)
    },
    [findGuest],
  )

  async function markGiven() {
    setMarking(true)
    setError('')
    try {
      const updated = await getStore().setAccessType(guest.id, 'physical')
      setGuest(updated)
      setMessage(
        guest.type === 'group'
          ? `Give ${guest.count} cards to the leader.`
          : 'Physical card given. Online code is now closed.',
      )
    } catch (err) {
      setError(err.message || 'Could not mark the card as given.')
    } finally {
      setMarking(false)
    }
  }

  return (
    <section className="gate">
      <h1>Gate desk</h1>
      <QrScanner onScan={onScan} />
      <form
        className="lookup"
        onSubmit={(event) => {
          event.preventDefault()
          findGuest(query)
        }}
      >
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Scan, code, phone, or name"
          disabled={finding}
        />
        <Button type="submit" loading={finding} loadingLabel="Finding…">
          Find guest
        </Button>
      </form>
      {error ? <p className="error">{error}</p> : null}
      {guest ? (
        <article className="panel guest-result">
          <div className="access-card__photo">
            <span>{guest.name.slice(0, 1)}</span>
          </div>
          <div>
            <p className="eyebrow">{guest.type === 'group' ? `Group · ${guest.count} cards` : 'Individual'}</p>
            <h2>{guest.name}</h2>
            <p>{guest.location}</p>
            <p>{guest.phone}</p>
            <p>Code {guest.code}</p>
            <p>Access: {accessTypeLabel(guest)}</p>
            {resolveAccessType(guest) === 'physical' ? (
              <p className="banner banner--warn">Physical card already given. Ask for the card.</p>
            ) : resolveAccessType(guest) === 'digital' ? (
              <p className="banner">Digital pass collected. Give the physical card and close the online code.</p>
            ) : (
              <p className="banner">No card issued yet. Give the physical card, or send the digital pass if they are not here.</p>
            )}
            {user && resolveAccessType(guest) !== 'physical' ? (
              <Button type="button" onClick={markGiven} loading={marking} loadingLabel="Saving…">
                {guest.type === 'group' ? `Give ${guest.count} cards to leader` : 'Give card'}
              </Button>
            ) : null}
            {message ? <p className="muted">{message}</p> : null}
          </div>
        </article>
      ) : null}
    </section>
  )
}
