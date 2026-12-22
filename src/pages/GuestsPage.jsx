import { useEffect, useMemo, useRef, useState } from 'react'
import AccessCard from '../components/AccessCard'
import GuestForm from '../components/GuestForm'
import { downloadGuestTemplate, parseGuestWorkbook } from '../lib/excel'
import { copyPassText, downloadPassCard, downloadQr } from '../lib/passExport'
import { getStore } from '../lib/store'
import { useAuth } from '../context/AuthContext'

export default function GuestsPage() {
  const { isAdmin } = useAuth()
  const [guests, setGuests] = useState([])
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('needs')
  const [selected, setSelected] = useState([])
  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(false)
  const [preview, setPreview] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const cardRef = useRef(null)

  async function reload() {
    setGuests(await getStore().listGuests())
  }

  useEffect(() => {
    reload().catch((err) => setError(err.message))
  }, [])

  const visible = useMemo(() => {
    return guests.filter((guest) => {
      const haystack = `${guest.name} ${guest.phone} ${guest.location} ${guest.code}`.toLowerCase()
      const matchesQuery = haystack.includes(query.toLowerCase())
      const matchesFilter =
        filter === 'all' ||
        (filter === 'needs' && !guest.accessCardGiven) ||
        (filter === 'given' && guest.accessCardGiven) ||
        (filter === 'group' && guest.type === 'group') ||
        (filter === 'individual' && guest.type === 'individual')
      return matchesQuery && matchesFilter
    })
  }, [guests, query, filter])

  function toggle(id) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  async function saveNew(form) {
    await getStore().createGuest(form)
    setCreating(false)
    await reload()
  }

  async function saveEdit(form) {
    await getStore().updateGuest(editing.id, form)
    setEditing(null)
    await reload()
  }

  async function bulkDelete() {
    if (!selected.length) return
    if (!window.confirm(`Delete ${selected.length} guest record(s)?`)) return
    await getStore().deleteGuests(selected)
    setSelected([])
    await reload()
  }

  async function importExcel(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    const rows = await parseGuestWorkbook(file)
    let created = 0
    const problems = []
    for (const row of rows) {
      try {
        await getStore().createGuest(row)
        created += 1
      } catch (err) {
        problems.push(`Row ${row.row}: ${err.message}`)
      }
    }
    await reload()
    setMessage(`Imported ${created} guest(s).${problems.length ? ` ${problems.join(' ')}` : ''}`)
  }

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Guest list</h1>
          <p className="muted">Only guests who still need a day-of card belong here.</p>
        </div>
        {isAdmin ? (
          <div className="row wrap">
            <button type="button" onClick={() => setCreating(true)}>
              Add guest
            </button>
            <button type="button" className="ghost" onClick={downloadGuestTemplate}>
              Excel template
            </button>
            <label className="button ghost">
              Upload Excel
              <input type="file" accept=".xlsx,.xls,.csv" hidden onChange={importExcel} />
            </label>
            <button type="button" className="danger" onClick={bulkDelete} disabled={!selected.length}>
              Delete selected
            </button>
          </div>
        ) : null}
      </div>

      <div className="toolbar">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, phone, code" />
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="needs">Still needs card</option>
          <option value="given">Card given</option>
          <option value="all">All guests</option>
          <option value="individual">Individuals</option>
          <option value="group">Groups</option>
        </select>
      </div>

      {message ? <p className="muted">{message}</p> : null}
      {error ? <p className="error">{error}</p> : null}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {isAdmin ? (
                <th>
                  <input
                    type="checkbox"
                    checked={visible.length > 0 && visible.every((guest) => selected.includes(guest.id))}
                    onChange={(event) =>
                      setSelected(event.target.checked ? visible.map((guest) => guest.id) : [])
                    }
                  />
                </th>
              ) : null}
              <th>Guest</th>
              <th>Type</th>
              <th>Count</th>
              <th>Code</th>
              <th>Card</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {visible.map((guest) => (
              <tr key={guest.id}>
                {isAdmin ? (
                  <td>
                    <input
                      type="checkbox"
                      checked={selected.includes(guest.id)}
                      onChange={() => toggle(guest.id)}
                    />
                  </td>
                ) : null}
                <td>
                  <strong>{guest.name}</strong>
                  <div className="muted">
                    {guest.phone} · {guest.location}
                  </div>
                </td>
                <td>{guest.type}</td>
                <td>{guest.count}</td>
                <td>{guest.code}</td>
                <td>
                  <button
                    type="button"
                    className={guest.accessCardGiven ? 'chip given' : 'chip'}
                    onClick={async () => {
                      await getStore().setCardGiven(guest.id, !guest.accessCardGiven)
                      await reload()
                    }}
                  >
                    {guest.accessCardGiven ? 'Given' : 'Needs card'}
                  </button>
                </td>
                <td className="row wrap">
                  {isAdmin ? (
                    <button type="button" className="ghost" onClick={() => setEditing(guest)}>
                      Edit
                    </button>
                  ) : null}
                  <button type="button" className="ghost" onClick={() => setPreview(guest)}>
                    Pass
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {creating ? (
        <div className="modal">
          <div className="panel">
            <h2>Add guest</h2>
            <GuestForm onSubmit={saveNew} onCancel={() => setCreating(false)} submitLabel="Create guest" />
          </div>
        </div>
      ) : null}

      {editing ? (
        <div className="modal">
          <div className="panel">
            <h2>Edit guest</h2>
            <GuestForm initial={editing} onSubmit={saveEdit} onCancel={() => setEditing(null)} />
          </div>
        </div>
      ) : null}

      {preview ? (
        <div className="modal">
          <div className="panel">
            <AccessCard guest={preview} cardRef={cardRef} />
            <div className="row wrap">
              <button type="button" onClick={() => downloadPassCard(cardRef.current, preview)}>
                Download card
              </button>
              <button
                type="button"
                className="ghost"
                onClick={async () => {
                  await copyPassText(preview)
                  setMessage('Pass copied as text.')
                }}
              >
                Copy as text
              </button>
              <button type="button" className="ghost" onClick={() => downloadQr(preview)}>
                Download QR
              </button>
              <button type="button" className="ghost" onClick={() => setPreview(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
