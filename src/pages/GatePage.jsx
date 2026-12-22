import { useCallback, useState } from 'react'
import QrScanner from '../components/QrScanner'
import { extractCode } from '../lib/codes'
import { getStore } from '../lib/store'
import { useAuth } from '../context/AuthContext'

export default function GatePage() {
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [guest, setGuest] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const findGuest = useCallback(async (value) => {
    setError('')
    setMessage('')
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
  }, [user])

  const onScan = useCallback(
    (text) => {
      const code = extractCode(text)
      if (code) findGuest(code)
    },
    [findGuest],
  )

  async function markGiven() {
    const updated = await getStore().setCardGiven(guest.id, true)
    setGuest(updated)
    setMessage(
      guest.type === 'group'
        ? `Give ${guest.count} cards to the leader.`
        : 'Physical card given. Online code is now closed.',
    )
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
        />
        <button type="submit">Find guest</button>
      </form>
      {error ? <p className="error">{error}</p> : null}
      {guest ? (
        <article className="panel guest-result">
          <div className="access-card__photo">
            {guest.photoUrl ? <img src={guest.photoUrl} alt={guest.name} /> : <span>{guest.name.slice(0, 1)}</span>}
          </div>
          <div>
            <p className="eyebrow">{guest.type === 'group' ? `Group · ${guest.count} cards` : 'Individual'}</p>
            <h2>{guest.name}</h2>
            <p>{guest.location}</p>
            <p>{guest.phone}</p>
            <p>Code {guest.code}</p>
            {guest.accessCardGiven ? (
              <p className="banner banner--warn">Physical card already given. Ask for the card.</p>
            ) : (
              <p className="banner">Still needs a physical card.</p>
            )}
            {user && !guest.accessCardGiven ? (
              <button type="button" onClick={markGiven}>
                {guest.type === 'group' ? `Give ${guest.count} cards to leader` : 'Give card'}
              </button>
            ) : null}
            {message ? <p className="muted">{message}</p> : null}
          </div>
        </article>
      ) : null}
    </section>
  )
}
