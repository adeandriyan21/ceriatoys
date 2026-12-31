import { reactive, computed, watch, ref } from 'vue'
import {
  INITIAL_USERS,
  INITIAL_PRODUCTS,
  INITIAL_ORDERS,
  INITIAL_SETTINGS,
  INITIAL_VOUCHERS,
  INITIAL_PAYMENT_METHODS,
  INITIAL_LOGS,
} from '../data/initialData.js'

const STORAGE_KEY = 'ceriatoys_store_v1'
const GUEST_BOOT_KEY = 'ceriatoys_guest_boot_v1'
const VOUCHER_SEED_KEY = 'ceriatoys_vouchers_seed_v3'

const ROLE_DISPLAY_NAMES = {
  user: 'User',
  admin: 'Admin',
  operator: 'Owner',
}

function displayRoleName(role) {
  return ROLE_DISPLAY_NAMES[role] || role || 'User'
}

function readProfileImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Foto profil tidak bisa dibaca.'))
    reader.readAsDataURL(file)
  })
}

function loadProfileImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Format foto profil tidak didukung.'))
    image.src = src
  })
}

export async function fileToProfileImage(file, outputSize = 256) {
  if (!file) return ''
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Format foto harus JPG, PNG, atau WebP.')
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Ukuran foto maksimal 5 MB.')
  }

  const source = await readProfileImageFile(file)
  const image = await loadProfileImage(source)
  const sourceWidth = Number(image.naturalWidth || image.width || outputSize)
  const sourceHeight = Number(image.naturalHeight || image.height || outputSize)
  const side = Math.min(sourceWidth, sourceHeight)
  const sx = Math.max(0, (sourceWidth - side) / 2)
  const sy = Math.max(0, (sourceHeight - side) / 2)
  const canvas = document.createElement('canvas')
  canvas.width = outputSize
  canvas.height = outputSize
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Foto profil tidak bisa diproses.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, outputSize, outputSize)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, sx, sy, side, side, 0, 0, outputSize, outputSize)
  return canvas.toDataURL('image/jpeg', 0.86)
}

// Foto QRIS toko: pertahankan rasio & resolusi cukup tinggi agar kode tetap
// mudah dipindai, lalu kompres ke JPEG supaya hemat penyimpanan localStorage.
export async function fileToQrisImage(file, maxSize = 1000) {
  if (!file) return ''
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Format foto QRIS harus JPG, PNG, atau WebP.')
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Ukuran foto QRIS maksimal 5 MB.')
  }

  const source = await readProfileImageFile(file)
  const image = await loadProfileImage(source)
  const sourceWidth = Number(image.naturalWidth || image.width || maxSize)
  const sourceHeight = Number(image.naturalHeight || image.height || maxSize)
  const scale = Math.min(1, maxSize / Math.max(sourceWidth, sourceHeight, 1))
  const width = Math.max(1, Math.round(sourceWidth * scale))
  const height = Math.max(1, Math.round(sourceHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Foto QRIS tidak bisa diproses.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, width, height)
  return canvas.toDataURL('image/jpeg', 0.92)
}

// Bukti pembayaran dari pelanggan (transfer/QRIS): simpan rasio asli dengan
// resolusi sedang supaya bukti tetap terbaca tanpa memenuhi localStorage.
export async function fileToPaymentProof(file, maxSize = 900) {
  if (!file) return ''
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Format bukti pembayaran harus JPG, PNG, atau WebP.')
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Ukuran bukti pembayaran maksimal 5 MB.')
  }

  const source = await readProfileImageFile(file)
  const image = await loadProfileImage(source)
  const sourceWidth = Number(image.naturalWidth || image.width || maxSize)
  const sourceHeight = Number(image.naturalHeight || image.height || maxSize)
  const scale = Math.min(1, maxSize / Math.max(sourceWidth, sourceHeight, 1))
  const width = Math.max(1, Math.round(sourceWidth * scale))
  const height = Math.max(1, Math.round(sourceHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Bukti pembayaran tidak bisa diproses.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, width, height)
  return canvas.toDataURL('image/jpeg', 0.82)
}

function createDefaultState() {
  return {
    currentView: 'landing-1',
    users: structuredClone(INITIAL_USERS),
    currentUserId: null,
    products: structuredClone(INITIAL_PRODUCTS).map(migrateProduct),
    cart: [],
    orders: structuredClone(INITIAL_ORDERS).map(migrateOrder),
    vouchers: structuredClone(INITIAL_VOUCHERS),
    paymentMethods: structuredClone(INITIAL_PAYMENT_METHODS),
    settings: structuredClone(INITIAL_SETTINGS),
    logs: structuredClone(INITIAL_LOGS),
  }
}

function migrateUser(u) {
  let next = u
  if (!Array.isArray(next.claimedCoupons)) {
    next = { ...next, claimedCoupons: [] }
  }
  if (typeof next.avatarImage !== 'string') {
    next = { ...next, avatarImage: '' }
  }
  if (u.role === 'operator' && u.name === 'Nadia Wijaya') {
    next = { ...next, name: 'Owner' }
  }
  if (u.role === 'operator') {
    if (String(u.username || '').toLowerCase() === 'operator') {
      next = { ...next, username: 'owner' }
    }
    if (u.password === 'operator123') {
      next = { ...next, password: 'owner123' }
    }
  }
  return next
}

const LEGACY_ACCENT_COLORS = {
  '#9E4733': '#BD3F4D',
  '#435D75': '#276F89',
  '#9E7334': '#95540F',
  '#3E6B59': '#1F7A5A',
  '#5E5075': '#7750B8',
  '#FF5A5F': '#BD3F4D',
  '#E85D4A': '#BD3F4D',
}

function migrateProduct(product) {
  let next = product
  const id = String(next?.id || '')
  if (/^toy-\d+$/.test(id) && next?.image === `/products/${id}.jpg`) {
    next = { ...next, image: '' }
  }
  const accentColor = String(next?.accentColor || '').trim().toUpperCase()
  const migratedAccentColor = LEGACY_ACCENT_COLORS[accentColor]
  if (migratedAccentColor) {
    next = { ...next, accentColor: migratedAccentColor }
  }
  return next
}

function migrateProducts(savedProducts, defaultProducts) {
  const saved = savedProducts.map(migrateProduct)
  const existingIds = new Set(saved.map((product) => product?.id))
  const additions = defaultProducts.filter((product) => {
    const match = String(product?.id || '').match(/^toy-(\d+)$/)
    const number = Number(match?.[1] || 0)
    return number >= 13 && !existingIds.has(product.id)
  })
  return [...saved, ...additions]
}

