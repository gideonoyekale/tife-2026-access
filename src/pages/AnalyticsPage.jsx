import { useEffect, useMemo, useState } from 'react'
import { expectedGuests } from '../lib/guestModel'
import { getStore } from '../lib/store'

export default function AnalyticsPage() {
  const [guests, setGuests] = useState([])

  useEffect(() => {
    getStore().listGuests().then(setGuests)
  }, [])

  const stats = useMemo(() => {
    const given = guests.filter((guest) => guest.accessCardGiven)
    const waiting = guests.filter((guest) => !guest.accessCardGiven)
    const locations = {}
    guests.forEach((guest) => {
      const key = guest.location || 'Unknown'
      locations[key] = (locations[key] || 0) + (Number(guest.count) || 0)
    })
    return {
      rows: guests.length,
      total: expectedGuests(guests),
      given: expectedGuests(given),
      waiting: expectedGuests(waiting),
      individuals: guests.filter((guest) => guest.type === 'individual').length,
      groups: guests.filter((guest) => guest.type === 'group').length,
      locations: Object.entries(locations).sort((a, b) => b[1] - a[1]),
    }
  }, [guests])

  return (
    <section>
      <h1>Analytics</h1>
      <div className="stats">
        <article>
          <span>Total guests</span>
          <strong>{stats.total}</strong>
        </article>
        <article>
          <span>Cards given</span>
          <strong>{stats.given}</strong>
        </article>
        <article>
          <span>Still need cards</span>
          <strong>{stats.waiting}</strong>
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
    </section>
  )
}
