<script setup>
import { ref, computed, watch } from 'vue'
import { useStore, formatRupiah, fileToQrisImage, PENDING_PAYMENT_STATUS } from '../composables/useStore.js'
import { ROLE_META, TOY_CATEGORIES } from '../data/initialData.js'
import ToyArt from './ToyArt.vue'
import ProductModal from './ProductModal.vue'
import ReceiptModal from './ReceiptModal.vue'
import PaymentIcon from './PaymentIcon.vue'
import GlassLensTabs from './GlassLensTabs.vue'

const {
  state,
  currentUser,
  canManageCatalog,
  isOperator,
  isAdmin,
  cartCount,
  cartDetailed,
  getEffectivePrice,
  addToCart,
  updateCartQty,
  removeFromCart,
  checkout,
  findPromoVoucher,
  isVoucherUsed,
  voucherPercent,
  showToast,
  addProduct,
  updateProduct,
  deleteProduct,
  updateOrderStatus,
  deleteOrder,
  confirmOrderPayment,
  isOrderPaid,
  changeUserRole,
  toggleUserActive,
  updateSettings,
  resetDemoData,
  createVoucher,
  toggleVoucher,
  deleteVoucher,
  activePaymentMethods,
  createPaymentMethod,
  updatePaymentMethod,
  togglePaymentMethod,
  deletePaymentMethod,
} = useStore()

const activeTab = ref(canManageCatalog.value ? 'kasir' : 'orders')
const orderFilter = ref('Semua')

// Kasir (POS)
const kasirSearch = ref('')
const kasirCategory = ref('Semua')
const kasirAddress = ref('')
const kasirShipping = ref('reguler')
const kasirPromo = ref('')
const kasirCustomerName = ref('')
const kasirPayAmount = ref(0)
const kasirPaymentMethod = ref('')

const kasirSelectedPayment = computed(
  () => activePaymentMethods.value.find((method) => method.code === kasirPaymentMethod.value) || null
)
const kasirIsCash = computed(() => kasirSelectedPayment.value?.icon === 'cash')

watch(
  activePaymentMethods,
  (methods) => {
    if (!methods.length) {
      kasirPaymentMethod.value = ''
      return
    }
    if (!methods.some((method) => method.code === kasirPaymentMethod.value)) {
      kasirPaymentMethod.value = methods[0].code
    }
  },
  { immediate: true }
)

const kasirCategories = computed(() => ['Semua', ...TOY_CATEGORIES.filter((c) => c !== 'Semua')])

const kasirProducts = computed(() => {
  const q = kasirSearch.value.trim().toLowerCase()
  return state.products.filter((p) => {
    const matchCat = kasirCategory.value === 'Semua' || p.category === kasirCategory.value
    const matchQ = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    return matchCat && matchQ
  })
})

const kasirSubtotal = computed(() => cartDetailed.value.reduce((s, x) => s + x.subtotal, 0))
const kasirShippingCost = computed(() => {
  if (cartDetailed.value.length === 0) return 0
  if (kasirShipping.value === 'pickup') return 0
  if (kasirShipping.value === 'express') return 35000
  // reguler
  const minFree = Number(state.settings.freeShippingMin || 0)
  if (minFree > 0 && kasirSubtotal.value >= minFree) return 0
  return 15000
})
const kasirDiscount = computed(() => {
  const code = String(kasirPromo.value || '').trim()
  if (!code) return 0
  const v = findPromoVoucher(code)
  if (!v || v.active === false || isVoucherUsed(v.code || code)) return 0
  return Math.round(kasirSubtotal.value * (voucherPercent(v) / 100))
})
const kasirTotal = computed(() => Math.max(0, kasirSubtotal.value - kasirDiscount.value + kasirShippingCost.value))
const kasirChange = computed(() => Math.max(0, Number(kasirPayAmount.value || 0) - kasirTotal.value))

const kasirShippingOptions = computed(() => {
  const minFree = Number(state.settings.freeShippingMin || 0)
  const freeRegular = minFree > 0 && kasirSubtotal.value >= minFree
  return [
    { id: 'pickup', label: 'Ambil di Toko', priceLabel: 'Gratis' },
    {
      id: 'reguler',
      label: 'Reguler',
      priceLabel: freeRegular ? 'Gratis' : formatRupiah(15000),
    },
    { id: 'express', label: 'Express', priceLabel: formatRupiah(35000) },
  ]
})

// Semua voucher yang masih bisa dipakai di kasir (aktif & belum pernah terpakai)
const kasirAvailableVouchers = computed(() =>
  (Array.isArray(state.vouchers) ? state.vouchers : [])
    .filter(
      (voucher) =>
        voucher &&
        voucher.active !== false &&
        String(voucher.code || '').trim() &&
        !isVoucherUsed(voucher.code)
    )
    .slice()
    .sort((a, b) =>
      String(a.code || '').toUpperCase().localeCompare(String(b.code || '').toUpperCase())
    )
)

function isKasirPromoSelected(code) {
  const target = String(code || '').trim().toUpperCase()
  if (!target) return false
  return String(kasirPromo.value || '').trim().toUpperCase() === target
}

function toggleKasirPromo(code) {
  const target = String(code || '').trim().toUpperCase()
  if (!target) return
  kasirPromo.value = isKasirPromoSelected(target) ? '' : target
}

function handleKasirAdd(product) {
  addToCart(product.id, 1)
}

const receiptOrder = ref(null)
const receiptMeta = ref({ cashier: '', customerName: '', payAmount: 0, change: 0 })

function openReceipt(order, meta = {}) {
  receiptOrder.value = order
  receiptMeta.value = {
    cashier: '',
    customerName: '',
    payAmount: 0,
    change: 0,
    ...meta,
  }
}

function closeReceipt() {
  receiptOrder.value = null
}

function handleKasirCheckout() {
  if (cartDetailed.value.length === 0) {
    showToast('Keranjang kasir masih kosong.', 'error')
    return
  }
  if (!kasirSelectedPayment.value) {
    showToast('Pilih metode pembayaran terlebih dahulu.', 'error')
    return
  }
  const isCash = kasirIsCash.value
  const customerName = kasirCustomerName.value.trim()
  const payAmount = isCash ? Number(kasirPayAmount.value || 0) : 0
  const address = kasirAddress.value.trim() || (customerName ? `Pelanggan: ${customerName}` : 'Pembelian langsung (kasir)')
  const result = checkout({
    address,
    shippingMethod: kasirShipping.value === 'pickup' ? 'Ambil di Toko' : kasirShipping.value === 'express' ? 'Express' : 'Reguler',
    shippingCost: kasirShippingCost.value,
    promoInput: kasirPromo.value,
    paymentMethod: kasirSelectedPayment.value.code,
  })
  if (!result || !result.ok) {
    showToast(result?.message || 'Transaksi kasir gagal.', 'error')
    return
  }
  // Transaksi kasir dibayar langsung di tempat, jadi pesanan tidak perlu
  // melewati tahap "Menunggu Pembayaran".
  confirmOrderPayment(result.order.id, { silent: true })
  openReceipt(result.order, {
    cashier: currentUser.value?.name || '',
    customerName: customerName || result.order.customerName,
    payAmount,
    change: isCash ? Math.max(0, payAmount - Number(result.order.total || 0)) : 0,
  })
  kasirPromo.value = ''
  kasirPayAmount.value = 0
  kasirCustomerName.value = ''
  // keep address as convenience
  showToast(`Transaksi kasir berhasil. Order ${result.order.id}.`, 'success')
}

function resetKasirFilters() {
  kasirSearch.value = ''
  kasirCategory.value = 'Semua'
}

function clearKasirCart() {
  if (cartDetailed.value.length === 0) return
  const ids = cartDetailed.value.map((i) => i.productId)
  for (const id of ids) {
    // set qty to 0 by decrementing a lot (updateCartQty removes silently)
    const item = cartDetailed.value.find((x) => x.productId === id)
    if (item) updateCartQty(id, -(item.qty || 999))
  }
}

const showCrudModal = ref(false)
const editingProduct = ref(null)

const settingsForm = ref({
  storeName: state.settings.storeName,
  bannerText: state.settings.bannerText,
  globalDiscountPercent: state.settings.globalDiscountPercent,
  promoCode: state.settings.promoCode,
  promoCodePercent: state.settings.promoCodePercent,
  freeShippingMin: state.settings.freeShippingMin,
})

const voucherForm = ref({
  code: '',
  percent: 10,
  description: '',
})
const voucherError = ref('')

watch(
  () => state.settings,
  (val) => {
    settingsForm.value = { ...val }
  },
  { deep: true }
)


const visibleOrders = computed(() => {
  if (canManageCatalog.value) return state.orders
  return state.orders.filter((o) => o.userId === currentUser.value?.id)
})

const orderFilterOptions = [
  'Semua',
  PENDING_PAYMENT_STATUS,
  'Diproses',
  'Dikirim',
  'Selesai',
  'Dibatalkan',
]

const filteredOrders = computed(() => {
  if (orderFilter.value === 'Semua') return visibleOrders.value
  return visibleOrders.value.filter((o) => o.status === orderFilter.value)
})

const orderStatusCounts = computed(() => {
  const counts = {
    Semua: visibleOrders.value.length,
    [PENDING_PAYMENT_STATUS]: 0,
    Diproses: 0,
    Dikirim: 0,
    Selesai: 0,
    Dibatalkan: 0,
  }
  for (const o of visibleOrders.value) {
    if (counts[o.status] !== undefined) counts[o.status] += 1
  }
  return counts
})

const ORDER_FILTER_META = {
  Semua: { label: 'Semua', icon: 'grid' },
  [PENDING_PAYMENT_STATUS]: { label: 'Menunggu Bayar', icon: 'clock' },
  Diproses: { label: 'Diproses', icon: 'box' },
  Dikirim: { label: 'Dikirim', icon: 'truck' },
  Selesai: { label: 'Selesai', icon: 'check' },
  Dibatalkan: { label: 'Dibatalkan', icon: 'x' },
}

const orderFilterItems = computed(() =>
  orderFilterOptions.map((opt) => {
    const count = orderStatusCounts.value[opt] ?? 0
    return {
      value: opt,
      label: ORDER_FILTER_META[opt]?.label || opt,
      icon: ORDER_FILTER_META[opt]?.icon || 'tag',
      badge: count > 0 ? count : null,
    }
  })
)

const totalRevenue = computed(() =>
  state.orders
    .filter((o) => o.status !== 'Dibatalkan' && isOrderPaid(o))
    .reduce((sum, o) => sum + Number(o.total || 0), 0)
)

const lowStockCount = computed(
  () => state.products.filter((p) => p.stock <= 5).length
)

const userSpentTotal = computed(() =>
  visibleOrders.value
    .filter((o) => o.status !== 'Dibatalkan' && isOrderPaid(o))
    .reduce((sum, o) => sum + Number(o.total || 0), 0)
)

const statusBadgeMap = {
  [PENDING_PAYMENT_STATUS]: 'badge-amber',
  Menunggu: 'badge-amber',
  Diproses: 'badge-user',
  Dikirim: 'badge-purple',
  Selesai: 'badge-mint',
  Dibatalkan: 'badge-coral',
}

const orderFlow = [PENDING_PAYMENT_STATUS, 'Diproses', 'Dikirim', 'Selesai']

const nextActionMap = {
  [PENDING_PAYMENT_STATUS]: { label: 'Pembayaran Diterima', next: 'Diproses', icon: '✓' },
  Diproses: { label: 'Kirim Pesanan', next: 'Dikirim', icon: '🚚' },
  Dikirim: { label: 'Selesaikan Pesanan', next: 'Selesai', icon: '✓' },
}

function getNextAction(status) {
  return nextActionMap[status] || null
}

function advanceOrder(order) {
  const action = getNextAction(order.status)
  if (!action) return
  if (order.status === PENDING_PAYMENT_STATUS) {
    const confirmed = window.confirm(
      `Konfirmasi pembayaran ${order.id} sudah diterima? Pesanan akan mulai diproses.`
    )
    if (!confirmed) return
  }
  updateOrderStatus(order.id, action.next)
}

function statusStepIndex(status) {
  const idx = orderFlow.indexOf(status)
  return idx === -1 ? -1 : idx
}

