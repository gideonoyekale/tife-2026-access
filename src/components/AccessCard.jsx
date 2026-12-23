import { useEffect, useState } from 'react'
import Logo from './Logo'
import { EVENT } from '../lib/constants'
import { resolveAccessType } from '../lib/guestModel'
import { qrDataUrl } from '../lib/passExport'

export default function AccessCard({ guest, cardRef }) {
  const [qr, setQr] = useState('')

  useEffect(() => {
    let active = true
    qrDataUrl(guest.code).then((url) => {
      if (active) setQr(url)
    })
    return () => {
      active = false
    }
  }, [guest.code])

  return (
    <article className="access-card" ref={cardRef}>
      <div className="access-card__top">
        <Logo variant="black" />
        <p>{EVENT.couple}</p>
      </div>
      <div className="access-card__body">
        <div className="access-card__photo">
          <span>{guest.name.slice(0, 1)}</span>
        </div>
        <div>
          <p className="eyebrow">{guest.type === 'group' ? 'Group pass' : 'Guest pass'}</p>
          <h2>{guest.name}</h2>
          <p>{guest.location}</p>
          <p>{guest.phone}</p>
          {guest.type === 'group' ? <p>{guest.count} cards for the leader</p> : null}
        </div>
      </div>
      <div className="access-card__code">
        <div>
          <span>Access code</span>
          <strong>{guest.code}</strong>
        </div>
        {qr ? (
          <img src={qr} alt={`QR code for ${guest.name}`} />
        ) : (
          <div className="qr-placeholder" aria-label="Loading QR code">
            <span className="spinner" aria-hidden="true" />
          </div>
        )}
      </div>
      {resolveAccessType(guest) === 'physical' ? (
        <p className="banner banner--warn">Physical card already given. This online code is closed.</p>
      ) : (
        <p className="banner">Show this pass at the gate to collect the physical card.</p>
      )}
    </article>
  )
}
