import { useEffect, useState } from 'react'
import Button from '../components/Button'
import Spinner from '../components/Spinner'
import { getStore } from '../lib/store'

export default function StaffPage() {
  const [staff, setStaff] = useState([])
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'admin' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [removingId, setRemovingId] = useState('')

  async function reload() {
    setStaff(await getStore().listStaff())
  }

  useEffect(() => {
    reload()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  async function addStaff(event) {
    event.preventDefault()
    setError('')
    setAdding(true)
    try {
      await getStore().addStaff(form)
      setForm({ name: '', email: '', password: '', role: 'admin' })
      await reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setAdding(false)
    }
  }

  async function removeStaff(id) {
    setError('')
    setRemovingId(id)
    try {
      await getStore().removeStaff(id)
      await reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setRemovingId('')
    }
  }

  return (
    <section>
      <h1>Admins and gate staff</h1>
      <form className="panel stack" onSubmit={addStaff}>
        <div className="grid-2">
          <label>
            Name
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              disabled={adding}
            />
          </label>
          <label>
            Role
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              disabled={adding}
            >
              <option value="admin">Admin</option>
              <option value="gate">Gate staff</option>
            </select>
          </label>
        </div>
        <label>
          Email
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
            disabled={adding}
          />
        </label>
        <label>
          Temporary password
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            disabled={adding}
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <Button type="submit" loading={adding} loadingLabel="Adding staff…">
          Add staff
        </Button>
      </form>
      {loading ? (
        <div className="page-loading">
          <Spinner label="Loading staff…" />
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {staff.map((person) => (
                <tr key={person.id}>
                  <td>{person.name}</td>
                  <td>{person.email}</td>
                  <td>{person.role}</td>
                  <td>
                    <Button
                      type="button"
                      className="ghost"
                      loading={removingId === person.id}
                      loadingLabel="Removing…"
                      disabled={Boolean(removingId) || adding}
                      onClick={() => removeStaff(person.id)}
                    >
                      Remove
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
