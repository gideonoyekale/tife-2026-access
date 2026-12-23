import { useEffect, useMemo, useState } from 'react'
import Spinner from '../components/Spinner'
import { expectedGuests, guestsWithAccess } from '../lib/guestModel'
import { getStore } from '../lib/store'

export default function AnalyticsPage() {
  const [guests, setGuests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getStore()
      .listGuests()
      .then(setGuests)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const stats = useMemo(() => {
    const physical = guestsWithAccess(guests, 'physical')
    const digital = guestsWithAccess(guests, 'digital')
    const none = guestsWithAccess(guests, 'none')
    const locations = {}
    guests.forEach((guest) => {
      const key = guest.location || 'Unknown'
      locations[key] = (locations[key] || 0) + (Number(guest.count) || 0)
    })
    return {
      rows: guests.length,
      total: expectedGuests(guests),
      physical: expectedGuests(physical),
      digital: expectedGuests(digital),
      none: expectedGuests(none),
      individuals: guests.filter((guest) => guest.type === 'individual').length,
      groups: guests.filter((guest) => guest.type === 'group').length,
      locations: Object.entries(locations).sort((a, b) => b[1] - a[1]),
    }
  }, [guests])

  return (
    <section>
      <h1>Analytics</h1>
      {loading ? (
        <div className="page-loading">
          <Spinner label="Loading analytics…" />
        </div>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
      {!loading ? (
        <>
          <div className="stats">
            <article>
              <span>Total guests</span>
              <strong>{stats.total}</strong>
            </article>
            <article>
              <span>Physical</span>
              <strong>{stats.physical}</strong>
            </article>
            <article>
              <span>Digital</span>
              <strong>{stats.digital}</strong>
            </article>
            <article>
              <span>None</span>
              <strong>{stats.none}</strong>
            </article>
            <article>
              <span>Guest rows</span>
              <strong>{stats.rows}</strong>
            </article>
            <article>
              <span>Individuals</span>
              <strong>{stats.individuals}</strong>
            </article>
            <article>
              <span>Groups</span>
              <strong>{stats.groups}</strong>
            </article>
          </div>
          <div className="panel">
            <h2>Guests by location</h2>
            <ul className="location-list">
              {stats.locations.map(([location, count]) => (
                <li key={location}>
                  <span>{location}</span>
                  <strong>{count}</strong>
                </li>
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </section>
  )
}
