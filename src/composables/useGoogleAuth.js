/**
 * Helper login Google (Google Identity Services).
 *
 * Bila `VITE_GOOGLE_CLIENT_ID` diisi di `.env`, tombol Google resmi dirender
 * lewat script GIS. Bila tidak diisi (atau script gagal dimuat), LoginPage
 * otomatis beralih ke pemilih akun Google demo lokal.
 */

const GIS_SRC = 'https://accounts.google.com/gsi/client?hl=id'
let loadPromise = null

export function getGoogleClientId() {
  const raw = import.meta.env.VITE_GOOGLE_CLIENT_ID
  return typeof raw === 'string' ? raw.trim() : ''
}

export function loadGoogleIdentity(timeoutMs = 8000) {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser tidak tersedia.'))
  }
  if (window.google?.accounts?.id) return Promise.resolve(window.google)
  if (loadPromise) return loadPromise

  loadPromise = new Promise((resolve, reject) => {
    let script = document.querySelector('script[data-gis="true"]')
    let timer = 0
    let settled = false

    const cleanup = () => {
      if (timer) window.clearTimeout(timer)
      script?.removeEventListener('load', onLoad)
      script?.removeEventListener('error', onError)
    }
    const succeed = () => {
      if (settled) return
      settled = true
      cleanup()
      resolve(window.google)
    }
    const fail = () => {
      if (settled) return
      settled = true
      cleanup()
      script?.remove()
      loadPromise = null
      reject(new Error('Google Identity Services gagal dimuat.'))
    }
    const onLoad = () => {
      if (window.google?.accounts?.id) succeed()
      else fail()
    }
    const onError = () => fail()

    if (!script) {
      script = document.createElement('script')
      script.src = GIS_SRC
      script.async = true
      script.defer = true
      script.dataset.gis = 'true'
      document.head.appendChild(script)
    }
    script.addEventListener('load', onLoad)
    script.addEventListener('error', onError)
    timer = window.setTimeout(fail, timeoutMs)
  })

  return loadPromise
}

export function decodeGoogleCredential(credential) {
  const part = String(credential || '').split('.')[1]
  if (!part) throw new Error('Kredensial Google tidak valid.')
  const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
  const binary = window.atob(padded)
  let json = ''
  for (let i = 0; i < binary.length; i++) {
    json += `%${binary.charCodeAt(i).toString(16).padStart(2, '0')}`
  }
  return JSON.parse(decodeURIComponent(json))
}

export function parseGoogleCredential(credential, clientId) {
  let payload
  try {
    payload = decodeGoogleCredential(credential)
  } catch {
    throw new Error('Kredensial Google tidak valid.')
  }
  if (!payload || typeof payload !== 'object' || !payload.email) {
    throw new Error('Kredensial Google tidak lengkap.')
  }
  if (clientId && payload.aud && payload.aud !== clientId) {
    throw new Error('Kredensial Google bukan untuk aplikasi ini.')
  }
  if (payload.email_verified === false || payload.email_verified === 'false') {
    throw new Error('Email Google belum terverifikasi.')
  }
  if (payload.exp && Number(payload.exp) * 1000 < Date.now()) {
    throw new Error('Sesi login Google sudah kedaluwarsa. Silakan coba lagi.')
  }
  return payload
}