function normalizeVoucherCode(code) {
  return String(code || '').trim().toUpperCase()
}

// Tambahkan voucher bawaan yang belum ada di data tersimpan (tanpa menghapus
// voucher yang sudah dibuat/diubah pemilik toko).
function seedMissingVouchers(savedVouchers, defaultVouchers) {
  const list = Array.isArray(savedVouchers) ? savedVouchers.filter(Boolean) : []
  const existingCodes = new Set(list.map((voucher) => normalizeVoucherCode(voucher.code)))
  const additions = defaultVouchers.filter(
    (voucher) => !existingCodes.has(normalizeVoucherCode(voucher.code))
  )
  return [...list, ...additions]
}

const PAYMENT_ICON_TYPES = ['cash', 'qris', 'transfer', 'card', 'ewallet', 'other']

function normalizePaymentCode(value) {
  return String(value || '').trim().toLowerCase()
}

function normalizePaymentIcon(icon) {
  const value = String(icon || '').trim().toLowerCase()
  return PAYMENT_ICON_TYPES.includes(value) ? value : 'other'
}

function migratePaymentMethod(method) {
  const source = method || {}
  const name = String(source.name || '').trim() || 'Metode Pembayaran'
  const fallbackCode =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 24) || 'metode'
  return {
    id: source.id || `pm-${fallbackCode}`,
    code: normalizePaymentCode(source.code) || fallbackCode,
    name,
    icon: normalizePaymentIcon(source.icon),
    description: String(source.description || '').trim(),
    qrisImage: normalizeQrisImage(source.qrisImage) || '',
    active: source.active !== false,
    createdAt: source.createdAt || '',
  }
}

const QRIS_IMAGE_DATA_URL = /^data:image\/(png|jpe?g|webp);base64,[a-z0-9+/=\s]+$/i
const QRIS_IMAGE_MAX_LENGTH = 3000000

function normalizeQrisImage(value) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  if (raw.length > QRIS_IMAGE_MAX_LENGTH || !QRIS_IMAGE_DATA_URL.test(raw)) return null
  return raw
}

function normalizePaymentProofImage(value) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  if (raw.length > QRIS_IMAGE_MAX_LENGTH || !QRIS_IMAGE_DATA_URL.test(raw)) return null
  return raw
}

export const PENDING_PAYMENT_STATUS = 'Menunggu Pembayaran'
export const PAID_ORDER_STATUSES = ['Diproses', 'Dikirim', 'Selesai']

export function isOrderPaid(order) {
  if (!order) return false
  if (order.paymentStatus === 'paid') return true
  if (order.paymentStatus === 'unpaid') return false
  return PAID_ORDER_STATUSES.includes(order.status)
}

function normalizeOrderStatus(status) {
  const value = String(status || '').trim()
  if (!value || value === 'Menunggu') return PENDING_PAYMENT_STATUS
  return value
}

function migrateOrder(order) {
  const source = order || {}
  const status = normalizeOrderStatus(source.status)
  const paid =
    source.paymentStatus === 'paid' ||
    (source.paymentStatus !== 'unpaid' && PAID_ORDER_STATUSES.includes(status))
  return {
    ...source,
    status,
    paymentStatus: paid ? 'paid' : 'unpaid',
    paidAt: paid ? String(source.paidAt || source.createdAt || '') : '',
    paymentProof: normalizePaymentProofImage(source.paymentProof) || '',
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      try {
        localStorage.setItem(VOUCHER_SEED_KEY, '1')
      } catch {
        // abaikan jika storage tidak tersedia
      }
      return createDefaultState()
    }
    const parsed = JSON.parse(raw)
    const defaults = createDefaultState()
    const merged = {
      ...defaults,
      ...parsed,
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
      users:
        Array.isArray(parsed.users) && parsed.users.length
          ? parsed.users.map(migrateUser)
          : defaults.users,
      products:
        Array.isArray(parsed.products) && parsed.products.length
          ? migrateProducts(parsed.products, defaults.products)
          : defaults.products,
      orders: Array.isArray(parsed.orders)
        ? parsed.orders.filter(Boolean).map(migrateOrder)
        : defaults.orders,
      vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : defaults.vouchers,
      paymentMethods:
        Array.isArray(parsed.paymentMethods) && parsed.paymentMethods.length
          ? parsed.paymentMethods.filter(Boolean).map(migratePaymentMethod)
          : defaults.paymentMethods,
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs : defaults.logs,
    }
    // Pastikan selalu ada minimal satu metode pembayaran yang aktif.
    if (!merged.paymentMethods.some((method) => method.active !== false)) {
      if (merged.paymentMethods.length) merged.paymentMethods[0].active = true
      else merged.paymentMethods = defaults.paymentMethods
    }
    // Sinkronkan sekali voucher bawaan terbaru ke localStorage lama.
    try {
      if (!localStorage.getItem(VOUCHER_SEED_KEY)) {
        merged.vouchers = seedMissingVouchers(merged.vouchers, defaults.vouchers)
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
        localStorage.setItem(VOUCHER_SEED_KEY, '1')
      }
    } catch {
      merged.vouchers = seedMissingVouchers(merged.vouchers, defaults.vouchers)
    }

    const active = merged.users.find((u) => u.id === merged.currentUserId)
    // Kunjungan pertama ke website selalu dimulai sebagai tamu di beranda,
    // tanpa otomatis masuk ke akun mana pun.
    let isFirstVisit = true
    try {
      isFirstVisit = !localStorage.getItem(GUEST_BOOT_KEY)
      if (isFirstVisit) localStorage.setItem(GUEST_BOOT_KEY, '1')
    } catch {
      // localStorage tidak tersedia, tetap mulai sebagai tamu
    }

    if (isFirstVisit) {
      merged.currentUserId = null
      merged.currentView = 'landing-1'
    } else if (!active) {
      const guestViews = ['landing-1', 'landing-2', 'landing-3', 'landing-4', 'login', 'register']
      merged.currentUserId = null
      merged.currentView = guestViews.includes(merged.currentView) ? merged.currentView : 'landing-1'
    } else if (active.role === 'user') {
      const allowedUserViews = ['landing-1', 'products', 'cart', 'history', 'profile', 'promo']
      merged.currentView = allowedUserViews.includes(merged.currentView) ? merged.currentView : 'products'
    } else {
      merged.currentView = merged.currentView === 'profile' ? 'profile' : 'dashboard'
    }
    return merged
  } catch {
    return createDefaultState()
  }
}

