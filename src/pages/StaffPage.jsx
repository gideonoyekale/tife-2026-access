import { useEffect, useState } from 'react'
import { getStore } from '../lib/store'

export default function StaffPage() {
  const [staff, setStaff] = useState([])
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'admin' })
  const [error, setError] = useState('')

  async function reload() {
    setStaff(await getStore().listStaff())
  }

  useEffect(() => {
    reload().catch((err) => setError(err.message))
  }, [])

  async function addStaff(event) {
    event.preventDefault()
    setError('')
    try {
      await getStore().addStaff(form)
      setForm({ name: '', email: '', password: '', role: 'admin' })
      await reload()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section>
      <h1>Admins and gate staff</h1>
      <form className="panel stack" onSubmit={addStaff}>
        <div className="grid-2">
          <label>
            Name
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label>
            Role
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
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
          />
        </label>
        <label>
          Temporary password
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button type="submit">Add staff</button>
      </form>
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
                  <button
                    type="button"
                    className="ghost"
                    onClick={async () => {
                      try {
                        await getStore().removeStaff(person.id)
                        await reload()
                      } catch (err) {
                        setError(err.message)
                      }
                    }}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
