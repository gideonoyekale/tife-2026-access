import QRCode from 'qrcode'
import html2canvas from 'html2canvas'
import { downloadBlob, downloadDataUrl, slugify } from './image'
import { guestPassText, whatsappCaption } from './guestModel'
import { whatsappPhone } from './phones'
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

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Could not prepare the access card image.'))
    }, 'image/png')
  })
}

async function renderPassCard(element) {
  const host = document.createElement('div')
  host.className = 'pass-export-host'
  const clone = element.cloneNode(true)
  clone.classList.add('is-export')
  host.appendChild(clone)
  document.body.appendChild(host)
  try {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    return await html2canvas(clone, {
      backgroundColor: '#F7F0E4',
      scale: 2,
      useCORS: true,
      width: 420,
      windowWidth: 1200,
    })
  } finally {
    host.remove()
  }
}

export async function passCardFile(element, guest) {
  const canvas = await renderPassCard(element)
  const blob = await canvasToBlob(canvas)
  return new File([blob], `${slugify(guest.name)}-access-card.png`, { type: 'image/png' })
}

export async function downloadPassCard(element, guest) {
  const file = await passCardFile(element, guest)
  downloadBlob(file, file.name)
}

export async function sharePassToWhatsApp(element, guest) {
  const file = await passCardFile(element, guest)
  const text = whatsappCaption(guest)
  const payload = { files: [file], text, title: "TiFe '26 Access Pass" }
  if (navigator.canShare?.(payload)) {
    try {
      await navigator.share(payload)
      return 'shared'
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled'
      throw error
    }
  }
  downloadBlob(file, file.name)
  const phone = whatsappPhone(guest.phone)
  return {
    status: 'ready',
    url: `https://wa.me/${phone}?text=${encodeURIComponent(text)}`,
  }
}
