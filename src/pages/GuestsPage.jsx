import { useEffect, useMemo, useRef, useState } from 'react'
import AccessCard from '../components/AccessCard'
import Button from '../components/Button'
import GuestForm from '../components/GuestForm'
import Spinner from '../components/Spinner'
import { downloadGuestList, downloadGuestTemplate, parseGuestWorkbook } from '../lib/excel'
import { ACCESS_TYPES, accessTypeLabel, expectedGuests, guestsWithAccess, resolveAccessType } from '../lib/guestModel'
import { copyPassText, downloadPassCard, downloadQr, sharePassToWhatsApp } from '../lib/passExport'
import { getStore } from '../lib/store'
import { useAuth } from '../context/AuthContext'

export default function GuestsPage() {
  const { isAdmin } = useAuth()
  const [guests, setGuests] = useState([])
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('none')
  const [selected, setSelected] = useState([])
  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(false)
  const [preview, setPreview] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState('')
  const [busy, setBusy] = useState('')
  const [sharingId, setSharingId] = useState('')
  const [shareGuest, setShareGuest] = useState(null)
  const [whatsappUrl, setWhatsappUrl] = useState('')
  const cardRef = useRef(null)
  const shareRef = useRef(null)

  async function reload() {
    setGuests(await getStore().listGuests())
  }

  useEffect(() => {
    reload()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const visible = useMemo(() => {
    return guests.filter((guest) => {
      const haystack = `${guest.name} ${guest.phone} ${guest.location} ${guest.code}`.toLowerCase()
      const matchesQuery = haystack.includes(query.toLowerCase())
      const accessType = resolveAccessType(guest)
      const matchesFilter =
        filter === 'all' ||
        filter === accessType ||
        (filter === 'group' && guest.type === 'group') ||
        (filter === 'individual' && guest.type === 'individual')
      return matchesQuery && matchesFilter
    })
  }, [guests, query, filter])

  const accessCounts = useMemo(
    () => ({
      none: expectedGuests(guestsWithAccess(guests, 'none')),
      digital: expectedGuests(guestsWithAccess(guests, 'digital')),
      physical: expectedGuests(guestsWithAccess(guests, 'physical')),
    }),
    [guests],
  )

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
    setDeleting(true)
    setError('')
    try {
      await getStore().deleteGuests(selected)
      setSelected([])
      await reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  async function importExcel(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    setMessage('')
    setImporting(true)
    try {
      const rows = await parseGuestWorkbook(file)
      let created = 0
      let updated = 0
      const problems = []
      for (const row of rows) {
        try {
          const existing = row.phone ? await getStore().findByPhone(row.phone) : null
          if (existing) {
            await getStore().updateGuest(existing.id, row)
            updated += 1
          } else {
            await getStore().createGuest(row)
            created += 1
          }
        } catch (err) {
          problems.push(`Row ${row.row}: ${err.message}`)
        }
      }
      await reload()
      const parts = []
      if (created) parts.push(`added ${created}`)
      if (updated) parts.push(`updated ${updated}`)
      const summary = parts.length ? `Imported guests: ${parts.join(', ')}.` : 'No guests were imported.'
      setMessage(`${summary}${problems.length ? ` ${problems.join(' ')}` : ''}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setImporting(false)
    }
  }

  async function exportGuests() {
    setError('')
    setMessage('')
    setExporting(true)
    try {
      downloadGuestList(guests)
      setMessage(`Downloaded ${guests.length} guest record(s). Edit the file and upload it back to update the list.`)
    } catch (err) {
      setError(err.message || 'Could not download the guest list.')
    } finally {
      setExporting(false)
    }
  }

  async function changeAccess(guest, accessType) {
    setTogglingId(guest.id)
    setError('')
    try {
      await getStore().setAccessType(guest.id, accessType)
      await reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setTogglingId('')
    }
  }

  async function runPreviewAction(name, action) {
    setBusy(name)
    try {
      await action()
    } catch (err) {
      if (err?.name !== 'AbortError') setError('Could not complete that action. Try again.')
    } finally {
      setBusy('')
    }
  }

  async function markSharedDigital(guest) {
    if (resolveAccessType(guest) !== 'none') return
    await getStore().setAccessType(guest.id, 'digital')
    await reload()
  }

  async function startWhatsAppShare(guest) {
    setError('')
    setMessage('')
    setWhatsappUrl('')
    setSharingId(guest.id)
    setShareGuest(guest)
  }

  useEffect(() => {
    if (!shareGuest) return undefined
    let cancelled = false
    async function run() {
      const started = Date.now()
      while (!shareRef.current?.querySelector('img[alt^="QR code"]')) {
        if (Date.now() - started > 4000) throw new Error('Could not prepare the access card.')
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
      if (cancelled) return
      const result = await sharePassToWhatsApp(shareRef.current.querySelector('.access-card'), shareGuest)
      if (result === 'cancelled') return
      await markSharedDigital(shareGuest)
      if (result?.status === 'ready') {
        setWhatsappUrl(result.url)
        setMessage(`Card image downloaded for ${shareGuest.name}. Open WhatsApp and attach the image.`)
      } else {
        setMessage(`Pass shared with ${shareGuest.name}.`)
      }
    }
    run()
      .catch((err) => {
        if (err?.name !== 'AbortError') setError(err.message || 'Could not share that pass.')
      })
      .finally(() => {
        if (!cancelled) {
          setShareGuest(null)
          setSharingId('')
        }
      })
    return () => {
      cancelled = true
    }
  }, [shareGuest])

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Guest list</h1>
          <p className="muted">Guests with no card yet still need a digital pass or a physical card.</p>
        </div>
        {isAdmin ? (
          <div className="row wrap">
            <Button type="button" onClick={() => setCreating(true)} disabled={importing || deleting || exporting}>
              Add guest
            </Button>
            <Button type="button" className="ghost" onClick={downloadGuestTemplate} disabled={importing || deleting || exporting}>
              Excel template
            </Button>
            <Button
              type="button"
              className="ghost"
              onClick={exportGuests}
              disabled={loading || importing || deleting}
              loading={exporting}
              loadingLabel="Downloading…"
            >
              Download Excel
            </Button>
            <label className={`button ghost${importing ? ' is-loading' : ''}`}>
              {importing ? <span className="spinner" aria-hidden="true" /> : null}
              {importing ? 'Importing…' : 'Upload Excel'}
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                hidden
                disabled={importing || deleting || exporting}
                onChange={importExcel}
              />
            </label>
            <Button
              type="button"
              className="danger"
              onClick={bulkDelete}
              disabled={!selected.length || importing || exporting}
              loading={deleting}
              loadingLabel="Deleting…"
            >
              Delete selected
            </Button>
          </div>
        ) : null}
      </div>

      <div className="toolbar">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, phone, code" />
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="none">None</option>
          <option value="digital">Digital</option>
          <option value="physical">Physical</option>
          <option value="all">All guests</option>
          <option value="individual">Individuals</option>
          <option value="group">Groups</option>
        </select>
      </div>

      {!loading ? (
        <p className="muted access-summary">
          None {accessCounts.none} · Digital {accessCounts.digital} · Physical {accessCounts.physical}
        </p>
      ) : null}

      {message ? <p className="muted">{message}</p> : null}
      {whatsappUrl ? (
        <p>
          <a className="button" href={whatsappUrl} target="_blank" rel="noreferrer">
            Open WhatsApp
          </a>
        </p>
      ) : null}
      {error ? <p className="error">{error}</p> : null}

      {loading ? (
        <div className="page-loading">
          <Spinner label="Loading guests…" />
        </div>
      ) : (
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
                <th>Access</th>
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
                    {isAdmin ? (
                      <select
                        value={resolveAccessType(guest)}
                        disabled={Boolean(togglingId) || deleting}
                        onChange={(event) => changeAccess(guest, event.target.value)}
                      >
                        {ACCESS_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {accessTypeLabel(type)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className={`chip ${resolveAccessType(guest)}`}>{accessTypeLabel(guest)}</span>
                    )}
                    {togglingId === guest.id ? <div className="muted">Saving…</div> : null}
                  </td>
                  <td className="row wrap">
                    {isAdmin ? (
                      <Button type="button" className="ghost" onClick={() => setEditing(guest)}>
                        Edit
                      </Button>
                    ) : null}
                    <Button type="button" className="ghost" onClick={() => setPreview(guest)}>
                      Pass
                    </Button>
                    {resolveAccessType(guest) !== 'physical' ? (
                      <Button
                        type="button"
                        className="ghost"
                        loading={sharingId === guest.id}
                        loadingLabel="Sharing…"
                        disabled={Boolean(sharingId) || deleting}
                        onClick={() => startWhatsAppShare(guest)}
                      >
                        WhatsApp
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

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
              {resolveAccessType(preview) !== 'physical' ? (
                <Button
                  type="button"
                  loading={busy === 'whatsapp'}
                  loadingLabel="Preparing WhatsApp…"
                  disabled={Boolean(busy)}
                  onClick={() =>
                    runPreviewAction('whatsapp', async () => {
                      const result = await sharePassToWhatsApp(cardRef.current, preview)
                      if (result === 'cancelled') return
                      await markSharedDigital(preview)
                      setPreview((current) =>
                        current && resolveAccessType(current) === 'none'
                          ? { ...current, accessType: 'digital', digitalIssued: true }
                          : current,
                      )
                      if (result?.status === 'ready') {
                        setWhatsappUrl(result.url)
                        setMessage('Card image downloaded. Open WhatsApp and attach the image.')
                      } else {
                        setMessage('Pass shared.')
                      }
                    })
                  }
                >
                  Share on WhatsApp
                </Button>
              ) : null}
              <Button
                type="button"
                className="ghost"
                loading={busy === 'card'}
                loadingLabel="Preparing card…"
                disabled={Boolean(busy)}
                onClick={() => runPreviewAction('card', () => downloadPassCard(cardRef.current, preview))}
              >
                Download card
              </Button>
              <Button
                type="button"
                className="ghost"
                loading={busy === 'copy'}
                loadingLabel="Copying…"
                disabled={Boolean(busy)}
                onClick={() =>
                  runPreviewAction('copy', async () => {
                    await copyPassText(preview)
                    setMessage('Pass copied as text.')
                  })
                }
              >
                Copy as text
              </Button>
              <Button
                type="button"
                className="ghost"
                loading={busy === 'qr'}
                loadingLabel="Preparing QR…"
                disabled={Boolean(busy)}
                onClick={() => runPreviewAction('qr', () => downloadQr(preview))}
              >
                Download QR
              </Button>
              <Button type="button" className="ghost" onClick={() => setPreview(null)} disabled={Boolean(busy)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {shareGuest ? (
        <div className="pass-export-host" ref={shareRef} aria-hidden="true">
          <AccessCard guest={shareGuest} />
        </div>
      ) : null}
    </section>
  )
}
