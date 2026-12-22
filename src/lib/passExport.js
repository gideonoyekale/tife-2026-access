import QRCode from 'qrcode'
import html2canvas from 'html2canvas'
import { downloadDataUrl, slugify } from './image'
import { guestPassText } from './guestModel'
import { passUrl } from './codes'

export async function qrDataUrl(code) {
  return QRCode.toDataURL(passUrl(code), {
    width: 512,
    margin: 1,
    color: { dark: '#3B2416', light: '#F7F0E4' },
  })
}

export async function downloadQr(guest) {
  const dataUrl = await qrDataUrl(guest.code)
  downloadDataUrl(dataUrl, `${slugify(guest.name)}-qr.png`)
}

function copyWithTextarea(text) {
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.left = '-9999px'
  document.body.appendChild(area)
  area.select()
  document.execCommand('copy')
  area.remove()
}

export async function copyPassText(guest) {
  copyWithTextarea(guestPassText(guest))
}

export async function downloadPassCard(element, guest) {
  const canvas = await html2canvas(element, {
    backgroundColor: '#F7F0E4',
    scale: 2,
    useCORS: true,
  })
  downloadDataUrl(canvas.toDataURL('image/png'), `${slugify(guest.name)}-access-card.png`)
}
