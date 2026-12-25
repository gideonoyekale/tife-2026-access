import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AccessCard from '../components/AccessCard'
import Button from '../components/Button'
import Spinner from '../components/Spinner'
import { extractCode } from '../lib/codes'
import { canCollectDigital } from '../lib/guestModel'
import { copyPassText, downloadPassCard, downloadQr, sharePassToWhatsApp } from '../lib/passExport'
import { getStore } from '../lib/store'

export default function PassPage() {
  const [params] = useSearchParams()
  const [guest, setGuest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [closed, setClosed] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState('')
  const [whatsappUrl, setWhatsappUrl] = useState('')
  const cardRef = useRef(null)
  const code = extractCode(params.get('code') || '')

  useEffect(() => {
    if (!code) {
      setGuest(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setGuest(null)
    setClosed(false)
    const store = getStore()
    store
      .findByCode(code)
      .then(async (found) => {
        if (!found) {
          setGuest(null)
          return
        }
        if (!canCollectDigital(found)) {
          setClosed(true)
          setGuest(found)
          return
        }
        setGuest(await store.collectDigital(found.id))
      })
      .catch((err) => setMessage(err.message || 'Could not open that pass.'))
      .finally(() => setLoading(false))
  }, [code])

  async function runAction(name, action) {
    setBusy(name)
    setMessage('')
    try {
      await action()
    } catch (err) {
      if (err?.name !== 'AbortError') setMessage('Could not complete that action. Try again.')
    } finally {
      setBusy('')
    }
  }

  if (!code) return <p className="error">This pass link is missing a code.</p>
  if (loading) return <Spinner label="Loading pass…" />
  if (!guest) return <p className="error">{message || 'No pass matched that code.'}</p>
  if (closed) {
    return (
      <section className="hero-page">
        <AccessCard guest={guest} cardRef={cardRef} />
        <p className="error">Physical card already given. This online pass is closed.</p>
      </section>
    )
  }

  return (
    <section className="hero-page">
      <AccessCard guest={guest} cardRef={cardRef} />
      <div className="row wrap">
        <Button
          type="button"
          loading={busy === 'whatsapp'}
          loadingLabel="Preparing WhatsApp…"
          disabled={Boolean(busy)}
          onClick={() =>
            runAction('whatsapp', async () => {
              setWhatsappUrl('')
              const result = await sharePassToWhatsApp(cardRef.current, guest)
              if (result?.status === 'ready') {
                setWhatsappUrl(result.url)
                setMessage('Card image downloaded. Open WhatsApp and attach the image.')
              }
              if (result === 'shared') setMessage('Pass shared.')
            })
          }
        >
          Share on WhatsApp
        </Button>
        <Button
          type="button"
          className="ghost"
          loading={busy === 'card'}
          loadingLabel="Preparing card…"
          disabled={Boolean(busy)}
          onClick={() => runAction('card', () => downloadPassCard(cardRef.current, guest))}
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
            runAction('copy', async () => {
              await copyPassText(guest)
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
          onClick={() => runAction('qr', () => downloadQr(guest))}
        >
          Download QR
        </Button>
      </div>
      {message ? <p className="muted">{message}</p> : null}
      {whatsappUrl ? (
        <p>
          <a className="button" href={whatsappUrl} target="_blank" rel="noreferrer">
            Open WhatsApp
          </a>
        </p>
      ) : null}
    </section>
  )
}
