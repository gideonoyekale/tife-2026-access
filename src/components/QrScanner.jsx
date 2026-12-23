import { useEffect, useRef, useState } from 'react'
import Spinner from './Spinner'
import { Html5Qrcode } from 'html5-qrcode'

export default function QrScanner({ onScan }) {
  const started = useRef(false)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(true)

  useEffect(() => {
    const scanner = new Html5Qrcode('qr-reader')
    let cancelled = false

    Html5Qrcode.getCameras()
      .then((cameras) => {
        if (cancelled) return null
        if (!cameras.length) {
          setError('Camera not available. Type the 4-digit code instead.')
          return null
        }
        const camera = cameras.find((item) => /back|rear|environment/i.test(item.label)) || cameras[0]
        started.current = true
        return scanner.start(
          camera.id,
          { fps: 8, qrbox: { width: 220, height: 220 } },
          (text) => onScan(text),
        )
      })
      .catch(() => {
        if (!cancelled) setError('Camera not available. Type the 4-digit code instead.')
      })
      .finally(() => {
        if (!cancelled) setStarting(false)
      })

    return () => {
      cancelled = true
      if (started.current) {
        scanner
          .stop()
          .catch(() => {})
          .finally(() => {
            started.current = false
          })
      }
    }
  }, [onScan])

  return (
    <div>
      <div id="qr-reader" className="scanner" />
      {starting ? (
        <p className="muted scanner-note">
          <Spinner label="Starting camera…" />
        </p>
      ) : null}
      {error ? <p className="muted scanner-note">{error}</p> : null}
    </div>
  )
}
