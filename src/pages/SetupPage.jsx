import { useState } from 'react'
import Logo from '../components/Logo'
import { EVENT } from '../lib/constants'
import { saveFirebaseConfig } from '../lib/firebaseApp'
import { setMode } from '../lib/store'
import { useAuth } from '../context/AuthContext'

const emptyConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
}

export default function SetupPage() {
  const { refreshMode } = useAuth()
  const [config, setConfig] = useState(emptyConfig)
  const [error, setError] = useState('')

  async function startLocal() {
    setMode('local')
    await refreshMode('local')
  }

  async function startFirebase(event) {
    event.preventDefault()
    setError('')
    if (!config.apiKey || !config.projectId || !config.appId) {
      setError('Paste the Firebase apiKey, projectId, and appId.')
      return
    }
    saveFirebaseConfig(config)
    setMode('firebase')
    window.location.reload()
  }

  return (
    <div className="setup">
      <Logo variant="black" />
      <p className="eyebrow">{EVENT.couple}</p>
      <h1>Set up TiFe '26 Access</h1>
      <p className="lede">
        Use Firebase for phones at the gate, or try the app on this device first.
      </p>
      <div className="setup-grid">
        <section className="panel">
          <h2>Connect Firebase</h2>
          <form className="stack" onSubmit={startFirebase}>
            {Object.keys(emptyConfig).map((key) => (
              <label key={key}>
                {key}
                <input
                  value={config[key]}
                  onChange={(e) => setConfig((current) => ({ ...current, [key]: e.target.value.trim() }))}
                />
              </label>
            ))}
            {error ? <p className="error">{error}</p> : null}
            <button type="submit">Save Firebase config</button>
          </form>
        </section>
        <section className="panel">
          <h2>Preview on this device</h2>
          <p>Local preview keeps guests in this browser only. Use Firebase before the wedding day.</p>
          <button type="button" onClick={startLocal}>
            Continue locally
          </button>
        </section>
      </div>
    </div>
  )
}