function orderStatusClass(status) {
  return 'status-' + String(status || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

function orderPaymentStateLabel(order) {
  return isOrderPaid(order) ? 'Lunas' : 'Belum Dibayar'
}

function orderProcessHint(order) {
  if (order.status === PENDING_PAYMENT_STATUS) {
    return 'Menunggu pembayaran pelanggan. Konfirmasi setelah dana diterima.'
  }
  if (order.status === 'Diproses') return 'Pesanan sudah dibayar dan sedang disiapkan.'
  if (order.status === 'Dikirim') return 'Pesanan sedang dalam perjalanan ke pelanggan.'
  return ''
}

const proofPreview = ref(null)

function openProofPreview(order) {
  if (!order?.paymentProof) return
  proofPreview.value = order
}

function closeProofPreview() {
  proofPreview.value = null
}

function openCreateProduct() {
  editingProduct.value = null
  showCrudModal.value = true
}

function openEditProduct(prod) {
  editingProduct.value = prod
  showCrudModal.value = true
}

function handleSaveProduct(payload) {
  if (editingProduct.value) {
    updateProduct(editingProduct.value.id, payload)
  } else {
    addProduct(payload)
  }
  showCrudModal.value = false
}

function handleSaveSettings() {
  updateSettings(settingsForm.value)
}

function handleDeleteOrder(order) {
  if (!window.confirm(`Hapus pesanan ${order.id}? Tindakan ini tidak bisa dibatalkan.`)) return
  deleteOrder(order.id)
}

function handleCreateVoucher() {
  voucherError.value = ''
  const result = createVoucher(voucherForm.value)
  if (!result.ok) {
    voucherError.value = result.message
    return
  }
  voucherForm.value = { code: '', percent: 10, description: '' }
}

const vouchers = computed(() => (Array.isArray(state.vouchers) ? state.vouchers : []))
const activeVoucherCount = computed(() =>
  vouchers.value.filter((voucher) => voucher.active !== false && !isVoucherUsed(voucher.code)).length
)
const totalUsedVouchers = computed(() =>
  vouchers.value.filter((voucher) => isVoucherUsed(voucher.code)).length
)

function voucherUsedOrder(code) {
  const normalized = String(code || '').trim().toUpperCase()
  if (!normalized) return null
  return (
    state.orders.find(
      (order) => String(order.promoCode || '').trim().toUpperCase() === normalized
    ) || null
  )
}

function voucherClaimedCount(code) {
  const normalized = String(code || '').trim().toUpperCase()
  if (!normalized) return 0
  return state.users.filter((user) => {
    const claimed = Array.isArray(user.claimedCoupons) ? user.claimedCoupons : []
    return claimed.some((item) => String(item || '').trim().toUpperCase() === normalized)
  }).length
}

// Metode pembayaran (khusus Owner untuk kelola)
const PAYMENT_ICON_OPTIONS = [
  { value: 'cash', label: 'Tunai / COD' },
  { value: 'qris', label: 'QRIS (Scan QR)' },
  { value: 'transfer', label: 'Transfer Bank' },
  { value: 'card', label: 'Kartu Debit / Kredit' },
  { value: 'ewallet', label: 'E-Wallet' },
  { value: 'other', label: 'Lainnya' },
]

const PAYMENT_LABEL_FALLBACK = {
  cash: 'Tunai',
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  card: 'Kartu Debit / Kredit',
  ewallet: 'E-Wallet',
  other: 'Metode Pembayaran',
}

const paymentMethods = computed(() =>
  Array.isArray(state.paymentMethods) ? state.paymentMethods : []
)

const activePaymentCount = computed(() => activePaymentMethods.value.length)
const inactivePaymentCount = computed(
  () => paymentMethods.value.filter((method) => method.active === false).length
)

const paymentForm = ref({
  name: '',
  icon: 'cash',
  description: '',
  qrisImage: '',
  active: true,
})
const editingPaymentId = ref('')
const paymentError = ref('')
const paymentImageBusy = ref(false)
const editingPaymentMethod = computed(
  () => paymentMethods.value.find((method) => method.id === editingPaymentId.value) || null
)

function paymentIconLabel(icon) {
  return PAYMENT_ICON_OPTIONS.find((opt) => opt.value === icon)?.label || 'Lainnya'
}

function resetPaymentForm() {
  editingPaymentId.value = ''
  paymentError.value = ''
  paymentImageBusy.value = false
  paymentForm.value = { name: '', icon: 'cash', description: '', qrisImage: '', active: true }
}

function openEditPayment(method) {
  if (!method) return
  editingPaymentId.value = method.id
  paymentForm.value = {
    name: method.name || '',
    icon: method.icon || 'other',
    description: method.description || '',
    qrisImage: method.qrisImage || '',
    active: method.active !== false,
  }
  paymentError.value = ''
}

async function handlePaymentQrisUpload(event) {
  const input = event?.target
  const file = input?.files?.[0]
  if (!file) return
  paymentError.value = ''
  paymentImageBusy.value = true
  try {
    const dataUrl = await fileToQrisImage(file)
    paymentForm.value.qrisImage = dataUrl
    showToast('Foto QRIS berhasil dimuat. Klik simpan untuk menerapkan.', 'success')
  } catch (err) {
    paymentError.value = err?.message || 'Gagal memproses foto QRIS.'
  } finally {
    paymentImageBusy.value = false
    if (input) input.value = ''
  }
}

function removePaymentQris() {
  paymentForm.value.qrisImage = ''
  paymentError.value = ''
}

function handleSavePayment() {
  paymentError.value = ''
  const payload = { ...paymentForm.value }
  const result = editingPaymentId.value
    ? updatePaymentMethod(editingPaymentId.value, payload)
    : createPaymentMethod(payload)
  if (!result || !result.ok) {
    paymentError.value = result?.message || 'Gagal menyimpan metode pembayaran.'
    return
  }
  resetPaymentForm()
}

function handleTogglePayment(method) {
  paymentError.value = ''
  const result = togglePaymentMethod(method.id)
  if (result && !result.ok) {
    showToast(result.message || 'Tidak dapat mengubah status metode pembayaran.', 'error')
  } else if (editingPaymentId.value === method.id && method.active === false) {
    paymentForm.value.active = false
  }
}

function handleDeletePayment(method) {
  paymentError.value = ''
  if (!window.confirm(`Hapus metode pembayaran "${method.name}"? Tindakan ini tidak bisa dibatalkan.`)) {
    return
  }
  const result = deletePaymentMethod(method.id)
  if (result && !result.ok) {
    showToast(result.message || 'Tidak dapat menghapus metode pembayaran.', 'error')
    return
  }
  if (editingPaymentId.value === method.id) resetPaymentForm()
}

function paymentUsageCount(code) {
  const target = String(code || '').trim().toLowerCase()
  if (!target) return 0
  return state.orders.filter(
    (order) => String(order.paymentMethod || '').trim().toLowerCase() === target
  ).length
}

function paymentLabel(order) {
  if (!order) return ''
  if (order.paymentMethodName) return order.paymentMethodName
  const code = String(order.paymentMethod || '').trim().toLowerCase()
  if (!code) return ''
  const found = paymentMethods.value.find(
    (method) => String(method.code || '').trim().toLowerCase() === code || method.id === order.paymentMethod
  )
  if (found) return found.name
  return PAYMENT_LABEL_FALLBACK[code] || order.paymentMethod
}

const userStats = computed(() => [
  { key: 'total', label: 'Total Akun', value: state.users.length },
  { key: 'active', label: 'Akun Aktif', value: state.users.filter((u) => u.active !== false).length },
  { key: 'admin', label: 'Admin', value: state.users.filter((u) => u.role === 'admin').length },
  { key: 'owner', label: 'Owner', value: state.users.filter((u) => u.role === 'operator').length },
])

function userInitials(value) {
  const source = String(value || '?').trim()
  if (!source) return '?'
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}
</script>

<template>
  <div class="container page-wrap" v-if="currentUser">
    <div class="dash-head card">
      <div class="dash-head-main">
        <div class="dash-avatar" :style="{ background: currentUser.avatarColor || '#BD3F4D' }">
          <img v-if="currentUser.avatarImage" :src="currentUser.avatarImage" :alt="currentUser.name" />
          <span v-else>{{ userInitials(currentUser.name) }}</span>
        </div>
        <div class="dash-head-copy">
          <div class="head-badges">
            <span class="badge" :class="ROLE_META[currentUser.role].badgeClass">
              {{ ROLE_META[currentUser.role].label }}
            </span>
            <span class="badge badge-slate">Dashboard Terpadu</span>
          </div>
          <h1>Halo, {{ currentUser.name }}!</h1>
          <p>{{ ROLE_META[currentUser.role].summary }}</p>
        </div>
      </div>

      <div class="head-actions">
        <button v-if="canManageCatalog" class="btn btn-amber" @click="openCreateProduct">
          + Tambah Mainan
        </button>
        <button v-if="isAdmin" class="btn btn-primary" @click="activeTab = 'kasir'">
          Buka Kasir
        </button>
      </div>
    </div>

    <div class="grid-4 stats-row" v-if="canManageCatalog">
      <div class="card stat-card stat-rose">
        <span class="stat-icon" aria-hidden="true">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" />
          </svg>
        </span>
        <div class="stat-body">
          <small>Total Produk Mainan</small>
          <strong class="tabular-nums">{{ state.products.length }} Item</strong>
        </div>
      </div>
      <div class="card stat-card stat-amber">
        <span class="stat-icon" aria-hidden="true">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
            <path d="M12 9v4" /><path d="M12 17h.01" />
          </svg>
        </span>
        <div class="stat-body">
          <small>Stok Menipis (&le; 5)</small>
          <strong class="warn tabular-nums">{{ lowStockCount }} Produk</strong>
        </div>
      </div>
      <div class="card stat-card stat-blue">
        <span class="stat-icon" aria-hidden="true">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </span>
        <div class="stat-body">
          <small>Total Pesanan Masuk</small>
          <strong class="tabular-nums">{{ state.orders.length }} Order</strong>
        </div>
      </div>
      <div class="card stat-card stat-mint">
        <span class="stat-icon" aria-hidden="true">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
            <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
            <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
          </svg>
        </span>
        <div class="stat-body">
          <small>Estimasi Omzet</small>
          <strong class="ok tabular-nums">{{ formatRupiah(totalRevenue) }}</strong>
        </div>
      </div>
    </div>

    <div class="grid-4 stats-row" v-else>
      <div class="card stat-card stat-blue">
        <span class="stat-icon" aria-hidden="true">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </span>
        <div class="stat-body">
          <small>Pesanan Saya</small>
          <strong class="tabular-nums">{{ visibleOrders.length }} Order</strong>
        </div>
      </div>
      <div class="card stat-card stat-mint">
        <span class="stat-icon" aria-hidden="true">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
            <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
            <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
          </svg>
        </span>
        <div class="stat-body">
          <small>Total Belanja</small>
          <strong class="ok tabular-nums">{{ formatRupiah(userSpentTotal) }}</strong>
        </div>
      </div>
      <div class="card stat-card stat-rose">
        <span class="stat-icon" aria-hidden="true">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
          </svg>
        </span>
        <div class="stat-body">
          <small>Isi Keranjang</small>
          <strong class="tabular-nums">{{ cartCount }} Item</strong>
        </div>
      </div>
      <div class="card stat-card stat-purple">
        <span class="stat-icon" aria-hidden="true">
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
            <path d="M13 5v2" /><path d="M13 17v2" /><path d="M13 11v2" />
          </svg>
        </span>
        <div class="stat-body">
          <small>Kupon Tersedia</small>
          <strong class="warn mono">{{ state.settings.promoCode || '-' }}</strong>
        </div>
      </div>
    </div>

    <div v-if="canManageCatalog" class="dash-tabs-row">
      <div class="tab-bar" :class="{ 'is-owner': isOperator }">
        <button
          v-if="isAdmin"
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'kasir' }"
          @click="activeTab = 'kasir'"
        >
          Kasir / Transaksi
        </button>
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'orders' }"
          @click="activeTab = 'orders'"
        >
          Kelola Pesanan ({{ state.orders.length }})
        </button>
        <button
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'catalog' }"
          @click="activeTab = 'catalog'"
        >
          Kelola Katalog ({{ state.products.length }})
        </button>
        <button
          v-if="isOperator"
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'users' }"
          @click="activeTab = 'users'"
        >
          Pengguna &amp; Role ({{ state.users.length }})
        </button>
        <button
          v-if="isOperator"
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'payments' }"
          @click="activeTab = 'payments'"
        >
          Metode Pembayaran ({{ paymentMethods.length }})
        </button>
        <button
          v-if="isOperator"
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'settings' }"
          @click="activeTab = 'settings'"
        >
          Pengaturan Toko
        </button>
        <button
          v-if="isOperator"
          type="button"
          class="tab-btn"
          :class="{ active: activeTab === 'logs' }"
          @click="activeTab = 'logs'"
        >
          Log Aktivitas
        </button>
      </div>

      <button
        v-if="isOperator"
        type="button"
        class="kasir-quick-btn"
        :class="{ active: activeTab === 'kasir' }"
        aria-label="Buka Kasir / Transaksi"
        :aria-pressed="activeTab === 'kasir'"
        @click="activeTab = 'kasir'"
      >
        <span class="kasir-quick-icon" aria-hidden="true">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <path d="M7 8h10" /><path d="M7 12h10" /><path d="M7 16h4" />
          </svg>
        </span>
        <span class="kasir-quick-tip" aria-hidden="true">
          {{ activeTab === 'kasir' ? 'Kasir sedang dibuka' : 'Buka Kasir' }}
        </span>
      </button>
    </div>

    <section v-if="canManageCatalog && activeTab === 'kasir'" class="panel kasir-panel">
      <div class="panel-head kasir-head">
        <div class="panel-title-wrap">
          <span class="panel-icon is-blue" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <path d="M7 8h10" /><path d="M7 12h10" /><path d="M7 16h4" />
            </svg>
          </span>
          <div>
            <h2>Kasir / Point of Sale</h2>
            <p class="panel-sub">Pilih mainan, masukkan ke keranjang, lalu proses transaksi langsung dari dashboard.</p>
          </div>
        </div>
        <span class="orders-count-pill tabular-nums">{{ cartCount }} item di keranjang</span>
      </div>

      <div class="kasir-layout">
        <div class="card kasir-products">
          <div class="kasir-products-head">
            <div class="kasir-search-box">
              <svg class="kasir-search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                v-model="kasirSearch"
                class="input kasir-search-input"
                type="text"
                placeholder="Cari nama atau kategori mainan..."
                aria-label="Cari mainan"
              />
              <button
                v-if="kasirSearch"
                type="button"
                class="kasir-search-clear"
                aria-label="Hapus pencarian"
                @click="kasirSearch = ''"
              >
                &times;
              </button>
            </div>
            <div class="kasir-cat-box">
              <svg class="kasir-cat-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 6h18" /><path d="M7 12h10" /><path d="M10 18h4" />
              </svg>
              <select v-model="kasirCategory" class="select kasir-cat-select" aria-label="Kategori mainan">
                <option v-for="c in kasirCategories" :key="c" :value="c">{{ c }}</option>
              </select>
              <svg class="kasir-cat-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </div>
          <div class="kasir-products-meta">
            <span>
              Menampilkan <strong class="tabular-nums">{{ kasirProducts.length }}</strong> mainan
            </span>
            <button
              v-if="kasirSearch || kasirCategory !== 'Semua'"
              type="button"
              class="kasir-filter-reset"
              @click="resetKasirFilters"
            >
              Reset filter
            </button>
          </div>

          <div class="kasir-product-list">
            <button
              v-for="prod in kasirProducts"
              :key="prod.id"
              type="button"
              class="kasir-product-row"
              :class="{ 'is-out': prod.stock <= 0 }"
              :disabled="prod.stock <= 0"
              @click="handleKasirAdd(prod)"
            >
              <div class="prod-thumb kasir-thumb">
                <img v-if="prod.image" :src="prod.image" :alt="prod.name" />
                <ToyArt v-else :type="prod.svgKey" :size="34" />
              </div>
              <div class="kasir-prod-main">
                <strong>{{ prod.name }}</strong>
                <small>{{ prod.category }} &bull; Stok {{ prod.stock }}</small>
              </div>
              <div class="kasir-prod-price tabular-nums">
                <strong>{{ formatRupiah(getEffectivePrice(prod)) }}</strong>
                <span v-if="getEffectivePrice(prod) < prod.originalPrice" class="kasir-disc">Diskon</span>
              </div>
              <span class="kasir-add">+ Tambah</span>
            </button>
            <div v-if="kasirProducts.length === 0" class="kasir-empty">
              Tidak ada produk yang cocok.
            </div>
          </div>
        </div>

        <div class="card kasir-cart">
          <div class="kasir-cart-head">
            <h3>Keranjang Kasir</h3>
            <button v-if="cartDetailed.length" type="button" class="btn btn-outline btn-sm" @click="clearKasirCart">Kosongkan</button>
          </div>

          <div v-if="cartDetailed.length === 0" class="kasir-cart-empty">
            <p>Belum ada item. Klik produk untuk menambah ke keranjang.</p>
          </div>

          <div v-else class="kasir-cart-list">
            <div v-for="item in cartDetailed" :key="item.productId" class="kasir-cart-item">
              <div class="kasir-cart-item-main">
                <strong>{{ item.product.name }}</strong>
                <small class="tabular-nums">{{ formatRupiah(item.unitPrice) }} / pcs</small>
              </div>
              <div class="kasir-qty">
                <button type="button" class="qty-btn" @click="updateCartQty(item.productId, -1)">-</button>
                <span class="tabular-nums">{{ item.qty }}</span>
                <button type="button" class="qty-btn" @click="updateCartQty(item.productId, 1)">+</button>
              </div>
              <div class="kasir-line-total tabular-nums">
                <strong>{{ formatRupiah(item.subtotal) }}</strong>
                <button type="button" class="kasir-remove" @click="removeFromCart(item.productId)">Hapus</button>
              </div>
            </div>
          </div>

          <div class="kasir-checkout">
            <div class="field">
              <label>Nama pelanggan (opsional)</label>
              <input v-model="kasirCustomerName" class="input" type="text" placeholder="Contoh: Budi" />
            </div>
            <div class="field">
              <label>Alamat / Catatan</label>
              <input v-model="kasirAddress" class="input" type="text" placeholder="Alamat pengiriman atau catatan" />
            </div>
            <div class="field kasir-shipping-field">
              <label>Pengiriman</label>
              <div class="kasir-shipping-options" role="group" aria-label="Pilih metode pengiriman">
                <button
                  v-for="opt in kasirShippingOptions"
                  :key="opt.id"
                  type="button"
                  class="kasir-shipping-option"
                  :class="{ 'is-active': kasirShipping === opt.id }"
                  :aria-pressed="kasirShipping === opt.id"
                  @click="kasirShipping = opt.id"
                >
                  <span class="kasir-shipping-name">{{ opt.label }}</span>
                  <span class="kasir-shipping-price tabular-nums">{{ opt.priceLabel }}</span>
                </button>
              </div>
            </div>

            <div class="kasir-payment-field">
              <span class="kasir-field-label">Metode Pembayaran</span>
              <div
                v-if="activePaymentMethods.length"
                class="kasir-payment-options"
                role="radiogroup"
                aria-label="Pilih metode pembayaran kasir"
              >
                <button
                  v-for="method in activePaymentMethods"
                  :key="method.id"
                  type="button"
                  role="radio"
                  class="kasir-payment-option"
                  :class="['pay-' + method.icon, { 'is-active': kasirPaymentMethod === method.code }]"
                  :aria-checked="kasirPaymentMethod === method.code"
                  :aria-label="'Pilih pembayaran ' + method.name"
                  @click="kasirPaymentMethod = method.code"
                >
                  <span class="kasir-payment-icon" aria-hidden="true">
                    <PaymentIcon :type="method.icon" :size="16" />
                  </span>
                  <span class="kasir-payment-name">{{ method.name }}</span>
                  <span class="kasir-payment-check" aria-hidden="true">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                </button>
              </div>
              <small v-else class="kasir-payment-empty">
                Belum ada metode pembayaran aktif. Owner dapat menambahkannya di tab Metode Pembayaran.
              </small>
              <small v-if="kasirSelectedPayment?.description" class="kasir-payment-hint">
                <PaymentIcon :type="kasirSelectedPayment.icon" :size="13" />
                <span>{{ kasirSelectedPayment.description }}</span>
              </small>
              <div
                v-if="kasirSelectedPayment?.icon === 'qris' && kasirSelectedPayment.qrisImage"
                class="kasir-qris-panel"
              >
                <div class="kasir-qris-image">
                  <img :src="kasirSelectedPayment.qrisImage" alt="Kode QRIS toko" />
                </div>
                <div class="kasir-qris-copy">
                  <strong>Scan QRIS untuk membayar</strong>
                  <span class="kasir-qris-amount tabular-nums">{{ formatRupiah(kasirTotal) }}</span>
                  <small>
                    Minta pelanggan memindai kode QRIS di samping dengan aplikasi bank atau
                    e-wallet, lalu tekan Proses Transaksi setelah pembayaran berhasil.
                  </small>
                </div>
              </div>
              <p
                v-else-if="kasirSelectedPayment?.icon === 'qris'"
                class="kasir-qris-missing"
              >
                Foto QRIS belum diatur Owner. Minta pelanggan membayar sesuai instruksi di atas.
              </p>
            </div>

            <div class="kasir-promo-picker">
              <div class="kasir-promo-picker-head">
                <span class="kasir-promo-picker-title">
                  <span class="kasir-promo-picker-icon" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z" />
                      <path d="M13 5v14" />
                    </svg>
                  </span>
                  Voucher promo tersedia
                  <em v-if="kasirAvailableVouchers.length" class="kasir-promo-count tabular-nums">{{ kasirAvailableVouchers.length }}</em>
                </span>
                <small class="kasir-promo-hint">Klik untuk memakai &bull; klik lagi untuk membatalkan</small>
              </div>
              <div v-if="kasirAvailableVouchers.length" class="kasir-promo-options">
                <button
                  v-for="voucher in kasirAvailableVouchers"
                  :key="voucher.id || voucher.code"
                  type="button"
                  class="kasir-promo-chip"
                  :class="{ 'is-active': isKasirPromoSelected(voucher.code) }"
                  :title="
                    isKasirPromoSelected(voucher.code)
                      ? 'Klik lagi untuk membatalkan promo'
                      : 'Klik untuk memakai promo'
                  "
                  :aria-pressed="isKasirPromoSelected(voucher.code)"
                  @click="toggleKasirPromo(voucher.code)"
                >
                  <span class="kasir-promo-chip-code">{{ voucher.code }}</span>
                  <span class="kasir-promo-chip-percent">{{ voucherPercent(voucher) }}%</span>
                </button>
              </div>
              <small v-else class="kasir-promo-empty">
                Belum ada voucher promo yang bisa digunakan (semua sudah terpakai atau nonaktif).
              </small>
            </div>

            <div class="kasir-summary">
              <div class="sum-row"><span>Subtotal</span><strong class="tabular-nums">{{ formatRupiah(kasirSubtotal) }}</strong></div>
              <div class="sum-row"><span>Ongkir</span><strong class="tabular-nums">{{ formatRupiah(kasirShippingCost) }}</strong></div>
              <div class="sum-row discount" v-if="kasirDiscount > 0"><span>Diskon promo</span><strong class="tabular-nums">-{{ formatRupiah(kasirDiscount) }}</strong></div>
              <div class="sum-row total"><span>Total</span><strong class="tabular-nums">{{ formatRupiah(kasirTotal) }}</strong></div>
            </div>

            <div v-if="kasirIsCash" class="grid-2 kasir-grid">
              <div class="field">
                <label>Uang diterima (opsional)</label>
                <input v-model.number="kasirPayAmount" class="input" type="number" min="0" placeholder="0" />
              </div>
              <div class="field">
                <label>Kembalian</label>
                <div class="kasir-change tabular-nums">{{ formatRupiah(kasirChange) }}</div>
              </div>
            </div>
            <div v-else-if="kasirSelectedPayment" class="kasir-noncash-note" :class="'pay-' + kasirSelectedPayment.icon">
              <span class="kasir-noncash-icon" aria-hidden="true">
                <PaymentIcon :type="kasirSelectedPayment.icon" :size="17" />
              </span>
              <span>
                <strong>Pembayaran {{ kasirSelectedPayment.name }}</strong>
                Transaksi non-tunai — tidak perlu menghitung uang kembalian.
              </span>
            </div>

            <button
              type="button"
              class="btn btn-primary kasir-pay-btn"
              :disabled="cartDetailed.length === 0 || !kasirSelectedPayment"
              @click="handleKasirCheckout"
            >
              Proses Transaksi
            </button>
          </div>
        </div>
      </div>
    </section>

    <section v-if="!canManageCatalog || activeTab === 'orders'" class="panel orders-panel">
      <div class="panel-head orders-panel-head">
        <div class="orders-title-wrap">
          <div class="orders-title-row">
            <span class="orders-title-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 0 1-8 0"/>
              </svg>
            </span>
            <div>
              <h2>{{ canManageCatalog ? 'Kelola Pesanan' : 'Riwayat Pesanan Saya' }}</h2>
              <p class="panel-sub">{{ canManageCatalog ? 'Pantau dan proses pesanan pelanggan sampai tahap pengiriman.' : 'Lihat status pesananmu secara real-time.' }}</p>
            </div>
          </div>
        </div>
        <div class="orders-head-meta">
          <span class="orders-count-pill tabular-nums">{{ visibleOrders.length }} pesanan</span>
        </div>
      </div>

      <GlassLensTabs
        class="order-filter-lens"
        :items="orderFilterItems"
        v-model="orderFilter"
        aria-label="Filter status pesanan"
        variant="compact"
        lens="frosted"
        scrollable
      />

      <div v-if="visibleOrders.length === 0" class="card empty-panel">
        <p>Belum ada pesanan. Yuk mulai pilih mainan favorit Anda!</p>
        <button class="btn btn-primary btn-sm" @click="activeTab = 'kasir'">
          Buka Kasir
        </button>
      </div>

      <div v-else-if="filteredOrders.length === 0" class="card empty-panel empty-panel-sm">
        <p>Tidak ada pesanan dengan status <strong>{{ orderFilter }}</strong>.</p>
        <button class="btn btn-outline btn-sm" @click="orderFilter = 'Semua'">Lihat Semua</button>
      </div>

      <div v-else class="orders-list">
        <article v-for="order in filteredOrders" :key="order.id" class="card order-card" :class="orderStatusClass(order.status)">
          <div class="order-top">
            <div class="order-top-left">
              <div class="order-id-row">
                <span class="order-icon" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                </span>
                <strong class="order-id">{{ order.id }}</strong>
                <span class="order-date">{{ order.createdAt }}</span>
              </div>
              <div class="order-customer">
                <span class="customer-name">{{ order.customerName }}</span>
                <span class="customer-sep">&bull;</span>
                <span class="customer-address">{{ order.address }}</span>
              </div>
              <div class="order-meta-chips">
                <span class="meta-chip">{{ order.items.length }} item</span>
                <span class="meta-chip meta-chip-ship">{{ order.shippingMethod }}</span>
                <span v-if="paymentLabel(order)" class="meta-chip meta-chip-pay">
                  <PaymentIcon :type="order.paymentMethodIcon || 'other'" :size="12" />
                  {{ paymentLabel(order) }}
                </span>
                <span
                  v-if="order.paymentMethod || isOrderPaid(order)"
                  class="meta-chip"
                  :class="isOrderPaid(order) ? 'meta-chip-paid' : 'meta-chip-unpaid'"
                >
                  {{ orderPaymentStateLabel(order) }}
                </span>
              </div>
            </div>

            <div class="order-status-area">
              <span
                class="badge order-status-badge"
                :class="statusBadgeMap[order.status] || 'badge-slate'"
              >
                <span class="status-badge-dot"></span>
                {{ order.status }}
              </span>
            </div>
          </div>

          <div class="order-progress" :class="{ 'is-cancelled': order.status === 'Dibatalkan' }">
            <div
              v-for="(step, idx) in orderFlow"
              :key="step"
              class="progress-step"
              :class="{
                done: statusStepIndex(order.status) > idx,
                current: statusStepIndex(order.status) === idx,
              }"
            >
              <span class="step-dot">
                <span v-if="statusStepIndex(order.status) > idx">&#10003;</span>
                <span v-else>{{ idx + 1 }}</span>
              </span>
              <span class="step-label">{{ step }}</span>
            </div>
          </div>

          <div class="order-items tabular-nums">
            <div v-for="item in order.items" :key="item.productId" class="order-item-row">
              <span>{{ item.name }} &times; {{ item.qty }}</span>
              <span>{{ formatRupiah(item.price * item.qty) }}</span>
            </div>
          </div>

          <div class="order-foot">
            <small>
              Pengiriman: {{ order.shippingMethod }}
              <template v-if="paymentLabel(order)">
                &bull; Pembayaran: {{ paymentLabel(order) }}
              </template>
              <template v-if="order.promoCode">
                &bull; Kupon {{ order.promoCode }} (-{{ formatRupiah(order.discountAmount ?? order.discount ?? 0) }})
              </template>
              <template v-if="isOrderPaid(order) && order.paidAt">
                &bull; Dibayar: {{ order.paidAt }}
              </template>
            </small>
            <strong class="tabular-nums">Total: {{ formatRupiah(order.total) }}</strong>
          </div>

          <div v-if="canManageCatalog && getNextAction(order.status)" class="order-process-row">
            <p class="process-hint">
              <span>{{ orderProcessHint(order) }}</span>
            </p>
            <button
              type="button"
              class="btn btn-primary process-btn"
              :class="{
                'btn-ship': order.status === 'Diproses',
                'btn-confirm-pay': order.status === PENDING_PAYMENT_STATUS,
              }"
              @click="advanceOrder(order)"
            >
              <span class="process-btn-icon">{{ getNextAction(order.status).icon }}</span>
              {{ getNextAction(order.status).label }}
            </button>
          </div>
          <div v-else-if="canManageCatalog && order.status === 'Selesai'" class="order-process-row is-done">
            <p class="process-hint done-hint">&#10003; Pesanan telah selesai dan diterima pelanggan.</p>
          </div>
          <div v-else-if="canManageCatalog && order.status === 'Dibatalkan'" class="order-process-row is-cancelled">
            <p class="process-hint cancel-hint">Pesanan ini dibatalkan.</p>
          </div>

          <div class="order-actions">
            <button
              v-if="order.paymentProof"
              type="button"
              class="btn btn-outline btn-sm"
              @click="openProofPreview(order)"
            >
              Lihat Bukti Bayar
            </button>
            <button type="button" class="btn btn-outline btn-sm" @click="openReceipt(order)">
              Cetak Struk
            </button>
            <button v-if="isOperator" type="button" class="btn btn-danger btn-sm" @click="handleDeleteOrder(order)">
              Hapus Pesanan
            </button>
          </div>
        </article>
      </div>
    </section>

    <section v-if="canManageCatalog && activeTab === 'catalog'" class="panel">
      <div class="panel-head">
        <div class="panel-title-wrap">
          <span class="panel-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" />
            </svg>
          </span>
          <div>
            <h2>Manajemen Produk Mainan</h2>
            <p class="panel-sub">Atur katalog, harga aktif, dan ketersediaan stok mainan.</p>
          </div>
        </div>
        <div class="panel-head-actions">
          <span class="orders-count-pill tabular-nums">{{ state.products.length }} produk</span>
          <button class="btn btn-primary btn-sm" @click="openCreateProduct">
            + Produk Baru
          </button>
        </div>
      </div>

      <div class="card table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Mainan</th>
              <th>Kategori &amp; Usia</th>
              <th>Harga Aktif</th>
              <th>Stok</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="prod in state.products" :key="prod.id">
              <td>
                <div class="prod-cell">
                  <div class="prod-thumb">
                    <img v-if="prod.image" :src="prod.image" :alt="prod.name" />
                    <ToyArt v-else :type="prod.svgKey" :size="32" />
                  </div>
                  <div>
                    <strong>{{ prod.name }}</strong>
                    <small>{{ prod.badge }}</small>
                  </div>
                </div>
              </td>
              <td>
                {{ prod.category }}<br />
                <small>{{ prod.ageRange }}</small>
              </td>
              <td class="tabular-nums">
                <strong>{{ formatRupiah(getEffectivePrice(prod)) }}</strong>
              </td>
              <td>
                <span
                  class="badge tabular-nums"
                  :class="prod.stock > 5 ? 'badge-mint' : 'badge-coral'"
                >
                  {{ prod.stock }} pcs
                </span>
              </td>
              <td>
                <div class="row-actions">
                  <button class="btn btn-outline btn-sm" @click="openEditProduct(prod)">
                    Edit
                  </button>
                  <button class="btn btn-danger btn-sm" @click="deleteProduct(prod.id)">
                    Hapus
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section v-if="isOperator && activeTab === 'users'" class="panel">
      <div class="card users-panel">
        <div class="users-header">
          <div class="users-title">
            <span class="badge badge-purple">Manajemen Akun</span>
            <h3>Daftar Pengguna Sistem</h3>
            <p>Kelola hak akses dan status pengguna, admin, serta owner.</p>
          </div>
          <div class="user-stats">
            <div v-for="stat in userStats" :key="stat.key" class="user-stat" :class="'user-stat-' + stat.key">
              <strong>{{ stat.value }}</strong>
              <small>{{ stat.label }}</small>
            </div>
          </div>
        </div>

        <div class="table-wrap users-table-wrap">
          <table class="data-table users-table">
            <thead>
              <tr>
                <th>Pengguna</th>
                <th>Role</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in state.users" :key="u.id" :class="{ 'is-inactive': u.active === false }">
                <td>
                  <div class="user-cell">
                    <span class="user-avatar" :style="{ background: u.avatarColor || '#5E5075' }">
                      {{ userInitials(u.name || u.username) }}
                    </span>
                    <span class="user-identity">
                      <strong>{{ u.name }}</strong>
                      <small>@{{ u.username }} &bull; {{ u.email }}</small>
                    </span>
                  </div>
                </td>
                <td>
                  <select
                    class="select compact-select role-select"
                    :value="u.role"
                    :aria-label="'Role ' + u.name"
                    @change="changeUserRole(u.id, $event.target.value)"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                    <option value="operator">Owner</option>
                  </select>
                </td>
                <td>
                  <button
                    type="button"
                    class="status-toggle"
                    :class="u.active !== false ? 'is-active' : 'is-inactive'"
                    :aria-label="(u.active !== false ? 'Nonaktifkan ' : 'Aktifkan ') + u.name"
                    @click="toggleUserActive(u.id)"
                  >
                    <span class="status-dot" />
                    {{ u.active !== false ? 'Aktif' : 'Nonaktif' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section v-if="isOperator && activeTab === 'payments'" class="panel payments-panel">
      <div class="card voucher-create-card payment-studio">
        <div class="voucher-create-head">
          <div class="voucher-create-copy">
            <span class="badge badge-operator">Owner Payment Studio</span>
            <h3>Kelola Metode Pembayaran</h3>
            <p>
              Tambah, edit, atau nonaktifkan metode pembayaran toko seperti Tunai, QRIS, Transfer Bank,
              Kartu, dan E-Wallet. Hanya <strong>Owner</strong> yang dapat mengubah daftar ini — Admin
              hanya dapat memakainya di kasir.
            </p>
          </div>
          <div class="voucher-stats payment-stats">
            <div class="voucher-stat">
              <strong>{{ paymentMethods.length }}</strong>
              <small>Total Metode</small>
            </div>
            <div class="voucher-stat payment-stat-active">
              <strong>{{ activePaymentCount }}</strong>
              <small>Aktif Dipakai</small>
            </div>
            <div class="voucher-stat">
              <strong>{{ inactivePaymentCount }}</strong>
              <small>Nonaktif</small>
            </div>
          </div>
        </div>

        <div class="payment-create-grid">
          <div class="payment-preview" :class="'pay-' + (paymentForm.icon || 'other')">
            <span class="payment-preview-label">
              {{ editingPaymentId ? 'Mode Edit Metode' : 'Pratinjau di Checkout' }}
            </span>
            <div class="payment-preview-card">
              <span class="payment-preview-icon" aria-hidden="true">
                <PaymentIcon :type="paymentForm.icon || 'other'" :size="24" />
              </span>
              <span class="payment-preview-copy">
                <strong>{{ paymentForm.name || 'Nama Metode' }}</strong>
                <small>{{ paymentForm.description || 'Deskripsi singkat cara pembayaran' }}</small>
              </span>
              <span v-if="paymentForm.icon === 'qris' && paymentForm.qrisImage" class="payment-preview-qr">
                <img :src="paymentForm.qrisImage" alt="Pratinjau QRIS toko" />
              </span>
              <span v-else class="payment-preview-check" aria-hidden="true">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
            </div>
            <div class="payment-preview-chips">
              <span class="payment-preview-chip" :class="{ 'is-off': !paymentForm.active }">
                <span class="status-dot" />
                {{ paymentForm.active ? 'Aktif' : 'Nonaktif' }}
              </span>
              <span class="payment-preview-chip">
                <PaymentIcon :type="paymentForm.icon || 'other'" :size="12" />
                {{ paymentIconLabel(paymentForm.icon) }}
              </span>
              <span
                v-if="paymentForm.icon === 'qris' && paymentForm.qrisImage"
                class="payment-preview-chip"
              >
                QR siap dipindai
              </span>
            </div>
          </div>

          <form class="voucher-form payment-form" @submit.prevent="handleSavePayment">
            <div class="payment-form-head">
              <h4>{{ editingPaymentId ? 'Edit Metode Pembayaran' : 'Tambah Metode Pembayaran Baru' }}</h4>
              <small v-if="editingPaymentId">
                Mengubah: <strong>{{ editingPaymentMethod?.name || paymentForm.name }}</strong>
              </small>
            </div>
            <div class="grid-2">
              <div class="field">
                <label>Nama Metode</label>
                <input
                  v-model="paymentForm.name"
                  class="input"
                  type="text"
                  maxlength="40"
                  placeholder="Contoh: QRIS"
                  required
                />
                <small class="field-hint">Maksimal 40 karakter dan tidak boleh sama.</small>
              </div>
              <div class="field">
                <label>Jenis / Ikon</label>
                <select v-model="paymentForm.icon" class="select">
                  <option
                    v-for="opt in PAYMENT_ICON_OPTIONS"
                    :key="opt.value"
                    :value="opt.value"
                  >
                    {{ opt.label }}
                  </option>
                </select>
              </div>
            </div>
            <div class="field">
              <label>Deskripsi / Instruksi Pembayaran (Opsional)</label>
              <textarea
                v-model="paymentForm.description"
                class="textarea"
                rows="2"
                maxlength="160"
                placeholder="Contoh: Pindai kode QRIS toko di kasir menggunakan aplikasi bank atau e-wallet."
              />
              <small class="field-hint">Tampil di keranjang, kasir, dan daftar metode.</small>
            </div>
            <div v-if="paymentForm.icon === 'qris'" class="qris-upload-field">
              <div class="qris-upload-copy">
                <label>Foto / Kode QRIS Toko</label>
                <small>
                  Unggah gambar QRIS milik toko (JPG, PNG, atau WebP, maks 5 MB). Gambar ini
                  otomatis muncul saat pelanggan checkout atau kasir memilih QRIS.
                </small>
              </div>
              <div class="qris-upload-body">
                <div class="qris-upload-preview" :class="{ 'has-image': !!paymentForm.qrisImage }">
                  <img
                    v-if="paymentForm.qrisImage"
                    :src="paymentForm.qrisImage"
                    alt="Pratinjau QRIS toko"
                  />
                  <span v-else class="qris-upload-placeholder">
                    <PaymentIcon type="qris" :size="26" />
                    Belum ada gambar QRIS
                  </span>
                </div>
                <div class="qris-upload-actions">
                  <label
                    class="btn btn-outline btn-sm qris-upload-btn"
                    :class="{ 'is-busy': paymentImageBusy }"
                  >
                    <input
                      type="file"
                      class="qris-upload-input"
                      accept="image/jpeg,image/png,image/webp"
                      :disabled="paymentImageBusy"
                      aria-label="Upload foto QRIS"
                      @change="handlePaymentQrisUpload"
                    />
                    {{
                      paymentImageBusy
                        ? 'Memproses...'
                        : paymentForm.qrisImage
                          ? 'Ganti Foto QRIS'
                          : 'Upload Foto QRIS'
                    }}
                  </label>
                  <button
                    v-if="paymentForm.qrisImage"
                    type="button"
                    class="btn btn-danger btn-sm"
                    @click="removePaymentQris"
                  >
                    Hapus Foto
                  </button>
                  <small class="field-hint">
                    Gunakan gambar QRIS asli dari bank/e-wallet agar mudah dipindai pelanggan.
                  </small>
                </div>
              </div>
            </div>
            <label class="payment-active-toggle">
              <input v-model="paymentForm.active" type="checkbox" />
              <span>
                <strong>Metode aktif</strong>
                <small>Jika nonaktif, metode tidak muncul di pilihan pembayaran keranjang dan kasir.</small>
              </span>
            </label>
            <div v-if="paymentError" class="voucher-error" role="alert">
              {{ paymentError }}
            </div>
            <div class="payment-form-actions">
              <button type="submit" class="btn btn-primary">
                {{ editingPaymentId ? 'Simpan Perubahan' : '+ Tambah Metode' }}
              </button>
              <button
                v-if="editingPaymentId"
                type="button"
                class="btn btn-outline"
                @click="resetPaymentForm"
              >
                Batal Edit
              </button>
            </div>
          </form>
        </div>
      </div>

      <div class="card voucher-list-card payment-list-card">
        <div class="voucher-list-head">
          <div>
            <span class="badge badge-mint">Daftar Pembayaran</span>
            <h3>Metode Pembayaran Toko</h3>
          </div>
          <small>
            {{ activePaymentCount }} aktif dari {{ paymentMethods.length }} metode &bull; khusus Owner
          </small>
        </div>

        <div v-if="paymentMethods.length" class="payment-grid">
          <article
            v-for="method in paymentMethods"
            :key="method.id"
            class="payment-method-card"
            :class="[
              'pay-' + method.icon,
              { 'is-inactive': method.active === false, 'is-editing': editingPaymentId === method.id },
            ]"
          >
            <div class="payment-card-top">
              <span
                class="payment-card-icon"
                :class="{ 'has-qr': method.icon === 'qris' && method.qrisImage }"
                aria-hidden="true"
              >
                <img
                  v-if="method.icon === 'qris' && method.qrisImage"
                  :src="method.qrisImage"
                  alt=""
                />
                <PaymentIcon v-else :type="method.icon" :size="22" />
              </span>
              <div class="payment-card-title">
                <strong>{{ method.name }}</strong>
                <small class="payment-card-code">{{ method.code }}</small>
              </div>
              <button
                type="button"
                class="status-toggle payment-status-toggle"
                :class="method.active !== false ? 'is-active' : 'is-inactive'"
                :aria-label="(method.active !== false ? 'Nonaktifkan ' : 'Aktifkan ') + method.name"
                @click="handleTogglePayment(method)"
              >
                <span class="status-dot" />
                {{ method.active !== false ? 'Aktif' : 'Nonaktif' }}
              </button>
            </div>
            <p class="payment-card-desc">
              {{ method.description || 'Belum ada deskripsi untuk metode ini.' }}
            </p>
            <div class="payment-card-meta">
              <span class="payment-usage-pill tabular-nums">
                {{ paymentUsageCount(method.code) }} transaksi
              </span>
              <span class="payment-type-pill">{{ paymentIconLabel(method.icon) }}</span>
              <span
                v-if="method.icon === 'qris'"
                class="payment-type-pill"
                :class="method.qrisImage ? 'is-ready' : 'is-warning'"
              >
                {{ method.qrisImage ? 'QRIS siap dipindai' : 'QRIS belum ada foto' }}
              </span>
            </div>
            <div class="voucher-actions payment-card-actions">
              <button
                type="button"
                class="btn btn-outline btn-sm"
                @click="openEditPayment(method)"
              >
                Edit
              </button>
              <button
                type="button"
                class="btn btn-danger btn-sm"
                @click="handleDeletePayment(method)"
              >
                Hapus
              </button>
            </div>
          </article>
        </div>

        <div v-else class="voucher-empty">
          <PaymentIcon type="other" :size="56" />
          <strong>Belum ada metode pembayaran</strong>
          <p>Tambahkan metode pertama melalui formulir di atas.</p>
        </div>
      </div>
    </section>

    <section v-if="isOperator && activeTab === 'settings'" class="panel">
      <div class="card voucher-create-card">
        <div class="voucher-create-head">
          <div class="voucher-create-copy">
            <span class="badge badge-purple">Owner Voucher Studio</span>
            <h3>Buat Voucher Diskon</h3>
            <p>Buat kode promo khusus untuk akun pelanggan dengan persentase diskon fleksibel. Setiap voucher hanya bisa digunakan <strong>1x</strong> untuk satu transaksi.</p>
          </div>
          <div class="voucher-stats">
            <div class="voucher-stat">
              <strong>{{ vouchers.length }}</strong>
              <small>Total Voucher</small>
            </div>
            <div class="voucher-stat">
              <strong>{{ activeVoucherCount }}</strong>
              <small>Voucher Tersedia</small>
            </div>
            <div class="voucher-stat">
              <strong>{{ totalUsedVouchers }}</strong>
              <small>Sudah Dipakai</small>
            </div>
          </div>
        </div>

        <div class="voucher-create-grid">
          <div class="voucher-preview">
            <div class="voucher-preview-percent">
              {{ Number(voucherForm.percent) || 0 }}<span>%</span>
            </div>
            <div class="voucher-preview-copy">
              <small>KODE VOUCHER</small>
              <strong>{{ (voucherForm.code || 'KODEKAMU').toUpperCase() }}</strong>
              <p>{{ voucherForm.description || 'Diskon spesial untuk pelanggan CeriaToys' }}</p>
            </div>
            <div class="voucher-preview-art">
              <ToyArt type="boardgame" :size="78" />
            </div>
          </div>

          <form class="voucher-form" @submit.prevent="handleCreateVoucher">
            <div class="grid-2">
              <div class="field">
                <label>Kode Voucher</label>
                <input
                  v-model="voucherForm.code"
                  class="input"
                  placeholder="CERIA10"
                  required
                />
                <small class="field-hint">Huruf besar otomatis, tanpa spasi.</small>
              </div>
              <div class="field">
                <label>Diskon (%)</label>
                <input
                  v-model.number="voucherForm.percent"
                  type="number"
                  min="1"
                  max="80"
                  class="input"
                  required
                />
                <small class="field-hint">Maksimal diskon 80%.</small>
              </div>
            </div>
            <div class="field">
              <label>Deskripsi (Opsional)</label>
              <input
                v-model="voucherForm.description"
                class="input"
                placeholder="Contoh: Diskon spesial akhir tahun"
              />
            </div>
            <div v-if="voucherError" class="voucher-error" role="alert">
              {{ voucherError }}
            </div>
            <button type="submit" class="btn btn-primary voucher-submit">
              + Buat Voucher
            </button>
          </form>
        </div>
      </div>

      <div class="card voucher-list-card">
        <div class="voucher-list-head">
          <div>
            <span class="badge badge-mint">Kupon Saya</span>
            <h3>Daftar Voucher Diskon</h3>
          </div>
          <small>{{ activeVoucherCount }} tersedia dari {{ vouchers.length }} voucher &bull; 1x pakai</small>
        </div>

        <div v-if="vouchers.length" class="voucher-list">
          <article
            v-for="voucher in vouchers"
            :key="voucher.id"
            class="voucher-card"
            :class="{ 'is-inactive': voucher.active === false, 'is-used': isVoucherUsed(voucher.code) }"
          >
            <div class="voucher-card-top">
              <span class="voucher-percent-badge">{{ voucher.percent }}%</span>
              <span
                v-if="isVoucherUsed(voucher.code)"
                class="voucher-status is-used"
              >
                <span class="status-dot" />
                Sudah Dipakai
              </span>
              <button
                v-else
                type="button"
                class="voucher-status"
                :class="voucher.active !== false ? 'is-active' : 'is-off'"
                @click="toggleVoucher(voucher.id)"
              >
                <span class="status-dot" />
                {{ voucher.active !== false ? 'Aktif' : 'Nonaktif' }}
              </button>
            </div>
            <strong class="voucher-code">{{ voucher.code }}</strong>
            <p class="voucher-description">{{ voucher.description || 'Voucher diskon CeriaToys' }}</p>
            <div class="voucher-meta">
              <span>
                {{
                  voucherUsedOrder(voucher.code)
                    ? 'Dipakai di ' + voucherUsedOrder(voucher.code).id
                    : voucherClaimedCount(voucher.code) + ' akun claim'
                }}
              </span>
              <span>{{ voucher.createdAt || 'Baru' }}</span>
            </div>
            <div class="voucher-actions">
              <button
                v-if="!isVoucherUsed(voucher.code)"
                type="button"
                class="btn btn-outline btn-sm"
                @click="toggleVoucher(voucher.id)"
              >
                {{ voucher.active !== false ? 'Nonaktifkan' : 'Aktifkan' }}
              </button>
              <button type="button" class="btn btn-danger btn-sm" @click="deleteVoucher(voucher.id)">
                Hapus
              </button>
            </div>
          </article>
        </div>

        <div v-else class="voucher-empty">
          <ToyArt type="boardgame" :size="72" />
          <strong>Belum ada voucher</strong>
          <p>Buat voucher pertama untuk mulai memberi diskon pelanggan.</p>
        </div>
      </div>

      <form class="card settings-card" @submit.prevent="handleSaveSettings">
        <div class="panel-head">
          <h2>Konfigurasi Toko &amp; Promo Global</h2>
          <button type="button" class="btn btn-danger btn-sm" @click="resetDemoData">
            Reset Data Demo
          </button>
        </div>

        <div class="grid-2">
          <div class="field">
            <label>Nama Toko</label>
            <input v-model="settingsForm.storeName" class="input" required />
          </div>
          <div class="field">
            <label>Diskon Global Toko (%)</label>
            <input
              v-model.number="settingsForm.globalDiscountPercent"
              type="number"
              min="0"
              max="80"
              class="input"
            />
          </div>
        </div>

        <div class="field">
          <label>Teks Banner Promosi</label>
          <input v-model="settingsForm.bannerText" class="input" />
        </div>

        <div class="grid-3">
          <div class="field">
            <label>Kode Kupon Promo</label>
            <input v-model="settingsForm.promoCode" class="input" />
          </div>
          <div class="field">
            <label>Persentase Diskon Kupon (%)</label>
            <input
              v-model.number="settingsForm.promoCodePercent"
              type="number"
              min="0"
              max="80"
              class="input"
            />
          </div>
          <div class="field">
            <label>Minimum Gratis Ongkir (Rp)</label>
            <input
              v-model.number="settingsForm.freeShippingMin"
              type="number"
              min="0"
              class="input"
            />
          </div>
        </div>

        <div class="settings-actions">
          <button type="submit" class="btn btn-primary">
            Simpan Pengaturan Toko
          </button>
        </div>
      </form>
    </section>

    <section v-if="isOperator && activeTab === 'logs'" class="panel">
      <div class="card logs-card">
        <div class="panel-head logs-head">
          <div class="panel-title-wrap">
            <span class="panel-icon is-blue" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 8v4l3 3" /><circle cx="12" cy="12" r="9" />
              </svg>
            </span>
            <div>
              <h2>Log Aktivitas Sistem</h2>
              <p class="panel-sub">Catatan aktivitas terbaru di toko, maksimal 40 entri.</p>
            </div>
          </div>
          <span class="orders-count-pill tabular-nums">{{ state.logs.length }} catatan</span>
        </div>
        <div class="logs-list">
          <div v-for="log in state.logs" :key="log.id" class="log-row">
            <span class="log-time">{{ log.time }}</span>
            <span class="badge badge-slate">{{ log.actor }}</span>
            <span class="log-msg">{{ log.action }}</span>
          </div>
        </div>
      </div>
    </section>

    <ProductModal
      :open="showCrudModal"
      :product="editingProduct"
      @close="showCrudModal = false"
      @save="handleSaveProduct"
    />

    <ReceiptModal
      :open="!!receiptOrder"
      :order="receiptOrder"
      :cashier="receiptMeta.cashier"
      :customer-name="receiptMeta.customerName"
      :pay-amount="receiptMeta.payAmount"
      :change="receiptMeta.change"
      @close="closeReceipt"
    />

    <div
      v-if="proofPreview"
      class="proof-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Bukti pembayaran"
      @click.self="closeProofPreview"
    >
      <div class="proof-shell">
        <header class="proof-head">
          <div>
            <strong>Bukti Pembayaran</strong>
            <small>{{ proofPreview.id }} &bull; {{ proofPreview.customerName }}</small>
          </div>
          <button type="button" class="btn btn-outline btn-sm" @click="closeProofPreview">
            Tutup
          </button>
        </header>
        <div class="proof-body">
          <img :src="proofPreview.paymentProof" alt="Bukti pembayaran pelanggan" />
        </div>
        <footer class="proof-foot">
          <span>{{ paymentLabel(proofPreview) }}</span>
          <strong class="tabular-nums">{{ formatRupiah(proofPreview.total) }}</strong>
        </footer>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-wrap {
  padding-top: 30px;
  padding-bottom: 64px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}.dash-head { position: relative; overflow: hidden; padding: 30px 34px; display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap; background: radial-gradient(ellipse 320px 200px at 100% 0%, rgba(255, 178, 104, 0.28), transparent 65%), linear-gradient(135deg, rgba(244, 178, 101, 0.22) 0%, rgba(255, 255, 255, 0.075) 55%, rgba(166, 220, 239, 0.1) 100%); -webkit-backdrop-filter: blur(28px) saturate(175%); backdrop-filter: blur(28px) saturate(175%); border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 32px; box-shadow: 0 28px 64px -28px rgba(0, 0, 0, 0.7), 0 0 60px -26px rgba(244, 160, 86, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.28); }

.dash-head-main {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
  flex: 1 1 320px;
}.dash-avatar { width: 58px; height: 58px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-family: var(--font-display); font-size: 1.35rem; font-weight: 800; flex-shrink: 0; overflow: hidden; box-shadow: 0 10px 24px -12px rgba(0, 0, 0, 0.55), 0 0 0 4px rgba(255, 255, 255, 0.16), 0 0 26px -8px rgba(244, 170, 96, 0.5); }

.dash-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.dash-head-copy {
  min-width: 0;
}

.head-badges {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.dash-head h1 {
  font-size: clamp(1.55rem, 2.5vw, 1.95rem);
  margin: 9px 0 4px;
}

.dash-head p {
  color: var(--ink-muted);
  font-size: 0.9rem;
  line-height: 1.55;
}

.head-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.stat-card {
  position: relative;
  overflow: hidden;
  padding: 18px 20px;
  display: flex;
  align-items: center;
  gap: 14px;
  transition:
    transform 0.2s var(--ease-out),
    box-shadow 0.2s var(--ease-out),
    border-color 0.2s var(--ease-out);
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--border-strong);
}

.stat-icon {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border: 1px solid transparent;
}

.stat-rose .stat-icon {
  background: var(--primary-soft);
  color: var(--primary);
  border-color: rgba(244, 178, 101, 0.16);
}

.stat-amber .stat-icon {
  background: var(--amber-soft);
  color: var(--amber);
  border-color: rgba(255, 196, 130, 0.16);
}.stat-blue .stat-icon { background: rgba(96, 165, 250, 0.16); color: #bcd9ff; border-color: rgba(147, 197, 253, 0.3); }

.stat-mint .stat-icon {
  background: var(--mint-soft);
  color: var(--mint);
  border-color: rgba(155, 232, 199, 0.16);
}

.stat-purple .stat-icon {
  background: var(--purple-soft);
  color: var(--purple);
  border-color: rgba(208, 188, 255, 0.16);
}

.stat-body {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-card small {
  display: block;
  color: var(--ink-muted);
  font-weight: 700;
  font-size: 0.75rem;
  line-height: 1.35;
}

.stat-card strong {
  display: block;
  font-family: var(--font-display);
  font-size: 1.42rem;
  font-weight: 600;
  margin-top: 3px;
  color: var(--ink);
  overflow-wrap: anywhere;
}.stat-card strong.warn { color: #ffd08e; }.stat-card strong.ok { color: #9be8c7; }

.stat-card strong.mono {
  font-family: var(--font-mono);
  font-size: 1.3rem;
  letter-spacing: 0.04em;
}

.dash-tabs-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
}.tab-bar { display: flex; align-items: center; flex: 1 1 auto; min-width: 0; gap: 4px; padding: 5px; background: rgba(16, 11, 9, 0.34); border: 1px solid rgba(255, 255, 255, 0.11); border-radius: 999px; overflow-x: auto; scrollbar-width: none; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), inset 0 8px 18px rgba(0, 0, 0, 0.18); -webkit-backdrop-filter: blur(18px) saturate(160%); backdrop-filter: blur(18px) saturate(160%); }

.tab-bar::-webkit-scrollbar {
  display: none;
}

.tab-bar.is-owner {
  gap: 6px;
}

.tab-bar.is-owner .tab-btn {
  flex: 1 0 auto;
}

.tab-btn {
  flex-shrink: 0;
  padding: 9px 15px;
  border-radius: 13px;
  border: none;
  background: transparent;
  font-weight: 600;
  font-size: 0.84rem;
  color: var(--ink-muted);
  white-space: nowrap;
  transition:
    background 0.2s var(--ease-out),
    color 0.2s var(--ease-out),
    box-shadow 0.2s var(--ease-out);
}

.tab-btn:hover {
  color: var(--ink);
  background: var(--surface-soft);
}.tab-btn.active { background: linear-gradient(180deg, #ffffff 0%, #f1e7da 100%); color: #24170d; font-weight: 700; box-shadow: 0 10px 20px -10px rgba(0, 0, 0, 0.65), inset 0 1px 0 #fff, inset 0 -1px 0 rgba(120, 84, 44, 0.22); }.tab-btn.active:hover { background: linear-gradient(180deg, #ffffff 0%, #f1e7da 100%); color: #24170d; }.kasir-quick-btn { position: relative; flex-shrink: 0; width: 48px; height: 48px; padding: 0; display: inline-grid; place-items: center; border-radius: 16px; border: 1px solid rgba(255, 255, 255, 0.8); background: linear-gradient(180deg, #ffffff 0%, #ecdcc7 100%); color: #24170d; box-shadow: 0 12px 24px -12px rgba(0, 0, 0, 0.7), 0 0 26px -8px rgba(244, 170, 96, 0.55), inset 0 1px 0 #fff, inset 0 -1px 0 rgba(122, 86, 46, 0.28); transition: transform 0.2s var(--ease-out), box-shadow 0.2s var(--ease-out), background 0.2s var(--ease-out), border-color 0.2s var(--ease-out); }.kasir-quick-btn:hover { transform: translateY(-2px); background: linear-gradient(180deg, #ffffff 0%, #f5e9d8 100%); box-shadow: 0 16px 28px -12px rgba(0, 0, 0, 0.74), 0 0 34px -6px rgba(244, 170, 96, 0.65), inset 0 1px 0 #fff; }

.kasir-quick-btn:active {
  transform: translateY(0);
}.kasir-quick-btn.active { border-color: rgba(255, 255, 255, 0.18); background: linear-gradient(135deg, #3c2b20 0%, #1a110d 100%); color: #ffd7a3; box-shadow: 0 0 0 3px rgba(244, 178, 101, 0.18), 0 0 0 4px rgba(244, 178, 101, 0.45), 0 12px 24px -14px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.14); }.kasir-quick-btn.active:hover { background: linear-gradient(135deg, #4b3729 0%, #241812 100%); }

.kasir-quick-icon {
  display: grid;
  place-items: center;
}

.kasir-quick-icon svg {
  display: block;
}.kasir-quick-tip { position: absolute; top: calc(100% + 8px); right: 0; padding: 5px 10px; border-radius: 999px; background: rgba(16, 11, 9, 0.9); color: #ffead0; border: 1px solid rgba(255, 255, 255, 0.16); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); font-size: 0.68rem; font-weight: 700; letter-spacing: 0.01em; white-space: nowrap; opacity: 0; transform: translateY(-4px); pointer-events: none; transition: opacity 0.16s var(--ease-out), transform 0.16s var(--ease-out); z-index: 20; box-shadow: 0 16px 32px -16px rgba(0, 0, 0, 0.7); }

.kasir-quick-btn:hover .kasir-quick-tip,
.kasir-quick-btn:focus-visible .kasir-quick-tip {
  opacity: 1;
  transform: translateY(0);
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 0;
  flex-wrap: wrap;
}

.panel-head h2 {
  font-size: 1.45rem;
}

.panel-title-wrap {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}.panel-icon { width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; background: linear-gradient(135deg, rgba(244, 178, 101, 0.26) 0%, rgba(244, 178, 101, 0.1) 100%); border: 1px solid rgba(255, 214, 160, 0.3); color: #ffd7a3; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18); }.panel-icon.is-blue { background: linear-gradient(135deg, rgba(96, 165, 250, 0.24) 0%, rgba(96, 165, 250, 0.1) 100%); border-color: rgba(147, 197, 253, 0.3); color: #bfdcff; }

.panel-head-actions {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
}

.orders-panel-head {
  align-items: center;
  margin-bottom: 0;
}

.orders-title-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}.orders-title-icon { width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; background: linear-gradient(135deg, rgba(244, 178, 101, 0.26) 0%, rgba(244, 178, 101, 0.1) 100%); border: 1px solid rgba(255, 214, 160, 0.3); color: #ffd7a3; flex-shrink: 0; }

.panel-sub {
  margin-top: 4px;
  color: var(--ink-muted);
  font-size: 0.84rem;
}

.orders-count-pill {
  display: inline-flex;
  align-items: center;
  padding: 7px 14px;
  border-radius: var(--radius-pill);
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--ink-soft);
  font-size: 0.78rem;
  font-weight: 800;
  box-shadow: var(--shadow-xs);
}

.order-filter-lens {
  width: 100%;
  margin: -6px 0 -4px;
}

.empty-panel {
  padding: 40px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.orders-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.order-card {
  position: relative;
  padding: 22px 22px 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow: hidden;
  border: 1px solid var(--border);
  transition: transform 0.2s var(--ease-out), box-shadow 0.2s var(--ease-out), border-color 0.2s var(--ease-out);
}

.order-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--border-strong);
}.order-card::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 5px; background: #94a3b8; }

.order-card.status-menunggu::before { background: linear-gradient(180deg, #f59e0b, #fbbf24); }
.order-card.status-menunggu-pembayaran::before { background: linear-gradient(180deg, #f59e0b, #fbbf24); }
.order-card.status-diproses::before { background: linear-gradient(180deg, #3b82f6, #60a5fa); }
.order-card.status-dikirim::before { background: linear-gradient(180deg, #8b5cf6, #a78bfa); }
.order-card.status-selesai::before { background: linear-gradient(180deg, #10b981, #34d399); }
.order-card.status-dibatalkan::before { background: linear-gradient(180deg, #ef4444, #fb7185); }

.order-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
  flex-wrap: wrap;
}

.order-top-left {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.order-id-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.order-icon {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  display: grid;
  place-items: center;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  color: var(--ink-muted);
  flex-shrink: 0;
}

.order-id {
  font-family: var(--font-mono);
  font-size: 0.96rem;
  letter-spacing: 0.01em;
}

.order-date {
  font-size: 0.78rem;
  color: var(--ink-muted);
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
}

.order-customer {
  font-size: 0.86rem;
  color: var(--ink-muted);
  padding-left: 40px;
  line-height: 1.5;
}

.customer-name {
  color: var(--ink-soft);
  font-weight: 700;
}.customer-sep { margin: 0 6px; color: rgba(255, 255, 255, 0.32); }

.customer-address {
  color: var(--ink-muted);
}

.order-meta-chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  padding-left: 40px;
  margin-top: 2px;
}.meta-chip { display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 999px; background: rgba(255, 255, 255, 0.07); border: 1px solid rgba(255, 255, 255, 0.13); color: var(--ink-muted); font-size: 0.7rem; font-weight: 700; }.meta-chip-ship { background: rgba(96, 165, 250, 0.16); color: #c2dcff; border-color: rgba(147, 197, 253, 0.3); }

.order-status-area {
  display: flex;
  align-items: center;
  gap: 8px;
}

.order-status-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  font-size: 0.74rem;
}

.status-badge-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 0 3px rgba(255,255,255,0.5);
}.order-items { background: linear-gradient(180deg, rgba(255, 255, 255, 0.055) 0%, rgba(255, 255, 255, 0.03) 100%); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 16px; padding: 14px 16px; display: flex; flex-direction: column; gap: 8px; }

.order-item-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.86rem;
  color: var(--ink-soft);
}

.order-item-row span:last-child {
  font-weight: 700;
  color: var(--ink);
}

.order-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  border-top: 1px dashed var(--border-strong);
  padding-top: 14px;
}

.order-foot small {
  color: var(--ink-muted);
  font-size: 0.78rem;
}

.order-foot strong {
  color: var(--primary-dark);
  font-size: 1.08rem;
  font-weight: 800;
}

.empty-panel-sm {
  padding: 28px 24px;
}

.order-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.order-progress {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  padding: 12px 14px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}

.order-progress.is-cancelled {
  opacity: 0.55;
}

.progress-step {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.step-dot {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 0.72rem;
  font-weight: 800;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  color: var(--ink-muted);
  flex-shrink: 0;
  transition: all 0.2s var(--ease-out);
}

.step-label {
  font-size: 0.74rem;
  font-weight: 700;
  color: var(--ink-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.progress-step.done .step-dot {
  background: var(--mint-soft);
  border-color: rgba(155, 232, 199, 0.28);
  color: var(--mint);
}

.progress-step.done .step-label {
  color: var(--mint);
}.progress-step.current .step-dot { background: linear-gradient(180deg, #ffd596 0%, #f0a555 100%); border-color: rgba(255, 232, 200, 0.7); color: #2c1707; box-shadow: 0 0 0 4px rgba(244, 178, 101, 0.18); }

.progress-step.current .step-label {
  color: var(--primary-dark);
}.order-process-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; padding: 14px 16px; background: linear-gradient(135deg, rgba(244, 178, 101, 0.13) 0%, rgba(255, 255, 255, 0.04) 100%); border: 1px solid rgba(255, 214, 160, 0.2); border-radius: var(--radius-sm); }

.order-process-row.is-done {
  background: var(--mint-soft);
  border-color: rgba(155, 232, 199, 0.16);
}.order-process-row.is-cancelled { background: rgba(248, 113, 113, 0.09); border-color: rgba(248, 113, 113, 0.24); }

.process-hint {
  margin: 0;
  font-size: 0.84rem;
  color: var(--ink-soft);
  font-weight: 600;
}

.process-hint.done-hint {
  color: var(--mint);
}.process-hint.cancel-hint { color: #ffb3a8; }

.process-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}.process-btn.btn-ship { background: rgba(56, 189, 248, 0.2); border-color: rgba(125, 211, 252, 0.45); color: #dff4ff; }

.process-btn.btn-ship:hover {
  filter: brightness(0.96);
}.process-btn.btn-confirm-pay { background: linear-gradient(135deg, #ffd596 0%, #f0a555 100%); border-color: rgba(255, 232, 200, 0.6); color: #2c1707; }

.process-btn.btn-confirm-pay:hover {
  filter: brightness(0.96);
}

.process-btn-icon {
  font-size: 0.95rem;
  line-height: 1;
}

.table-wrap {
  overflow-x: auto;
  padding: 10px 16px;
}

.users-panel {
  padding: 26px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.users-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
}

.users-title {
  display: flex;
  flex-direction: column;
  gap: 7px;
  max-width: 520px;
}

.users-title .badge {
  align-self: flex-start;
}

.users-title h3 {
  font-size: 1.35rem;
}

.users-title p {
  color: var(--ink-muted);
  font-size: 0.86rem;
  line-height: 1.55;
}

.user-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(78px, 1fr));
  gap: 10px;
  flex: 1;
  min-width: 320px;
}

.user-stat {
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.user-stat strong {
  font-size: 1.18rem;
  font-weight: 800;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.user-stat small {
  color: var(--ink-muted);
  font-size: 0.72rem;
  font-weight: 700;
}

.user-stat-active {
  background: var(--mint-soft);
  border-color: rgba(155, 232, 199, 0.14);
}

.user-stat-admin {
  background: var(--amber-soft);
  border-color: rgba(158, 115, 52, 0.14);
}

.user-stat-owner {
  background: var(--purple-soft);
  border-color: rgba(94, 80, 117, 0.14);
}

.users-table-wrap {
  padding: 16px 0 0;
  border-top: 1px solid var(--border);
}

.users-table {
  min-width: 680px;
}

.users-table th {
  background: var(--surface-soft);
  padding-top: 12px;
  padding-bottom: 12px;
}

.users-table tbody tr {
  transition: background 0.18s var(--ease-out);
}

.users-table tbody tr:hover {
  background: var(--surface-soft);
}

.users-table tbody tr.is-inactive {
  opacity: 0.68;
}

.users-table td {
  padding-top: 15px;
  padding-bottom: 15px;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 240px;
}.user-avatar { width: 42px; height: 42px; border-radius: 50%; color: #fff; font-size: 0.78rem; font-weight: 800; display: grid; place-items: center; flex-shrink: 0; box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.14), 0 6px 14px -8px rgba(0, 0, 0, 0.55); }

.user-identity {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.user-identity strong {
  color: var(--ink);
}

.user-identity small {
  overflow-wrap: anywhere;
}

.role-select {
  width: 138px;
  padding: 8px 10px;
  font-size: 0.84rem;
  border-radius: 10px;
}

.status-toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  padding: 7px 12px;
  font-size: 0.78rem;
  font-weight: 800;
  transition:
    transform 0.18s var(--ease-out),
    background 0.18s var(--ease-out),
    border-color 0.18s var(--ease-out);
}

.status-toggle:hover {
  transform: translateY(-1px);
}

.status-toggle.is-active {
  color: var(--mint);
  background: var(--mint-soft);
  border-color: rgba(155, 232, 199, 0.16);
}.status-toggle.is-inactive { color: #ffb9b0; background: rgba(248, 113, 113, 0.14); border-color: rgba(248, 113, 113, 0.32); }

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;
}

.data-table th,
.data-table td {
  padding: 13px 10px;
  border-bottom: 1px solid var(--border);
  text-align: left;
  vertical-align: middle;
}

.data-table tr:last-child td {
  border-bottom: none;
}

.data-table th {
  font-size: 0.74rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--ink-muted);
}

.data-table small {
  color: var(--ink-muted);
}

.prod-cell {
  display: flex;
  align-items: center;
  gap: 11px;
}

.prod-thumb {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  overflow: hidden;
}

.prod-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.prod-cell strong {
  display: block;
}

.row-actions {
  display: flex;
  gap: 6px;
}

.compact-select {
  width: 124px;
  padding: 6px 8px;
  font-size: 0.82rem;
}

.settings-card,
.logs-card {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.logs-card h2 {
  font-size: 1.45rem;
}

.settings-actions {
  display: flex;
  justify-content: flex-end;
}

.logs-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.log-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 11px 14px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 0.85rem;
}

.log-time {
  font-family: var(--font-mono);
  color: var(--ink-muted);
  font-size: 0.78rem;
}

.voucher-create-card,
.voucher-list-card {
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 22px;
  margin-bottom: 0;
  background:
    radial-gradient(ellipse 420px 240px at 90% 0%, rgba(94, 80, 117, 0.08), transparent 62%),
    var(--surface);
}

.voucher-create-head,
.voucher-list-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
}

.voucher-create-copy {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 520px;
}

.voucher-create-copy .badge,
.voucher-list-head .badge {
  align-self: flex-start;
}

.voucher-create-copy h3,
.voucher-list-head h3 {
  font-size: 1.35rem;
  margin-top: 2px;
}

.voucher-create-copy p,
.voucher-list-head small {
  color: var(--ink-muted);
  font-size: 0.86rem;
  line-height: 1.55;
}

.voucher-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(96px, 1fr));
  gap: 10px;
  flex: 1;
  min-width: 300px;
}

.voucher-stat {
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.voucher-stat strong {
  color: var(--ink);
  font-size: 1.22rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.voucher-stat small {
  color: var(--ink-muted);
  font-size: 0.72rem;
  font-weight: 700;
}

.voucher-create-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  gap: 22px;
  align-items: stretch;
}.voucher-preview { position: relative; overflow: hidden; min-height: 236px; border-radius: 24px; padding: 24px; display: flex; flex-direction: column; justify-content: space-between; gap: 16px; color: #fff8ee; background: radial-gradient(circle at 88% 18%, rgba(255, 255, 255, 0.24), transparent 32%), linear-gradient(135deg, #e58c3a 0%, #c0552f 48%, #6d4bb8 100%); box-shadow: 0 24px 48px -22px rgba(0, 0, 0, 0.7), 0 0 44px -16px rgba(244, 160, 86, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.3); }

.voucher-preview::before,
.voucher-preview::after {
  content: '';
  position: absolute;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--surface);
  top: 50%;
  transform: translateY(-50%);
}

.voucher-preview::before {
  left: -17px;
}

.voucher-preview::after {
  right: -17px;
}.voucher-preview-percent { position: relative; z-index: 1; width: fit-content; border-radius: var(--radius-pill); padding: 8px 15px; background: rgba(255, 255, 255, 0.2); border: 1px solid rgba(255, 255, 255, 0.32); color: #fff; font-family: var(--font-display); font-size: 1.65rem; font-weight: 800; line-height: 1; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3); }

.voucher-preview-percent span {
  font-size: 0.95rem;
}

.voucher-preview-copy {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.voucher-preview-copy small {
  color: rgba(255, 255, 255, 0.76);
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.1em;
}.voucher-preview-copy strong { color: #fff; font-family: var(--font-mono); font-size: 1.12rem; letter-spacing: 0.04em; overflow-wrap: anywhere; }

.voucher-preview-copy p {
  color: rgba(255, 255, 255, 0.82);
  font-size: 0.82rem;
  line-height: 1.5;
}

.voucher-preview-art {
  position: absolute;
  right: 18px;
  bottom: 14px;
  opacity: 0.24;
  pointer-events: none;
}

.voucher-form {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
}

.voucher-form .field-hint {
  font-size: 0.72rem;
  color: var(--ink-muted);
  line-height: 1.4;
}.voucher-error { background: rgba(248, 113, 113, 0.14); border: 1px solid rgba(248, 113, 113, 0.34); color: #ffc0b8; padding: 10px 14px; border-radius: 16px; font-size: 0.82rem; font-weight: 700; }

.voucher-submit {
  width: 100%;
  margin-top: 2px;
}

.voucher-list-head {
  align-items: center;
}

.voucher-list-head small {
  border-radius: var(--radius-pill);
  padding: 6px 12px;
  background: var(--mint-soft);
  color: var(--mint);
  font-weight: 800;
}

.voucher-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.voucher-card {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 11px;
  padding: 18px;
  border-radius: 18px;
  border: 1px solid var(--border-strong);
  background:
    radial-gradient(ellipse 180px 120px at 100% 0%, rgba(244, 178, 101, 0.1), transparent 62%),
    var(--surface-soft);
  transition:
    transform 0.2s var(--ease-out),
    box-shadow 0.2s var(--ease-out),
    border-color 0.2s var(--ease-out);
}

.voucher-card:hover {
  transform: translateY(-3px);
  border-color: rgba(244, 178, 101, 0.28);
  box-shadow: var(--shadow-md);
}

.voucher-card.is-inactive {
  opacity: 0.62;
  filter: saturate(0.7);
}

.voucher-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.voucher-percent-badge {
  border-radius: 12px;
  padding: 8px 10px;
  background: var(--primary-soft);
  color: var(--primary-dark);
  font-size: 1.02rem;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
}

.voucher-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: var(--radius-pill);
  padding: 5px 9px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--ink-muted);
  font-size: 0.7rem;
  font-weight: 800;
}

.voucher-status.is-active {
  color: var(--mint);
  background: var(--mint-soft);
  border-color: rgba(155, 232, 199, 0.16);
}.voucher-status.is-off { color: #ffb9b0; background: rgba(248, 113, 113, 0.14); border-color: rgba(248, 113, 113, 0.32); }.voucher-status.is-used { cursor: default; color: #ffd9a8; background: rgba(244, 178, 101, 0.14); border-color: rgba(244, 178, 101, 0.3); }

.voucher-card.is-used {
  border-color: rgba(255, 196, 130, 0.24);
  background:
    radial-gradient(ellipse 180px 120px at 100% 0%, rgba(255, 196, 130, 0.1), transparent 62%),
    var(--surface-soft);
}

.voucher-card.is-used:hover {
  transform: none;
  box-shadow: none;
  border-color: rgba(255, 196, 130, 0.24);
}

.voucher-card.is-used .voucher-percent-badge {
  background: var(--amber-soft);
  color: var(--amber);
}

.voucher-card.is-used .voucher-code {
  color: var(--ink-muted);
  text-decoration: line-through;
  text-decoration-thickness: 2px;
}

.voucher-code {
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 0.98rem;
  letter-spacing: 0.04em;
  overflow-wrap: anywhere;
}

.voucher-description {
  color: var(--ink-muted);
  font-size: 0.8rem;
  line-height: 1.5;
  min-height: 38px;
}

.voucher-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  color: var(--ink-muted);
  font-size: 0.7rem;
  font-weight: 700;
  border-top: 1px dashed var(--border);
  padding-top: 9px;
}

.voucher-actions {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
}

.voucher-actions .btn {
  flex: 1;
}

.voucher-empty {
  min-height: 180px;
  border-radius: 18px;
  border: 1px dashed var(--border-strong);
  background: var(--surface-soft);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 9px;
  padding: 28px;
  color: var(--ink-muted);
}

.voucher-empty strong {
  color: var(--ink);
}

.voucher-empty p {
  font-size: 0.84rem;
  max-width: 320px;
}

/* Kasir / Point of Sale */
.kasir-head {
  align-items: center;
}

.kasir-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(340px, 0.95fr);
  gap: 18px;
  align-items: start;
}

.kasir-products,
.kasir-cart {
  padding: 18px;
}

.kasir-products-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 200px;
  gap: 10px;
  margin-bottom: 10px;
}

.kasir-search-box,
.kasir-cat-box {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
}

.kasir-search-icon,
.kasir-cat-icon {
  position: absolute;
  top: 50%;
  left: 14px;
  transform: translateY(-50%);
  color: var(--ink-muted);
  pointer-events: none;
  z-index: 1;
  transition: color 0.18s var(--ease-out);
}

.kasir-cat-chevron {
  position: absolute;
  top: 50%;
  right: 12px;
  transform: translateY(-50%);
  color: var(--ink-muted);
  pointer-events: none;
  transition: color 0.18s var(--ease-out);
}.kasir-search-input,
.kasir-cat-select { width: 100%; height: 46px; padding: 0 40px 0 40px; border-radius: 999px; border: 1px solid rgba(255, 255, 255, 0.16); background: linear-gradient(180deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%); color: var(--ink); font-size: 0.86rem; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), inset 0 -10px 18px rgba(0, 0, 0, 0.16); -webkit-backdrop-filter: blur(14px) saturate(150%); backdrop-filter: blur(14px) saturate(150%); }.kasir-cat-select { appearance: none; -webkit-appearance: none; -moz-appearance: none; padding-right: 34px; cursor: pointer; font-weight: 600; color: var(--ink); background-color: transparent; background-image: linear-gradient(180deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%); }

.kasir-search-box:hover .kasir-search-input,
.kasir-cat-box:hover .kasir-cat-select {
  border-color: rgba(244, 178, 101, 0.35);
}

.kasir-search-box:focus-within .kasir-search-icon,
.kasir-cat-box:focus-within .kasir-cat-icon,
.kasir-cat-box:focus-within .kasir-cat-chevron {
  color: var(--primary);
}.kasir-search-input:focus,
.kasir-cat-select:focus { outline: none; border-color: rgba(244, 178, 101, 0.62); box-shadow: 0 0 0 4px rgba(244, 178, 101, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.18); background-color: rgba(255, 255, 255, 0.08); }.kasir-search-clear { position: absolute; right: 9px; width: 26px; height: 26px; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.1); color: var(--ink-muted); font-size: 1rem; line-height: 1; display: grid; place-items: center; transition: background 0.16s var(--ease-out), color 0.16s var(--ease-out); }

.kasir-search-clear:hover {
  background: var(--primary-soft);
  color: var(--primary);
}

.kasir-products-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 12px;
  padding: 0 2px;
  font-size: 0.75rem;
  color: var(--ink-muted);
}

.kasir-products-meta strong {
  color: var(--ink);
  font-weight: 800;
}

.kasir-filter-reset {
  border: none;
  background: none;
  padding: 0;
  color: var(--primary);
  font-size: 0.74rem;
  font-weight: 700;
  cursor: pointer;
}

.kasir-filter-reset:hover {
  text-decoration: underline;
}

.kasir-checkout .field label {
  display: block;
  margin-bottom: 6px;
}

.kasir-product-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 640px;
  overflow: auto;
  padding-right: 4px;
}.kasir-product-row { display: grid; grid-template-columns: 56px minmax(0, 1fr) auto auto; gap: 12px; align-items: center; width: 100%; padding: 10px 12px; border: 1px solid rgba(255, 255, 255, 0.11); border-radius: 16px; background: rgba(255, 255, 255, 0.055); color: var(--ink); text-align: left; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08); transition: all 0.18s var(--ease-out); }

.kasir-product-row:hover:not(:disabled) {
  border-color: rgba(244, 178, 101, 0.3);
  box-shadow: var(--shadow-sm);
  transform: translateY(-1px);
}

.kasir-product-row.is-out {
  opacity: 0.55;
  cursor: not-allowed;
}

.kasir-thumb {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: var(--surface-soft);
  border: 1px solid var(--border);
}

.kasir-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.kasir-prod-main {
  min-width: 0;
}

.kasir-prod-main strong {
  display: block;
  font-size: 0.92rem;
  color: var(--ink);
  margin-bottom: 2px;
  line-height: 1.35;
}

.kasir-prod-main small {
  color: var(--ink-muted);
  font-size: 0.76rem;
}

.kasir-prod-price {
  text-align: right;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
}

.kasir-prod-price strong {
  font-size: 0.92rem;
  color: var(--ink);
}.kasir-disc { display: inline-block; font-size: 0.68rem; font-weight: 700; color: #ffe0b0; background: rgba(244, 178, 101, 0.16); border: 1px solid rgba(244, 178, 101, 0.34); padding: 2px 8px; border-radius: 999px; }

.kasir-add {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--primary);
  white-space: nowrap;
}

.kasir-empty {
  padding: 28px 16px;
  text-align: center;
  color: var(--ink-muted);
  border: 1px dashed var(--border-strong);
  border-radius: 14px;
  font-size: 0.86rem;
}

.kasir-cart {
  position: sticky;
  top: 84px;
}

.kasir-cart-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}

.kasir-cart-head h3 {
  margin: 0;
  font-size: 1.05rem;
}

.kasir-cart-empty {
  padding: 24px 14px;
  text-align: center;
  color: var(--ink-muted);
  background: var(--surface-soft);
  border: 1px dashed var(--border-strong);
  border-radius: 14px;
  font-size: 0.84rem;
}

.kasir-cart-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 320px;
  overflow: auto;
  padding-right: 4px;
  margin-bottom: 14px;
}

.kasir-cart-item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 10px;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid var(--border);
}

.kasir-cart-item:last-child {
  border-bottom: none;
}

.kasir-cart-item-main {
  min-width: 0;
}

.kasir-cart-item-main strong {
  display: block;
  font-size: 0.86rem;
  margin-bottom: 2px;
  line-height: 1.35;
}

.kasir-cart-item-main small {
  color: var(--ink-muted);
  font-size: 0.75rem;
}.kasir-qty { display: inline-flex; align-items: center; gap: 8px; border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 999px; padding: 4px 8px; background: rgba(255, 255, 255, 0.06); }.qty-btn { width: 24px; height: 24px; border: none; background: rgba(255, 255, 255, 0.1); border-radius: 50%; font-weight: 700; color: var(--ink); }

.qty-btn:hover {
  background: var(--primary-soft);
  color: var(--primary);
}

.kasir-line-total {
  text-align: right;
  min-width: 96px;
}

.kasir-line-total strong {
  display: block;
  font-size: 0.86rem;
}.kasir-remove { margin-top: 4px; border: none; background: none; color: #ff9a8f; font-size: 0.72rem; font-weight: 600; padding: 0; }

.kasir-checkout {
  display: flex;
  flex-direction: column;
  gap: 12px;
  border-top: 1px solid var(--border);
  padding-top: 14px;
}

.kasir-grid {
  gap: 12px;
}

.kasir-shipping-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}.kasir-shipping-option { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; padding: 9px 12px; border-radius: 14px; border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.05); color: var(--ink); text-align: left; transition: transform 0.16s var(--ease-out), border-color 0.16s var(--ease-out), background 0.16s var(--ease-out), box-shadow 0.16s var(--ease-out); }

.kasir-shipping-option:hover {
  border-color: rgba(244, 178, 101, 0.4);
  background: var(--primary-soft);
}

.kasir-shipping-name {
  font-size: 0.7rem;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.3;
}

.kasir-shipping-price {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--ink-muted);
  line-height: 1.3;
  white-space: nowrap;
}.kasir-shipping-option.is-active { border-color: rgba(244, 178, 101, 0.7); background: linear-gradient(135deg, rgba(244, 178, 101, 0.22) 0%, rgba(255, 255, 255, 0.07) 100%); box-shadow: 0 0 24px -12px rgba(244, 170, 96, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.2); }

.kasir-shipping-option.is-active .kasir-shipping-name {
  color: var(--primary-dark);
}

.kasir-shipping-option.is-active .kasir-shipping-price {
  color: var(--primary);
}.kasir-promo-picker { display: flex; flex-direction: column; gap: 10px; padding: 12px; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 16px; background: rgba(12, 8, 7, 0.22); }

.kasir-promo-picker-head {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.kasir-promo-picker-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.78rem;
  font-weight: 800;
  color: var(--ink);
  letter-spacing: 0.01em;
}

.kasir-promo-picker-icon {
  width: 24px;
  height: 24px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  background: var(--primary-soft);
  color: var(--primary);
  border: 1px solid rgba(244, 178, 101, 0.14);
  flex-shrink: 0;
}.kasir-promo-count { margin-left: auto; padding: 2px 8px; border-radius: 999px; background: rgba(255, 255, 255, 0.09); border: 1px solid rgba(255, 255, 255, 0.14); color: var(--ink-muted); font-size: 0.68rem; font-weight: 800; font-style: normal; }

.kasir-promo-hint {
  font-size: 0.68rem;
  color: var(--ink-muted);
  line-height: 1.4;
  padding-left: 31px;
}

.kasir-promo-options {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(142px, 1fr));
  gap: 7px;
  max-height: 212px;
  overflow-y: auto;
  padding: 2px 4px 2px 0;
  scrollbar-width: thin;
  scrollbar-color: var(--border-strong) transparent;
}

.kasir-promo-options::-webkit-scrollbar {
  width: 5px;
}

.kasir-promo-options::-webkit-scrollbar-thumb {
  background: var(--border-strong);
  border-radius: 999px;
}.kasir-promo-chip { display: flex; align-items: center; justify-content: space-between; gap: 6px; width: 100%; min-width: 0; padding: 8px 8px 8px 10px; border-radius: 14px; border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.05); color: var(--ink); text-align: left; transition: transform 0.16s var(--ease-out), border-color 0.16s var(--ease-out), background 0.16s var(--ease-out), box-shadow 0.16s var(--ease-out); }

.kasir-promo-chip:hover {
  transform: translateY(-1px);
  border-color: rgba(244, 178, 101, 0.4);
  background: var(--primary-soft);
  box-shadow: var(--shadow-xs);
}

.kasir-promo-chip-code {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.01em;
}

.kasir-promo-chip-percent {
  flex-shrink: 0;
  padding: 2px 6px;
  border-radius: 999px;
  background: var(--mint-soft);
  color: var(--mint);
  font-family: var(--font-sans);
  font-size: 0.66rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}.kasir-promo-chip.is-active { border-color: rgba(155, 232, 199, 0.6); background: linear-gradient(135deg, rgba(155, 232, 199, 0.18) 0%, rgba(255, 255, 255, 0.06) 100%); color: #c9f5e3; box-shadow: 0 0 24px -12px rgba(155, 232, 199, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.2); }.kasir-promo-chip.is-active .kasir-promo-chip-percent { background: linear-gradient(180deg, #b4efd6 0%, #6fcaa5 100%); color: #0b2a1e; }

.kasir-promo-empty {
  font-size: 0.72rem;
  color: var(--ink-muted);
  line-height: 1.45;
}

.kasir-summary {
  background: var(--surface-soft);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sum-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 0.86rem;
  color: var(--ink-muted);
}

.sum-row strong {
  color: var(--ink);
}.sum-row.discount strong { color: #9be8c7; }

.sum-row.total {
  border-top: 1px dashed var(--border-strong);
  padding-top: 8px;
  margin-top: 2px;
  font-size: 0.96rem;
  color: var(--ink);
}

.sum-row.total strong {
  color: var(--primary);
  font-size: 1.05rem;
}

.kasir-change {
  min-height: 46px;
  display: flex;
  align-items: center;
  padding: 0 14px;
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  background: var(--surface-soft);
  font-weight: 700;
  color: var(--ink);
}

.kasir-pay-btn {
  width: 100%;
  justify-content: center;
  padding: 12px 16px;
  font-size: 0.95rem;
}.field-hint.ok { color: #9be8c7; font-weight: 600; }.field-hint.err { color: #ff9a8f; font-weight: 600; }

@media (max-width: 1120px) {
  .kasir-layout {
    grid-template-columns: 1fr;
  }
  .kasir-cart {
    position: static;
  }
}

@media (max-width: 720px) {
  .kasir-products-head {
    grid-template-columns: 1fr;
  }
  .kasir-product-row {
    grid-template-columns: 52px minmax(0, 1fr);
  }
  .kasir-prod-price {
    grid-column: 2;
    flex-direction: row;
    align-items: center;
    text-align: left;
  }
  .kasir-add {
    grid-column: 1 / -1;
  }
  .kasir-cart-item {
    grid-template-columns: 1fr;
    align-items: flex-start;
  }
  .kasir-line-total {
    text-align: left;
  }
}

@media (max-width: 820px) {
  .voucher-create-grid,
  .voucher-list {
    grid-template-columns: 1fr;
  }

  .voucher-create-card,
  .voucher-list-card {
    padding: 20px;
  }

  .voucher-stats {
    width: 100%;
    min-width: 0;
  }

  .users-panel {
    padding: 18px;
  }

  .user-stats {
    width: 100%;
    min-width: 0;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .users-header {
    flex-direction: column;
  }
}

@media (max-width: 700px) {
  .order-progress {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .order-process-row {
    flex-direction: column;
    align-items: stretch;
  }

  .process-btn {
    width: 100%;
    justify-content: center;
  }

  .order-customer,
  .order-meta-chips {
    padding-left: 0;
  }

  .order-card {
    padding: 18px 16px 18px 20px;
  }
}

@media (max-width: 520px) {
  .user-stats,
  .voucher-stats,
  .voucher-form .grid-2 {
    grid-template-columns: 1fr;
  }

  .voucher-create-head,
  .voucher-list-head {
    flex-direction: column;
    align-items: flex-start;
  }

  .voucher-list-head small {
    align-self: flex-start;
  }
}

.logs-head {
  align-items: center;
}

@media (max-width: 680px) {
  .dash-head {
    padding: 20px;
  }
  .dash-avatar {
    width: 50px;
    height: 50px;
    border-radius: 15px;
    font-size: 1.15rem;
  }
  .head-actions {
    width: 100%;
  }
  .head-actions .btn {
    flex: 1;
  }
  .dash-tabs-row {
    gap: 8px;
  }
  .kasir-quick-btn {
    width: 44px;
    height: 44px;
    border-radius: 14px;
  }
}/* Metode Pembayaran */
.pay-cash { --pay-bg: rgba(52, 211, 153, 0.18); --pay-fg: #8ef0c8; }.pay-qris { --pay-bg: rgba(167, 139, 250, 0.22); --pay-fg: #dccdff; }.pay-transfer { --pay-bg: rgba(96, 165, 250, 0.2); --pay-fg: #bcd9ff; }.pay-card { --pay-bg: rgba(251, 146, 60, 0.2); --pay-fg: #ffd2a3; }.pay-ewallet { --pay-bg: rgba(244, 114, 182, 0.2); --pay-fg: #ffc4de; }.pay-other { --pay-bg: rgba(255, 255, 255, 0.1); --pay-fg: #e5ddd2; }.meta-chip-pay { gap: 5px; background: rgba(208, 188, 255, 0.15); color: #e0ceff; border-color: rgba(208, 188, 255, 0.32); }

.meta-chip-paid {
  background: var(--mint-soft);
  color: var(--mint);
  border-color: rgba(155, 232, 199, 0.16);
}.meta-chip-unpaid { background: rgba(255, 196, 130, 0.15); color: #ffd9ae; border-color: rgba(255, 196, 130, 0.34); }/* Kasir: pilihan metode pembayaran */
.kasir-payment-field { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 16px; background: rgba(12, 8, 7, 0.22); }

.kasir-field-label {
  font-size: 0.78rem;
  font-weight: 800;
  color: var(--ink);
  letter-spacing: 0.01em;
}

.kasir-payment-options {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
  gap: 7px;
}.kasir-payment-option { display: flex; align-items: center; gap: 7px; min-height: 42px; padding: 6px 8px; border-radius: 14px; border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.055); color: var(--ink); text-align: left; transition: transform 0.16s var(--ease-out), border-color 0.16s var(--ease-out), background 0.16s var(--ease-out), box-shadow 0.16s var(--ease-out); }

.kasir-payment-option:hover {
  transform: translateY(-1px);
  border-color: var(--border-strong);
  box-shadow: var(--shadow-xs);
}.kasir-payment-option.is-active { border-color: rgba(244, 178, 101, 0.7); background: linear-gradient(135deg, rgba(244, 178, 101, 0.22) 0%, rgba(255, 255, 255, 0.08) 76%); box-shadow: 0 0 24px -12px rgba(244, 170, 96, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.2); }

.kasir-payment-icon {
  width: 28px;
  height: 28px;
  border-radius: 9px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  background: var(--pay-bg, var(--surface-alt));
  color: var(--pay-fg, var(--ink-soft));
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.kasir-payment-name {
  flex: 1;
  min-width: 0;
  font-size: 0.72rem;
  font-weight: 800;
  line-height: 1.25;
  overflow-wrap: anywhere;
}.kasir-payment-check { width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; border: 1.5px solid rgba(255, 255, 255, 0.24); background: rgba(255, 255, 255, 0.08); color: transparent; transition: background 0.16s var(--ease-out), border-color 0.16s var(--ease-out), color 0.16s var(--ease-out); }.kasir-payment-option.is-active .kasir-payment-check { background: linear-gradient(180deg, #ffd596 0%, #f0a555 100%); border-color: rgba(255, 232, 200, 0.7); color: #2c1707; }

.kasir-payment-hint {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 0.68rem;
  color: var(--ink-muted);
  line-height: 1.45;
}

.kasir-payment-hint svg {
  flex-shrink: 0;
  margin-top: 2px;
}

.kasir-payment-empty {
  font-size: 0.72rem;
  color: var(--ink-muted);
  line-height: 1.45;
}.kasir-noncash-note { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 16px; border: 1px dashed rgba(208, 188, 255, 0.32); background: linear-gradient(135deg, rgba(208, 188, 255, 0.14) 0%, rgba(255, 255, 255, 0.05) 100%); font-size: 0.76rem; line-height: 1.45; color: var(--ink-soft); }

.kasir-noncash-note strong {
  display: block;
  color: var(--ink);
  font-size: 0.8rem;
}.kasir-noncash-icon { width: 34px; height: 34px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; background: var(--pay-bg, rgba(255, 255, 255, 0.08)); color: var(--pay-fg, var(--purple)); border: 1px solid rgba(255, 255, 255, 0.12); }

/* Owner: studio metode pembayaran */
.payments-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.payment-studio {
  background:
    radial-gradient(ellipse 420px 240px at 90% 0%, rgba(244, 178, 101, 0.08), transparent 62%),
    var(--surface);
}.payment-stat-active { background: rgba(155, 232, 199, 0.12); border-color: rgba(155, 232, 199, 0.28); }

.payment-stat-active strong {
  color: var(--mint);
}

.payment-create-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: 22px;
  align-items: stretch;
}.payment-preview { position: relative; overflow: hidden; min-height: 224px; border-radius: 24px; padding: 22px; display: flex; flex-direction: column; justify-content: space-between; gap: 18px; color: #fff; background: radial-gradient(circle at 88% 12%, rgba(255, 255, 255, 0.18), transparent 36%), radial-gradient(circle at 12% 92%, rgba(244, 150, 80, 0.4), transparent 42%), linear-gradient(135deg, #2a1c14 0%, #3d2a20 55%, #5a3320 100%); box-shadow: 0 24px 48px -22px rgba(0, 0, 0, 0.7), 0 0 44px -18px rgba(244, 160, 86, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.22); }

.payment-preview-label {
  position: relative;
  z-index: 1;
  font-size: 0.64rem;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.68);
}.payment-preview-card { position: relative; z-index: 1; display: flex; align-items: center; gap: 11px; padding: 13px; border-radius: 18px; background: linear-gradient(140deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.06) 100%); border: 1px solid rgba(255, 255, 255, 0.2); -webkit-backdrop-filter: blur(16px) saturate(160%); backdrop-filter: blur(16px) saturate(160%); box-shadow: 0 18px 32px -20px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.24); }.payment-preview-icon { width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; background: var(--pay-bg, var(--surface-alt)); color: var(--pay-fg, var(--ink-soft)); border: 1px solid rgba(255, 255, 255, 0.12); }

.payment-preview-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.payment-preview-copy strong {
  font-size: 0.95rem;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.payment-preview-copy small {
  font-size: 0.72rem;
  color: var(--ink-muted);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}.payment-preview-check { width: 24px; height: 24px; border-radius: 50%; background: rgba(255, 255, 255, 0.16); border: 1px solid rgba(255, 255, 255, 0.26); color: #ffe6c4; display: grid; place-items: center; flex-shrink: 0; }

.payment-preview-chips {
  position: relative;
  z-index: 1;
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
}

.payment-preview-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #fff;
  font-size: 0.68rem;
  font-weight: 700;
}

.payment-preview-chip.is-off {
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.68);
}

.payment-preview-chip .status-dot {
  background: #6ee7b7;
  box-shadow: 0 0 0 2px rgba(110, 231, 183, 0.25);
}

.payment-preview-chip.is-off .status-dot {
  background: #fca5a5;
  box-shadow: 0 0 0 2px rgba(252, 165, 165, 0.22);
}

.payment-form {
  gap: 12px;
}

.payment-form-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.payment-form-head h4 {
  font-size: 0.98rem;
  font-weight: 800;
  color: var(--ink);
}

.payment-form-head small {
  font-size: 0.72rem;
  color: var(--ink-muted);
}

.payment-form-head small strong {
  color: var(--primary);
}.payment-active-toggle { display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; border-radius: 16px; border: 1px solid rgba(255, 255, 255, 0.11); background: rgba(255, 255, 255, 0.045); cursor: pointer; }

.payment-active-toggle input {
  width: 16px;
  height: 16px;
  margin-top: 2px;
  accent-color: var(--primary);
  flex-shrink: 0;
}

.payment-active-toggle span {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.payment-active-toggle strong {
  font-size: 0.78rem;
  color: var(--ink);
}

.payment-active-toggle small {
  font-size: 0.7rem;
  color: var(--ink-muted);
  line-height: 1.45;
}

.payment-form-actions {
  display: flex;
  gap: 9px;
  flex-wrap: wrap;
}

.payment-form-actions .btn {
  flex: 1 1 140px;
  justify-content: center;
}

.payment-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(258px, 1fr));
  gap: 14px;
}.payment-method-card { position: relative; overflow: hidden; display: flex; flex-direction: column; gap: 10px; padding: 18px 16px 14px; border-radius: 22px; border: 1px solid rgba(255, 255, 255, 0.13); background: linear-gradient(180deg, rgba(255, 255, 255, 0.09) 0%, rgba(255, 255, 255, 0.035) 100%); box-shadow: 0 18px 40px -26px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.12); transition: transform 0.18s var(--ease-out), box-shadow 0.18s var(--ease-out), border-color 0.18s var(--ease-out); }

.payment-method-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 4px;
  background: linear-gradient(90deg, var(--pay-fg, var(--primary)), transparent 92%);
  opacity: 0.85;
}

.payment-method-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--border-strong);
}

.payment-method-card.is-inactive {
  opacity: 0.74;
  background: var(--surface-soft);
}

.payment-method-card.is-inactive::before {
  filter: grayscale(1);
  opacity: 0.45;
}.payment-method-card.is-editing { border-color: rgba(244, 178, 101, 0.75); box-shadow: 0 0 0 2px rgba(244, 178, 101, 0.18), 0 0 30px -12px rgba(244, 170, 96, 0.5); }

.payment-card-top {
  display: flex;
  align-items: center;
  gap: 11px;
}.payment-card-icon { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; background: var(--pay-bg, var(--surface-alt)); color: var(--pay-fg, var(--ink-soft)); border: 1px solid rgba(255, 255, 255, 0.12); }

.payment-card-title {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}

.payment-card-title strong {
  font-size: 0.95rem;
  font-weight: 800;
  color: var(--ink);
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.payment-card-code {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: var(--ink-muted);
  letter-spacing: 0.02em;
}

.payment-status-toggle {
  flex-shrink: 0;
  padding: 5px 9px;
  font-size: 0.64rem;
}

.payment-card-desc {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.5;
  color: var(--ink-soft);
  min-height: 2.34em;
}

.payment-card-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.payment-usage-pill,
.payment-type-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid var(--border);
  font-size: 0.66rem;
  font-weight: 800;
}

.payment-usage-pill {
  background: var(--surface-alt);
  color: var(--ink-soft);
}.payment-type-pill { background: rgba(255, 255, 255, 0.07); color: var(--ink-muted); font-weight: 700; }

.payment-card-actions {
  margin-top: auto;
  padding-top: 10px;
  border-top: 1px dashed var(--border);
}

@media (max-width: 900px) {
  .payment-create-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 520px) {
  .payment-active-toggle {
    padding: 9px 10px;
  }
}/* Upload & tampilan QRIS */
.qris-upload-field { display: flex; flex-direction: column; gap: 9px; padding: 12px; border-radius: 18px; border: 1px solid rgba(208, 188, 255, 0.24); background: linear-gradient(135deg, rgba(208, 188, 255, 0.12) 0%, rgba(255, 255, 255, 0.05) 60%, rgba(255, 255, 255, 0.03) 100%); }

.qris-upload-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.qris-upload-copy label {
  font-size: 0.78rem;
  font-weight: 800;
  color: var(--ink);
}

.qris-upload-copy small {
  font-size: 0.7rem;
  color: var(--ink-muted);
  line-height: 1.45;
}

.qris-upload-body {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}.qris-upload-preview { width: 108px; height: 108px; border-radius: 16px; background: #fff; border: 1px dashed rgba(208, 188, 255, 0.4); display: grid; place-items: center; padding: 6px; flex-shrink: 0; overflow: hidden; }

.qris-upload-preview.has-image {
  border-style: solid;
  border-color: rgba(208, 188, 255, 0.2);
  box-shadow: var(--shadow-xs);
}

.qris-upload-preview img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  border-radius: 8px;
}.qris-upload-placeholder { display: flex; flex-direction: column; align-items: center; gap: 5px; text-align: center; font-size: 0.64rem; font-weight: 700; color: #6d28d9; line-height: 1.3; }

.qris-upload-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  flex: 1;
  min-width: 180px;
}

.qris-upload-btn {
  position: relative;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  cursor: pointer;
}

.qris-upload-btn.is-busy {
  opacity: 0.65;
  pointer-events: none;
}

.qris-upload-input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.qris-upload-actions .field-hint {
  flex-basis: 100%;
  font-size: 0.68rem;
  color: var(--ink-muted);
  line-height: 1.4;
}.payment-preview-qr { width: 48px; height: 48px; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.3); background: #fff; padding: 4px; flex-shrink: 0; overflow: hidden; }

.payment-preview-qr img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  border-radius: 6px;
}.payment-card-icon.has-qr { background: #fff; padding: 4px; border-color: rgba(255, 255, 255, 0.3); }

.payment-card-icon img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  border-radius: 7px;
}.payment-type-pill.is-ready { background: rgba(155, 232, 199, 0.14); color: #b6f2dd; border-color: rgba(155, 232, 199, 0.3); }.payment-type-pill.is-warning { background: rgba(255, 196, 130, 0.15); color: #ffd9ae; border-color: rgba(255, 196, 130, 0.34); }.kasir-qris-panel { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px; border-radius: 18px; border: 1px solid rgba(208, 188, 255, 0.24); background: linear-gradient(135deg, rgba(208, 188, 255, 0.12) 0%, rgba(255, 255, 255, 0.05) 55%, rgba(255, 255, 255, 0.03) 100%); }.kasir-qris-image { width: 150px; height: 150px; border-radius: 16px; background: #fff; padding: 7px; border: 1px solid rgba(255, 255, 255, 0.3); box-shadow: 0 16px 34px -18px rgba(0, 0, 0, 0.7); flex-shrink: 0; overflow: hidden; }

.kasir-qris-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  border-radius: 8px;
}

.kasir-qris-copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 140px;
  flex: 1;
}

.kasir-qris-copy strong {
  font-size: 0.82rem;
  font-weight: 800;
  color: var(--ink);
}.kasir-qris-amount { font-family: var(--font-display); font-size: 1.3rem; font-weight: 800; letter-spacing: -0.02em; color: #e2d3ff; line-height: 1.2; }

.kasir-qris-copy small {
  font-size: 0.68rem;
  color: var(--ink-muted);
  line-height: 1.45;
}.kasir-qris-missing { margin: 0; font-size: 0.68rem; font-weight: 700; color: #ffd9ae; background: rgba(255, 196, 130, 0.13); border: 1px dashed rgba(255, 196, 130, 0.34); border-radius: 12px; padding: 7px 10px; line-height: 1.4; }

@media (max-width: 420px) {
  .qris-upload-preview {
    width: 96px;
    height: 96px;
  }

  .kasir-qris-image {
    width: 100%;
    height: 220px;
  }
}/* Lightbox bukti pembayaran pelanggan */
.proof-overlay { position: fixed; inset: 0; z-index: 96; display: flex; align-items: flex-start; justify-content: center; padding: 28px 16px; overflow-y: auto; background: rgba(6, 4, 3, 0.6); -webkit-backdrop-filter: blur(18px) saturate(130%); backdrop-filter: blur(18px) saturate(130%); }.proof-shell { width: 100%; max-width: 460px; margin: auto; border-radius: 28px; border: 1px solid rgba(255, 255, 255, 0.19); background: linear-gradient(155deg, rgba(72, 52, 38, 0.78) 0%, rgba(32, 23, 18, 0.92) 48%, rgba(14, 10, 8, 0.96) 100%); -webkit-backdrop-filter: blur(40px) saturate(175%); backdrop-filter: blur(40px) saturate(175%); box-shadow: 0 60px 120px -36px rgba(0, 0, 0, 0.82), 0 24px 48px -22px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.3); overflow: hidden; }.proof-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 18px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); background: rgba(255, 255, 255, 0.04); }

.proof-head > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.proof-head strong {
  font-size: 0.9rem;
  color: var(--ink);
}

.proof-head small {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--ink-muted);
}.proof-body { display: grid; place-items: center; padding: 16px; background: #fff; }

.proof-body img {
  max-width: 100%;
  max-height: 62vh;
  width: auto;
  height: auto;
  display: block;
  border-radius: 10px;
  border: 1px solid var(--border);
}.proof-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 13px 18px; border-top: 1px solid rgba(255, 255, 255, 0.1); background: rgba(255, 255, 255, 0.04); font-size: 0.78rem; color: var(--ink-muted); font-weight: 700; }

.proof-foot strong {
  color: var(--primary-dark);
  font-size: 0.95rem;
}

@media (max-width: 520px) {
  .proof-overlay {
    padding: 12px 10px;
  }
}
</style>
