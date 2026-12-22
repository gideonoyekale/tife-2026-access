import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AccessCard from '../components/AccessCard'
import { extractCode } from '../lib/codes'
import { copyPassText, downloadPassCard, downloadQr } from '../lib/passExport'
import { getStore } from '../lib/store'

export default function PassPage() {
  const [params] = useSearchParams()
  const [guest, setGuest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const cardRef = useRef(null)
  const code = extractCode(params.get('code') || '')

  useEffect(() => {
    if (!code) {
      setLoading(false)
      return
    }
    getStore()
      .findByCode(code)
      .then(setGuest)
      .finally(() => setLoading(false))
  }, [code])

  if (!code) return <p className="error">This pass link is missing a code.</p>
  if (loading) return <p className="muted">Loading pass…</p>
  if (!guest) return <p className="error">No pass matched that code.</p>

  return (
    <section className="hero-page">
      <AccessCard guest={guest} cardRef={cardRef} />
      <div className="row wrap">
        <button type="button" onClick={() => downloadPassCard(cardRef.current, guest)}>
          Download card
        </button>
        <button
          type="button"
          className="ghost"
          onClick={async () => {
            try {
              await copyPassText(guest)
              setMessage('Pass copied as text.')
            } catch {
              setMessage('Could not copy the pass. Try again.')
            }
          }}
        >
          Copy as text
        </button>
        <button type="button" className="ghost" onClick={() => downloadQr(guest)}>
          Download QR
        </button>
      </div>
      {message ? <p className="muted">{message}</p> : null}
    </section>
  )
}