const state = reactive(loadState())
const toasts = reactive([])
const promoApplyRequest = ref('')
const catalogCategoryRequest = ref('')
const loginIntent = ref('user')

const LOGIN_INTENT_META = {
  user: {
    role: 'user',
    label: 'Pelanggan',
    title: 'Masuk Pelanggan',
    description: 'Masuk untuk berbelanja, melihat pesanan, dan mengelola akun Anda.',
    mismatch: 'Halaman ini khusus login pelanggan.',
  },
  staff: {
    role: 'staff',
    label: 'Admin / Owner',
    title: 'Masuk Admin & Owner',
    description: 'Halaman khusus Admin dan Owner untuk mengelola toko.',
    mismatch: 'Akses ini khusus Admin atau Owner. Gunakan tombol Masuk untuk pelanggan.',
  },
  admin: {
    role: 'admin',
    label: 'Admin',
    title: 'Masuk Admin',
    description: 'Masuk khusus admin untuk mengelola produk dan pesanan toko.',
    mismatch: 'Halaman ini khusus login admin.',
  },
  operator: {
    role: 'operator',
    label: 'Owner',
    title: 'Masuk Owner',
    description: 'Masuk khusus owner untuk mengelola sistem, akun, dan pengaturan toko.',
    mismatch: 'Halaman ini khusus login owner.',
  },
}

function resolveLoginIntent(intent) {
  return LOGIN_INTENT_META[intent] ? intent : 'user'
}

function getLoginIntentMeta(intent = loginIntent.value) {
  return LOGIN_INTENT_META[resolveLoginIntent(intent)]
}

watch(
  state,
  (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
    } catch {
      // ignore storage quota errors
    }
  },
  { deep: true }
)

function nowFormatted() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0))
}

