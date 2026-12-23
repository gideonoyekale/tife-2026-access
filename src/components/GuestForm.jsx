import { useState } from 'react'
import Button from './Button'
import { emptyGuest, resolveAccessType } from '../lib/guestModel'

export default function GuestForm({ initial, onSubmit, onCancel, submitLabel = 'Save guest' }) {
  const [form, setForm] = useState({ ...emptyGuest(), ...initial, accessType: resolveAccessType(initial || emptyGuest()) })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function update(field, value) {
    setForm((current) => {
      const next = { ...current, [field]: value }
      if (field === 'type' && value === 'individual') next.count = 1
      return next
    })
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
      <label>
        Access status
        <select value={form.accessType} onChange={(e) => update('accessType', e.target.value)}>
          <option value="none">None</option>
          <option value="digital">Digital</option>
          <option value="physical">Physical</option>
        </select>
      </label>
      {initial?.code ? (
        <p className="muted">Access code {initial.code} stays the same and cannot be edited.</p>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
      <div className="row">
        <Button type="submit" loading={saving} loadingLabel="Saving…">
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" className="ghost" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  )
}
