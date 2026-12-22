import { useState } from 'react'
import { emptyGuest } from '../lib/guestModel'
import { compressImage } from '../lib/image'

export default function GuestForm({ initial, onSubmit, onCancel, submitLabel = 'Save guest' }) {
  const [form, setForm] = useState({ ...emptyGuest(), ...initial })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function update(field, value) {
    setForm((current) => {
      const next = { ...current, [field]: value }
      if (field === 'type' && value === 'individual') next.count = 1
      return next
    })
  }

  async function handlePhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const photoUrl = await compressImage(file)
    update('photoUrl', photoUrl)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await onSubmit(form)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <label>
        Full name
        <input value={form.name} onChange={(e) => update('name', e.target.value)} required />
      </label>
      <label>
        Phone number
        <input value={form.phone} onChange={(e) => update('phone', e.target.value)} required />
      </label>
      <label>
        Location coming from
        <input value={form.location} onChange={(e) => update('location', e.target.value)} required />
      </label>
      <div className="grid-2">
        <label>
          Type
          <select value={form.type} onChange={(e) => update('type', e.target.value)}>
            <option value="individual">Individual</option>
            <option value="group">Group</option>
          </select>
        </label>
        <label>
          Count
          <input
            type="number"
            min="1"
            value={form.count}
            disabled={form.type === 'individual'}
            onChange={(e) => update('count', e.target.value)}
          />
        </label>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={Boolean(form.accessCardGiven)}
          onChange={(e) => update('accessCardGiven', e.target.checked)}
        />
        Physical access card given
      </label>
      <label>
        Photo
        <input type="file" accept="image/*" onChange={handlePhoto} />
      </label>
      {form.photoUrl ? <img className="photo-preview" src={form.photoUrl} alt="Guest preview" /> : null}
      {initial?.code ? (
        <p className="muted">Access code {initial.code} stays the same and cannot be edited.</p>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
      <div className="row">
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        {onCancel ? (
          <button type="button" className="ghost" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  )
}