export function useStore() {
  const currentUser = computed(
    () => state.users.find((u) => u.id === state.currentUserId) || null
  )

  const canManageCatalog = computed(
    () =>
      currentUser.value?.role === 'admin' ||
      currentUser.value?.role === 'operator'
  )

  const isOperator = computed(() => currentUser.value?.role === 'operator')
  const isAdmin = computed(() => currentUser.value?.role === 'admin')

  const activePaymentMethods = computed(() => {
    const list = Array.isArray(state.paymentMethods) ? state.paymentMethods : []
    return list.filter((method) => method && method.active !== false)
  })

  function findPaymentMethod(key) {
    const target = normalizePaymentCode(key)
    if (!target) return null
    const list = Array.isArray(state.paymentMethods) ? state.paymentMethods : []
    return (
      list.find(
        (method) =>
          method &&
          (normalizePaymentCode(method.code) === target ||
            normalizePaymentCode(method.id) === target ||
            normalizePaymentCode(method.name) === target)
      ) || null
    )
  }

  function getEffectivePrice(product) {
    if (!product) return 0
    const disc = Number(state.settings.globalDiscountPercent || 0)
    if (disc <= 0) return Number(product.price)
    return Math.max(1000, Math.round(Number(product.price) * (1 - disc / 100)))
  }

  const cartCount = computed(() =>
    state.cart.reduce((sum, item) => sum + Number(item.qty || 0), 0)
  )

  const cartDetailed = computed(() =>
    state.cart
      .map((entry) => {
        const product = state.products.find((p) => p.id === entry.productId)
        if (!product) return null
        const unitPrice = getEffectivePrice(product)
        return {
          productId: entry.productId,
          qty: entry.qty,
          product,
          unitPrice,
          subtotal: unitPrice * entry.qty,
        }
      })
      .filter(Boolean)
  )

  function showToast(message, type = 'info') {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    toasts.push({ id, message, type })
    setTimeout(() => {
      const idx = toasts.findIndex((t) => t.id === id)
      if (idx !== -1) toasts.splice(idx, 1)
    }, 3200)
  }

  function dismissToast(id) {
    const idx = toasts.findIndex((t) => t.id === id)
    if (idx !== -1) toasts.splice(idx, 1)
  }

  function addLog(action, actorName) {
    const actor =
      actorName ||
      (currentUser.value
        ? `${currentUser.value.name} (${currentUser.value.role === 'operator' ? 'owner' : currentUser.value.role})`
        : 'Sistem')
    state.logs.unshift({
      id: `l-${Date.now()}`,
      time: nowFormatted(),
      actor,
      action,
    })
    if (state.logs.length > 40) state.logs.length = 40
  }

  function navigate(viewName) {
    const publicViews = ['landing-1', 'landing-2', 'landing-3', 'landing-4', 'login', 'register']
    const userViews = ['landing-1', 'products', 'cart', 'history', 'profile', 'promo']
    const adminViews = ['dashboard', 'profile']

    if (!currentUser.value) {
      const nextView = publicViews.includes(viewName) ? viewName : 'landing-1'
      // Login default dari landing adalah khusus pelanggan; akses admin/owner lewat logo footer.
      if (nextView === 'login') loginIntent.value = 'user'
      state.currentView = nextView
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    const role = currentUser.value.role
    if (role === 'admin' || role === 'operator') {
      state.currentView = adminViews.includes(viewName) ? viewName : 'dashboard'
    } else {
      // user
      state.currentView = userViews.includes(viewName) ? viewName : 'products'
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function openLogin(intent = 'user') {
    if (currentUser.value) {
      loginIntent.value = resolveLoginIntent(intent)
      logout()
      return
    }
    // navigate() defaults guests to customer login; apply the requested intent after it.
    navigate('login')
    loginIntent.value = resolveLoginIntent(intent)
  }

  function login({ username, password, role }) {
    const cleanUser = String(username || '').trim().toLowerCase()
    const intent = resolveLoginIntent(loginIntent.value)
    const expectedRole = role || getLoginIntentMeta().role
    const found = state.users.find(
      (u) => u.username.toLowerCase() === cleanUser && u.password === password
    )
    if (!found) {
      return { ok: false, message: 'Username atau password tidak sesuai.' }
    }
    const roleMismatch =
      intent === 'staff'
        ? !['admin', 'operator'].includes(found.role)
        : expectedRole && found.role !== expectedRole
    if (roleMismatch) {
      const meta = getLoginIntentMeta(intent)
      return {
        ok: false,
        message: meta.mismatch,
      }
    }
    if (found.active === false) {
      return {
        ok: false,
        message: 'Akun ini sedang dinonaktifkan oleh Owner.',
      }
    }

    state.currentUserId = found.id
    if (found.role !== 'user') catalogCategoryRequest.value = ''
    loginIntent.value = 'user'
    addLog(
      `Login berhasil sebagai ${displayRoleName(found.role).toUpperCase()}`,
      `${found.name} (${found.role === 'operator' ? 'owner' : found.role})`
    )
    showToast(`Selamat datang, ${found.name}!`, 'success')
    state.currentView = found.role === 'user' ? 'products' : 'dashboard'
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return { ok: true }
  }

  function loginWithGoogle(profile) {
    const source = profile || {}
    const email = String(source.email || '').trim().toLowerCase()
    const name = String(source.name || '').trim()
    const sub = String(source.sub || '').trim()
    const picture = String(source.picture || '').trim()

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, message: 'Email akun Google tidak valid.' }
    }

    const byGoogleId =
      sub && state.users.find((u) => u.googleId && String(u.googleId) === sub)
    const byEmail = state.users.find(
      (u) => String(u.email || '').trim().toLowerCase() === email
    )
    const found = byGoogleId || byEmail

    if (found) {
      if (found.active === false) {
        return {
          ok: false,
          message: 'Akun ini sedang dinonaktifkan oleh Owner.',
        }
      }
      if (found.role !== 'user') {
        return {
          ok: false,
          message:
            'Email ini terdaftar sebagai akun internal. Gunakan username dan password.',
        }
      }
      // Tautkan sub asli Google; ganti id demo lama bila sebelumnya masuk lewat mode demo.
      if (sub && (!found.googleId || String(found.googleId).startsWith('demo-'))) {
        found.googleId = sub
      }
      if (!found.avatarImage && picture) found.avatarImage = picture

      state.currentUserId = found.id
      loginIntent.value = 'user'
      addLog('Login berhasil via Google', `${found.name} (user)`)
      showToast(`Selamat datang, ${found.name}!`, 'success')
      state.currentView = 'products'
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return { ok: true, created: false }
    }

    const localPart =
      email
        .split('@')[0]
        .toLowerCase()
        .replace(/[^a-z0-9._-]/g, '') || 'pengguna'
    let username = localPart
    let suffix = 1
    while (state.users.some((u) => String(u.username || '').toLowerCase() === username)) {
      username = `${localPart}${suffix++}`
    }

    const displayName =
      name ||
      localPart
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
    const palette = [
      '#4285F4',
      '#EA4335',
      '#FBBC05',
      '#34A853',
      '#7C4DFF',
      '#00897B',
    ]
    const newUser = {
      id: `u-google-${Date.now()}`,
      username,
      // Akun Google tidak memakai password; nilai acak memastikan login form biasa tidak bisa memakainya.
      password: `google-oauth:${sub || email}:${Date.now()}`,
      authProvider: 'google',
      googleId: sub || `email-${email}`,
      role: 'user',
      name: displayName,
      email,
      phone: '-',
      address: '-',
      avatarColor: palette[state.users.length % palette.length],
      avatarImage: picture,
      claimedCoupons: [],
      active: true,
      joinedAt: nowFormatted().slice(0, 10),
    }

    state.users.push(newUser)
    state.currentUserId = newUser.id
    loginIntent.value = 'user'
    addLog(`Mendaftar akun baru via Google "${newUser.username}"`, `${newUser.name} (user)`)
    showToast(`Selamat datang, ${newUser.name}!`, 'success')
    state.currentView = 'products'
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return { ok: true, created: true }
  }

  function register(payload) {
    const name = String(payload.name || '').trim()
    const uname = String(payload.username || '').trim().toLowerCase()
    const email = String(payload.email || '').trim()
    const password = String(payload.password || '')

    if (!name || !uname || !email || !password) {
      return { ok: false, message: 'Semua field wajib diisi.' }
    }
    if (password.length < 6) {
      return { ok: false, message: 'Password minimal 6 karakter.' }
    }
    if (payload.confirmPassword && payload.confirmPassword !== password) {
      return { ok: false, message: 'Konfirmasi password tidak sama.' }
    }
    if (state.users.some((u) => u.username.toLowerCase() === uname)) {
      return { ok: false, message: 'Username sudah terdaftar.' }
    }
    if (state.users.some((u) => String(u.email || '').toLowerCase() === email.toLowerCase())) {
      return { ok: false, message: 'Email sudah terdaftar.' }
    }

    const palette = ['#BD3F4D', '#95540F', '#7750B8', '#1F7A5A', '#9F2C43', '#276F89', '#9F2C43']
    const newUser = {
      id: `u-${Date.now()}`,
      username: uname,
      password,
      role: 'user',
      name,
      email,
      phone: String(payload.phone || '').trim() || '-',
      address: String(payload.address || '').trim() || '-',
      avatarColor: palette[state.users.length % palette.length],
      avatarImage: String(payload.avatarImage || payload.profilePicture || '').trim(),
      claimedCoupons: [],
      active: true,
      joinedAt: nowFormatted().slice(0, 10),
    }

    state.users.push(newUser)
    state.currentUserId = newUser.id
    addLog(`Mendaftar akun baru "${newUser.username}"`, `${newUser.name} (user)`)
    showToast(`Selamat datang, ${newUser.name}!`, 'success')
    state.currentView = 'products'
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return { ok: true }
  }

  function logout() {
    if (currentUser.value) {
      addLog('Logout dari sistem')
    }
    state.currentUserId = null
    state.cart = []
    state.currentView = 'landing-1'
    showToast('Anda telah keluar dari akun.', 'info')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function addToCart(productId, qty = 1) {
    if (!currentUser.value) {
      navigate('login')
      return
    }
    const product = state.products.find((p) => p.id === productId)
    if (!product || product.stock <= 0) {
      showToast('Maaf, stok mainan sedang habis.', 'error')
      return
    }
    const existing = state.cart.find((c) => c.productId === productId)
    const addQty = Math.max(1, Number(qty || 1))
    if (existing) {
      const nextQty = Math.min(product.stock, existing.qty + addQty)
      if (nextQty === existing.qty) {
        showToast('Jumlah di keranjang sudah mencapai batas stok.', 'info')
        return
      }
      existing.qty = nextQty
    } else {
      state.cart.push({ productId, qty: Math.min(product.stock, addQty) })
    }
    showToast(`${product.name} ditambahkan ke keranjang!`, 'success')
  }

  function updateCartQty(productId, delta) {
    const idx = state.cart.findIndex((c) => c.productId === productId)
    if (idx === -1) return
    const product = state.products.find((p) => p.id === productId)
    const maxStock = product ? product.stock : 99
    const nextQty = state.cart[idx].qty + delta
    if (nextQty <= 0) {
      state.cart.splice(idx, 1)
    } else {
      state.cart[idx].qty = Math.min(maxStock, nextQty)
    }
  }

  function removeFromCart(productId) {
    const idx = state.cart.findIndex((c) => c.productId === productId)
    if (idx !== -1) {
      state.cart.splice(idx, 1)
      showToast('Item dihapus dari keranjang.', 'info')
    }
  }

  function normalizePromoCode(code) {
    return String(code || '').trim().toUpperCase()
  }

  function voucherPercent(voucher) {
    const percent = Number(voucher?.percent ?? voucher?.discountPercent ?? voucher?.discount ?? 0)
    if (!Number.isFinite(percent)) return 0
    return Math.min(80, Math.max(0, percent))
  }

  function findPromoVoucher(code) {
    const target = normalizePromoCode(code)
    if (!target) return null

    const vouchers = Array.isArray(state.vouchers) ? state.vouchers : []
    const voucher = vouchers.find((item) => normalizePromoCode(item.code) === target)
    if (voucher) return voucher

    const legacyCode = normalizePromoCode(state.settings?.promoCode)
    if (legacyCode && target === legacyCode) {
      return {
        id: 'legacy-promo',
        code: legacyCode,
        percent: Number(state.settings?.promoCodePercent || 0),
        description: 'Kode promo toko',
        active: true,
      }
    }

    return null
  }

  function isVoucherUsed(code) {
    const target = normalizePromoCode(code)
    if (!target) return false
    const orders = Array.isArray(state.orders) ? state.orders : []
    return orders.some((order) => normalizePromoCode(order.promoCode) === target)
  }

  function checkout({ address, shippingMethod, shippingCost, promoInput, paymentMethod }) {
    if (!currentUser.value || cartDetailed.value.length === 0) {
      return { ok: false, message: 'Keranjang masih kosong.' }
    }
    const payment = findPaymentMethod(paymentMethod)
    if (!payment || payment.active === false) {
      return { ok: false, message: 'Pilih metode pembayaran yang aktif terlebih dahulu.' }
    }
    const subtotal = cartDetailed.value.reduce((s, x) => s + x.subtotal, 0)
    let discountAmount = 0
    let appliedCode = ''
    const voucher = promoInput ? findPromoVoucher(promoInput) : null
    // Voucher promo hanya bisa digunakan 1x; jika sudah pernah dipakai,
    // transaksi tetap diproses tanpa diskon.
    const promoUsed = voucher ? isVoucherUsed(voucher.code || promoInput) : false
    if (voucher && voucher.active !== false && !promoUsed) {
      appliedCode = normalizePromoCode(voucher.code || promoInput)
      discountAmount = Math.round(subtotal * (voucherPercent(voucher) / 100))
    }
    const promoIgnored = !!String(promoInput || '').trim() && !appliedCode
    const total = Math.max(0, subtotal - discountAmount + Number(shippingCost || 0))
    const orderId = `ORD-${Math.floor(2404 + Math.random() * 7500)}`

    const items = cartDetailed.value.map((c) => ({
      productId: c.productId,
      name: c.product.name,
      qty: c.qty,
      price: c.unitPrice,
    }))

    for (const item of cartDetailed.value) {
      const prod = state.products.find((p) => p.id === item.productId)
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.qty)
        prod.sold = (prod.sold || 0) + item.qty
      }
    }

    const order = {
      id: orderId,
      userId: currentUser.value.id,
      customerName: currentUser.value.name,
      address: address.trim(),
      shippingMethod,
      shippingCost: Number(shippingCost || 0),
      paymentMethod: payment.code,
      paymentMethodName: payment.name,
      paymentMethodIcon: payment.icon,
      promoCode: appliedCode,
      discount: discountAmount,
      discountAmount,
      total,
      status: PENDING_PAYMENT_STATUS,
      paymentStatus: 'unpaid',
      paidAt: '',
      paymentProof: '',
      createdAt: nowFormatted(),
      items,
    }

    state.orders.unshift(order)
    state.cart = []
    addLog(`Checkout pesanan ${orderId} via ${payment.name} senilai ${formatRupiah(total)}`)
    showToast(`Pesanan ${orderId} dibuat. Menunggu pembayaran.`, 'success')
    return { ok: true, order, promoIgnored }
  }

  function createVoucher(payload) {
    if (!isOperator.value) return { ok: false, message: 'Akses ditolak.' }

    const code = normalizePromoCode(payload.code).replace(/\s+/g, '')
    if (!code) return { ok: false, message: 'Kode voucher wajib diisi.' }

    const percent = Number(payload.percent ?? payload.discountPercent ?? 0)
    if (!Number.isFinite(percent) || percent < 1 || percent > 80) {
      return { ok: false, message: 'Diskon voucher harus antara 1-80%.' }
    }

    if (!Array.isArray(state.vouchers)) state.vouchers = []
    if (state.vouchers.some((voucher) => normalizePromoCode(voucher.code) === code)) {
      return { ok: false, message: 'Kode voucher sudah terdaftar.' }
    }

    const voucher = {
      id: `v-${Date.now()}`,
      code,
      percent,
      description: String(payload.description || '').trim(),
      active: true,
      createdAt: nowFormatted(),
    }

    state.vouchers.unshift(voucher)
    addLog(`Membuat voucher diskon ${voucher.code} (${voucher.percent}%)`)
    showToast(`Voucher ${voucher.code} berhasil dibuat.`, 'success')
    return { ok: true, voucher }
  }

  function toggleVoucher(voucherId) {
    if (!isOperator.value) return
    const voucher = state.vouchers?.find((item) => item.id === voucherId)
    if (!voucher) return
    voucher.active = voucher.active === false
    addLog(`${voucher.active ? 'Mengaktifkan' : 'Menonaktifkan'} voucher ${voucher.code}`)
    showToast(`Voucher ${voucher.code} ${voucher.active ? 'diaktifkan' : 'dinonaktifkan'}.`, 'info')
  }

  function deleteVoucher(voucherId) {
    if (!isOperator.value || !Array.isArray(state.vouchers)) return
    const idx = state.vouchers.findIndex((voucher) => voucher.id === voucherId)
    if (idx === -1) return
    const removed = state.vouchers[idx]
    state.vouchers.splice(idx, 1)
    addLog(`Menghapus voucher ${removed.code}`)
    showToast(`Voucher ${removed.code} dihapus.`, 'info')
  }

  function ensurePaymentMethods() {
    if (!Array.isArray(state.paymentMethods)) state.paymentMethods = []
    return state.paymentMethods
  }

  function createPaymentMethod(payload = {}) {
    if (!isOperator.value) {
      return { ok: false, message: 'Hanya Owner yang dapat menambah metode pembayaran.' }
    }
    const name = String(payload.name || '').trim()
    if (!name) return { ok: false, message: 'Nama metode pembayaran wajib diisi.' }
    if (name.length > 40) {
      return { ok: false, message: 'Nama metode pembayaran maksimal 40 karakter.' }
    }

    const methods = ensurePaymentMethods()
    if (
      methods.some(
        (method) => String(method.name || '').trim().toLowerCase() === name.toLowerCase()
      )
    ) {
      return { ok: false, message: 'Nama metode pembayaran sudah terdaftar.' }
    }

    const qrisImage = normalizeQrisImage(payload.qrisImage)
    if (qrisImage === null) {
      return { ok: false, message: 'Gambar QRIS tidak valid atau terlalu besar.' }
    }

    const baseSlug =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 24) || 'metode'
    let code = baseSlug
    let suffix = 2
    while (methods.some((method) => normalizePaymentCode(method.code) === code)) {
      code = `${baseSlug}-${suffix++}`
    }

    const method = {
      id: `pm-${Date.now()}`,
      code,
      name,
      icon: normalizePaymentIcon(payload.icon),
      description: String(payload.description || '').trim().slice(0, 160),
      qrisImage,
      active: payload.active === undefined ? true : payload.active !== false,
      createdAt: nowFormatted(),
    }
    methods.push(method)
    addLog(`Menambahkan metode pembayaran "${method.name}"`)
    showToast(`Metode pembayaran ${method.name} ditambahkan.`, 'success')
    return { ok: true, method }
  }

  function updatePaymentMethod(id, payload = {}) {
    if (!isOperator.value) {
      return { ok: false, message: 'Hanya Owner yang dapat mengedit metode pembayaran.' }
    }
    const methods = ensurePaymentMethods()
    const method = methods.find((item) => item.id === id)
    if (!method) return { ok: false, message: 'Metode pembayaran tidak ditemukan.' }

    const name = String(payload.name ?? method.name ?? '').trim()
    if (!name) return { ok: false, message: 'Nama metode pembayaran wajib diisi.' }
    if (name.length > 40) {
      return { ok: false, message: 'Nama metode pembayaran maksimal 40 karakter.' }
    }
    if (
      methods.some(
        (item) =>
          item.id !== method.id &&
          String(item.name || '').trim().toLowerCase() === name.toLowerCase()
      )
    ) {
      return { ok: false, message: 'Nama metode pembayaran sudah terdaftar.' }
    }

    const nextActive =
      payload.active === undefined ? method.active !== false : payload.active !== false
    if (
      method.active !== false &&
      !nextActive &&
      activePaymentMethods.value.length <= 1
    ) {
      return { ok: false, message: 'Minimal satu metode pembayaran harus tetap aktif.' }
    }

    const nextQrisImage = normalizeQrisImage(payload.qrisImage ?? method.qrisImage ?? '')
    if (nextQrisImage === null) {
      return { ok: false, message: 'Gambar QRIS tidak valid atau terlalu besar.' }
    }

    method.name = name
    method.icon = normalizePaymentIcon(payload.icon ?? method.icon)
    method.description = String(payload.description ?? method.description ?? '')
      .trim()
      .slice(0, 160)
    method.qrisImage = nextQrisImage
    method.active = nextActive
    addLog(`Memperbarui metode pembayaran "${method.name}"`)
    showToast(`Metode pembayaran ${method.name} diperbarui.`, 'success')
    return { ok: true, method }
  }

  function togglePaymentMethod(id) {
    if (!isOperator.value) {
      return { ok: false, message: 'Hanya Owner yang dapat mengubah metode pembayaran.' }
    }
    const methods = ensurePaymentMethods()
    const method = methods.find((item) => item.id === id)
    if (!method) return { ok: false, message: 'Metode pembayaran tidak ditemukan.' }

    const nextActive = method.active === false
    if (!nextActive && activePaymentMethods.value.length <= 1) {
      return { ok: false, message: 'Minimal satu metode pembayaran harus tetap aktif.' }
    }
    method.active = nextActive
    addLog(`${nextActive ? 'Mengaktifkan' : 'Menonaktifkan'} metode pembayaran ${method.name}`)
    showToast(
      `Metode pembayaran ${method.name} ${nextActive ? 'diaktifkan' : 'dinonaktifkan'}.`,
      'info'
    )
    return { ok: true, method }
  }

  function deletePaymentMethod(id) {
    if (!isOperator.value) {
      return { ok: false, message: 'Hanya Owner yang dapat menghapus metode pembayaran.' }
    }
    const methods = ensurePaymentMethods()
    const idx = methods.findIndex((item) => item.id === id)
    if (idx === -1) return { ok: false, message: 'Metode pembayaran tidak ditemukan.' }
    if (methods.length <= 1) {
      return { ok: false, message: 'Minimal satu metode pembayaran harus tersedia.' }
    }
    const removed = methods[idx]
    if (removed.active !== false && activePaymentMethods.value.length <= 1) {
      return { ok: false, message: 'Minimal satu metode pembayaran harus tetap aktif.' }
    }
    methods.splice(idx, 1)
    addLog(`Menghapus metode pembayaran "${removed.name}"`)
    showToast(`Metode pembayaran ${removed.name} dihapus.`, 'info')
    return { ok: true }
  }

  function claimPromo(code) {
    if (!currentUser.value) return { ok: false, message: 'Silakan login terlebih dahulu.' }
    const promoCode = normalizePromoCode(code)
    if (!promoCode) return { ok: false, message: 'Kode promo kosong.' }

    const voucher = findPromoVoucher(promoCode)
    if (!voucher || voucher.active === false) {
      return { ok: false, message: 'Kode promo tidak valid.' }
    }
    if (isVoucherUsed(voucher.code || promoCode)) {
      return {
        ok: false,
        message: 'Kode promo ini sudah pernah digunakan dan tidak bisa dipakai lagi.',
      }
    }

    const claimed = Array.isArray(currentUser.value.claimedCoupons)
      ? [...currentUser.value.claimedCoupons.map((item) => String(item || '').trim().toUpperCase()).filter(Boolean)]
      : []

    if (!claimed.includes(promoCode)) {
      claimed.push(promoCode)
      currentUser.value.claimedCoupons = claimed
      addLog(`Meng-claim kode promo ${promoCode}`)
    }

    return { ok: true }
  }

  function requestApplyPromo(code) {
    const promoCode = normalizePromoCode(code)
    if (!promoCode) return
    promoApplyRequest.value = promoCode
    navigate('cart')
  }

  function openCatalog(category = '') {
    catalogCategoryRequest.value = category || ''
    navigate('products')
  }

  function addProduct(payload) {
    if (!canManageCatalog.value) return
    const newProduct = {
      id: `p-${Date.now()}`,
      name: payload.name.trim(),
      category: payload.category,
      ageRange: payload.ageRange,
      price: Number(payload.price),
      originalPrice: Number(payload.originalPrice || payload.price),
      stock: Number(payload.stock),
      badge: payload.badge || 'Baru',
      svgKey: payload.svgKey || 'blocks',
      accentColor: payload.accentColor || '#BD3F4D',
      image: payload.image || '',
      description: payload.description || '',
      rating: 5.0,
      sold: 0,
    }
    state.products.unshift(newProduct)
    addLog(`Menambahkan produk baru: ${newProduct.name}`)
    showToast(`Mainan "${newProduct.name}" ditambahkan.`, 'success')
  }

  function updateProduct(id, payload) {
    if (!canManageCatalog.value) return
    const prod = state.products.find((p) => p.id === id)
    if (!prod) return
    Object.assign(prod, {
      name: payload.name.trim(),
      category: payload.category,
      ageRange: payload.ageRange,
      price: Number(payload.price),
      originalPrice: Number(payload.originalPrice || payload.price),
      stock: Number(payload.stock),
      badge: payload.badge || 'Baru',
      svgKey: payload.svgKey || prod.svgKey,
      accentColor: payload.accentColor || prod.accentColor,
      image: payload.image !== undefined ? payload.image : prod.image || '',
      description: payload.description || '',
    })
    addLog(`Memperbarui produk: ${prod.name}`)
    showToast(`Perubahan pada "${prod.name}" disimpan.`, 'success')
  }

  function deleteProduct(id) {
    if (!canManageCatalog.value) return
    const idx = state.products.findIndex((p) => p.id === id)
    if (idx === -1) return
    const removed = state.products[idx]
    state.products.splice(idx, 1)
    state.cart = state.cart.filter((c) => c.productId !== id)
    addLog(`Menghapus produk: ${removed.name}`)
    showToast(`Produk "${removed.name}" telah dihapus.`, 'info')
  }

  function findOrderById(orderId) {
    const id = String(orderId || '').trim()
    if (!id) return null
    return (Array.isArray(state.orders) ? state.orders : []).find((order) => order.id === id) || null
  }

  function canAccessOrder(order) {
    if (!order || !currentUser.value) return false
    return order.userId === currentUser.value.id || canManageCatalog.value
  }

  function updateOrderPaymentMethod(orderId, paymentMethod, { silent = false } = {}) {
    const order = findOrderById(orderId)
    if (!order) return { ok: false, message: 'Pesanan tidak ditemukan.' }
    if (!canAccessOrder(order)) return { ok: false, message: 'Akses ditolak.' }
    if (isOrderPaid(order) || order.status !== PENDING_PAYMENT_STATUS) {
      return {
        ok: false,
        message: 'Metode pembayaran tidak bisa diubah karena pesanan sudah dibayar.',
      }
    }
    const payment = findPaymentMethod(paymentMethod)
    if (!payment || payment.active === false) {
      return { ok: false, message: 'Pilih metode pembayaran yang aktif.' }
    }
    if (order.paymentMethod === payment.code && order.paymentMethodName === payment.name) {
      return { ok: true, order, unchanged: true }
    }
    order.paymentMethod = payment.code
    order.paymentMethodName = payment.name
    order.paymentMethodIcon = payment.icon
    if (!silent) {
      addLog(`Mengubah metode pembayaran pesanan ${order.id} menjadi ${payment.name}`)
      showToast(`Metode pembayaran ${order.id} diubah ke ${payment.name}.`, 'info')
    }
    return { ok: true, order }
  }

  function confirmOrderPayment(orderId, { paymentMethod, proof, silent = false } = {}) {
    const order = findOrderById(orderId)
    if (!order) return { ok: false, message: 'Pesanan tidak ditemukan.' }
    if (!canAccessOrder(order)) return { ok: false, message: 'Akses ditolak.' }
    if (order.status === 'Dibatalkan') {
      return { ok: false, message: 'Pesanan sudah dibatalkan.' }
    }
    if (isOrderPaid(order)) return { ok: true, order, alreadyPaid: true }

    const hasMethod =
      paymentMethod !== undefined && paymentMethod !== null && String(paymentMethod).trim() !== ''
    if (hasMethod) {
      const payment = findPaymentMethod(paymentMethod)
      if (!payment || payment.active === false) {
        return { ok: false, message: 'Pilih metode pembayaran yang aktif.' }
      }
      order.paymentMethod = payment.code
      order.paymentMethodName = payment.name
      order.paymentMethodIcon = payment.icon
    }

    if (proof !== undefined) {
      const proofImage = normalizePaymentProofImage(proof)
      if (proofImage === null) {
        return { ok: false, message: 'Bukti pembayaran tidak valid atau terlalu besar.' }
      }
      order.paymentProof = proofImage
    }

    order.paymentStatus = 'paid'
    order.paidAt = nowFormatted()
    if (order.status === PENDING_PAYMENT_STATUS) order.status = 'Diproses'

    if (!silent) {
      addLog(
        `Pembayaran pesanan ${order.id} dikonfirmasi via ${order.paymentMethodName || 'metode toko'}`
      )
      showToast(`Pembayaran ${order.id} diterima. Pesanan mulai diproses.`, 'success')
    }
    return { ok: true, order }
  }

  function updateOrderStatus(orderId, newStatus) {
    if (!canManageCatalog.value) return { ok: false, message: 'Akses ditolak.' }
    const order = findOrderById(orderId)
    if (!order) return { ok: false, message: 'Pesanan tidak ditemukan.' }
    const next = normalizeOrderStatus(newStatus)
    if (next === order.status) return { ok: true, order, unchanged: true }

    if (PAID_ORDER_STATUSES.includes(next) && !isOrderPaid(order)) {
      order.paymentStatus = 'paid'
      order.paidAt = nowFormatted()
      addLog(`Mengonfirmasi pembayaran pesanan ${order.id}`)
    }
    order.status = next
    addLog(`Mengubah status pesanan ${order.id} menjadi ${next}`)
    showToast(`Status ${order.id} diperbarui ke ${next}.`, 'success')
    return { ok: true, order }
  }

  function deleteOrder(orderId) {
    if (!isOperator.value || !Array.isArray(state.orders)) return { ok: false }
    const idx = state.orders.findIndex((order) => order.id === orderId)
    if (idx === -1) return { ok: false }
    const removed = state.orders[idx]
    state.orders.splice(idx, 1)
    addLog(`Menghapus pesanan ${removed.id}`)
    showToast(`Pesanan ${removed.id} dihapus.`, 'info')
    return { ok: true }
  }

  function updateProfile(payload) {
    if (!currentUser.value) return
    currentUser.value.name = payload.name.trim() || currentUser.value.name
    currentUser.value.email = payload.email.trim()
    currentUser.value.phone = payload.phone.trim()
    currentUser.value.address = payload.address.trim()
    if (payload.avatarImage !== undefined) {
      currentUser.value.avatarImage = String(payload.avatarImage || '').trim()
    }
    if (payload.newPassword && payload.newPassword.trim()) {
      currentUser.value.password = payload.newPassword.trim()
    }
    addLog('Memperbarui data profil akun')
    showToast('Profil berhasil diperbarui.', 'success')
  }

  function changeUserRole(userId, newRole) {
    if (!isOperator.value) return
    const target = state.users.find((u) => u.id === userId)
    if (!target) return
    if (target.id === currentUser.value?.id && newRole !== 'operator') {
      showToast('Tidak dapat menurunkan role akun Owner yang sedang aktif.', 'error')
      return
    }
    target.role = newRole
    addLog(`Mengubah role "${target.username}" menjadi ${newRole}`)
    showToast(`Role ${target.name} diubah ke ${displayRoleName(newRole).toUpperCase()}.`, 'success')
  }

  function toggleUserActive(userId) {
    if (!isOperator.value) return
    const target = state.users.find((u) => u.id === userId)
    if (!target) return
    if (target.id === currentUser.value?.id) {
      showToast('Tidak dapat menonaktifkan akun yang sedang Anda gunakan.', 'error')
      return
    }
    target.active = target.active === false
    addLog(
      `${target.active ? 'Mengaktifkan' : 'Menonaktifkan'} akun "${target.username}"`
    )
    showToast(
      `Akun ${target.username} ${target.active ? 'diaktifkan' : 'dinonaktifkan'}.`,
      'info'
    )
  }

  function updateSettings(payload) {
    if (!isOperator.value) return
    state.settings.storeName = payload.storeName.trim() || 'CeriaToys'
    state.settings.bannerText = payload.bannerText.trim()
    state.settings.globalDiscountPercent = Math.min(
      80,
      Math.max(0, Number(payload.globalDiscountPercent || 0))
    )
    state.settings.promoCode = String(payload.promoCode || '').trim().toUpperCase()
    state.settings.promoCodePercent = Math.min(
      80,
      Math.max(0, Number(payload.promoCodePercent || 0))
    )
    state.settings.freeShippingMin = Math.max(0, Number(payload.freeShippingMin || 0))

    if (state.settings.promoCode) {
      if (!Array.isArray(state.vouchers)) state.vouchers = []
      const existingVoucher = state.vouchers.find(
        (voucher) => normalizePromoCode(voucher.code) === state.settings.promoCode
      )
      if (existingVoucher) {
        existingVoucher.percent = state.settings.promoCodePercent
      } else if (state.settings.promoCodePercent > 0) {
        state.vouchers.unshift({
          id: `v-${Date.now()}`,
          code: state.settings.promoCode,
          percent: state.settings.promoCodePercent,
          description: 'Kode promo toko',
          active: true,
          createdAt: nowFormatted(),
        })
      }
    }

    addLog('Memperbarui pengaturan toko & promo global')
    showToast('Pengaturan toko berhasil disimpan.', 'success')
  }

  function resetDemoData() {
    if (!isOperator.value) return
    const fresh = createDefaultState()
    state.users = fresh.users
    state.products = fresh.products
    state.orders = fresh.orders
    state.vouchers = fresh.vouchers
    state.paymentMethods = fresh.paymentMethods
    state.settings = fresh.settings
    state.cart = []
    state.currentUserId = fresh.users.find((u) => u.role === 'operator')?.id || 'opr-1'
    state.logs = fresh.logs
    addLog('Mereset seluruh data toko ke kondisi awal demo')
    showToast('Data demo berhasil direset ke awal.', 'info')
  }

  return {
    state,
    toasts,
    loginIntent,
    currentUser,
    canManageCatalog,
    isOperator,
    isAdmin,
    cartCount,
    cartDetailed,
    getEffectivePrice,
    getLoginIntentMeta,
    navigate,
    openLogin,
    login,
    loginWithGoogle,
    register,
    logout,
    addToCart,
    updateCartQty,
    removeFromCart,
    checkout,
    confirmOrderPayment,
    updateOrderPaymentMethod,
    isOrderPaid,
    claimPromo,
    requestApplyPromo,
    promoApplyRequest,
    openCatalog,
    catalogCategoryRequest,
    createVoucher,
    toggleVoucher,
    deleteVoucher,
    activePaymentMethods,
    findPaymentMethod,
    createPaymentMethod,
    updatePaymentMethod,
    togglePaymentMethod,
    deletePaymentMethod,
    findPromoVoucher,
    isVoucherUsed,
    voucherPercent,
    addProduct,
    updateProduct,
    deleteProduct,
    updateOrderStatus,
    deleteOrder,
    updateProfile,
    changeUserRole,
    toggleUserActive,
    updateSettings,
    resetDemoData,
    showToast,
    dismissToast,
  }
}

