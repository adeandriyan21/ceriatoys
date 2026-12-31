<script setup>
import { computed, ref, watch } from 'vue'
import { useStore, formatRupiah, PENDING_PAYMENT_STATUS } from '../composables/useStore.js'
import PaymentIcon from './PaymentIcon.vue'
import PaymentModal from './PaymentModal.vue'
import GlassLensTabs from './GlassLensTabs.vue'

const { state, currentUser, navigate, isOrderPaid } = useStore()

const payingOrder = ref(null)
const statusFilter = ref('Semua')

function openPayment(order) {
  if (!order || isOrderPaid(order)) return
  payingOrder.value = order
}

function closePayment() {
  payingOrder.value = null
}

function handlePaid() {
  payingOrder.value = null
}

const myOrders = computed(() =>
  state.orders
    .filter((o) => o.userId === currentUser.value?.id)
    .slice()
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
)

const STATUS_TAB_DEFS = [
  [PENDING_PAYMENT_STATUS, 'Menunggu Bayar', 'clock'],
  ['Diproses', 'Diproses', 'box'],
  ['Dikirim', 'Dikirim', 'truck'],
  ['Selesai', 'Selesai', 'check'],
  ['Dibatalkan', 'Dibatalkan', 'x'],
]

const statusTabs = computed(() => {
  const orders = myOrders.value
  const tabs = [
    { value: 'Semua', label: 'Semua', icon: 'grid', badge: orders.length || null },
  ]
  for (const [value, label, icon] of STATUS_TAB_DEFS) {
    const count = orders.filter((o) => o.status === value).length
    if (count > 0) tabs.push({ value, label, icon, badge: count })
  }
  return tabs
})

watch(statusTabs, (tabs) => {
  if (!tabs.some((tab) => tab.value === statusFilter.value)) {
    statusFilter.value = 'Semua'
  }
})

const filteredOrders = computed(() => {
  if (statusFilter.value === 'Semua') return myOrders.value
  return myOrders.value.filter((order) => order.status === statusFilter.value)
})

const statusBadgeMap = {
  [PENDING_PAYMENT_STATUS]: 'badge-amber',
  Menunggu: 'badge-amber',
  Diproses: 'badge-user',
  Dikirim: 'badge-purple',
  Selesai: 'badge-mint',
  Dibatalkan: 'badge-coral',
}

const PAYMENT_LABELS = {
  cash: 'Tunai',
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  card: 'Kartu Debit / Kredit',
  ewallet: 'E-Wallet',
}

function paymentLabel(order) {
  if (!order) return ''
  if (order.paymentMethodName) return order.paymentMethodName
  const code = String(order.paymentMethod || '').trim().toLowerCase()
  if (!code) return ''
  const saved = Array.isArray(state.paymentMethods)
    ? state.paymentMethods.find(
        (method) =>
          String(method?.code || '').trim().toLowerCase() === code || method?.id === order.paymentMethod
      )
    : null
  return saved?.name || PAYMENT_LABELS[code] || order.paymentMethod
}

function paymentIcon(order) {
  if (order?.paymentMethodIcon) return order.paymentMethodIcon
  const code = String(order?.paymentMethod || '').trim().toLowerCase()
  const saved = Array.isArray(state.paymentMethods)
    ? state.paymentMethods.find((method) => method.code === code)
    : null
  return saved?.icon || 'other'
}

function isAwaitingPayment(order) {
  return order?.status === PENDING_PAYMENT_STATUS && !isOrderPaid(order)
}
</script>

<template>
  <div class="container page-wrap" v-if="currentUser">
    <div class="page-head card">
      <div>
        <span class="badge badge-slate">Riwayat Belanja</span>
        <h1>History Belanja</h1>
        <p>Lihat semua pesanan yang pernah kamu buat di {{ state.settings.storeName }}.</p>
      </div>
      <button class="btn btn-primary" @click="navigate('products')">Belanja Lagi</button>
    </div>

    <div v-if="myOrders.length === 0" class="card empty-state">
      <p>Belum ada riwayat belanja.</p>
      <button class="btn btn-primary btn-sm" @click="navigate('products')">Mulai Belanja</button>
    </div>

    <template v-else>
      <GlassLensTabs
        class="history-lens"
        :items="statusTabs"
        v-model="statusFilter"
        aria-label="Filter status pesanan"
        variant="compact"
        lens="frosted"
        scrollable
      />

      <div v-if="filteredOrders.length === 0" class="card empty-state">
        <p>Tidak ada pesanan dengan status <strong>{{ statusFilter }}</strong>.</p>
        <button class="btn btn-outline btn-sm" @click="statusFilter = 'Semua'">Lihat Semua</button>
      </div>

      <div v-else class="orders-list">
        <article v-for="order in filteredOrders" :key="order.id" class="card order-card">
        <div class="order-top">
          <div>
            <div class="order-id-row">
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
                <PaymentIcon :type="paymentIcon(order)" :size="12" />
                {{ paymentLabel(order) }}
              </span>
              <span
                v-if="order.paymentMethod || isOrderPaid(order)"
                class="meta-chip"
                :class="isOrderPaid(order) ? 'meta-chip-paid' : 'meta-chip-unpaid'"
              >
                {{ isOrderPaid(order) ? 'Lunas' : 'Belum Dibayar' }}
              </span>
            </div>
          </div>
          <span class="badge" :class="statusBadgeMap[order.status] || 'badge-slate'">{{ order.status }}</span>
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

        <div v-if="isAwaitingPayment(order)" class="pay-cta">
          <div class="pay-cta-copy">
            <span class="pay-cta-icon" aria-hidden="true">
              <PaymentIcon :type="paymentIcon(order)" :size="18" />
            </span>
            <div>
              <strong>Menunggu pembayaran</strong>
              <small>
                Selesaikan pembayaran {{ paymentLabel(order) || 'pesanan' }} sebesar
                {{ formatRupiah(order.total) }} agar pesanan segera diproses.
              </small>
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-sm pay-cta-btn" @click="openPayment(order)">
            Bayar Sekarang
          </button>
        </div>
      </article>
      </div>
    </template>
  </div>

  <PaymentModal :order="payingOrder" @close="closePayment" @paid="handlePaid" />
</template>

<style scoped>
.page-wrap { padding-top: 30px; padding-bottom: 64px; display:flex; flex-direction:column; gap:20px; }
.page-head { padding: 28px 32px; display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; background: linear-gradient(140deg, rgba(244, 178, 101, 0.2) 0%, rgba(255, 255, 255, 0.075) 42%, rgba(166, 220, 239, 0.1) 100%); -webkit-backdrop-filter: blur(26px) saturate(170%); backdrop-filter: blur(26px) saturate(170%); border-radius: 30px; box-shadow: 0 26px 60px -28px rgba(0, 0, 0, 0.68), 0 0 50px -24px rgba(244, 160, 86, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.26); }
.page-head h1 { margin: 8px 0 6px; font-size: clamp(1.6rem, 2.6vw, 2rem); }
.page-head p { color: var(--ink-muted); margin:0; }
.empty-state { padding: 28px; text-align:center; display:flex; flex-direction:column; gap:12px; align-items:center; }
.history-lens { margin: -6px 0 -4px; }
.orders-list { display:flex; flex-direction:column; gap:14px; }
.order-card { padding: 20px; }
.order-top { display:flex; justify-content:space-between; gap:14px; align-items:flex-start; flex-wrap:wrap; margin-bottom:14px; }
.order-id-row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:6px; }
.order-id { font-size:1rem; }
.order-date { color: var(--ink-muted); font-size:.8rem; }
.order-customer { color: var(--ink-muted); font-size:.84rem; display:flex; gap:6px; flex-wrap:wrap; }
.customer-name { color: var(--ink); font-weight:600; }
.order-meta-chips { display:flex; gap:8px; margin-top:8px; flex-wrap:wrap; }
.meta-chip { font-size:.72rem; font-weight:700; padding:4px 10px; border-radius:999px; background:rgba(255,255,255,.07); color:var(--ink-soft); border:1px solid rgba(255,255,255,.13); }
.meta-chip-ship { background:rgba(146,184,255,.14); color:#c6daff; border-color:rgba(146,184,255,.3); }
.meta-chip-pay { background:rgba(208,188,255,.15); color:#e0ceff; border-color:rgba(208,188,255,.32); display:inline-flex; align-items:center; gap:5px; }
.meta-chip-paid { background:rgba(155,232,199,.14); color:#b6f2dd; border-color:rgba(155,232,199,.3); }
.meta-chip-unpaid { background:rgba(255,196,130,.15); color:#ffd9ae; border-color:rgba(255,196,130,.34); }
.pay-cta { margin-top:12px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; padding:13px 15px; border-radius:18px; border:1px solid rgba(255,206,150,.26); background:linear-gradient(135deg,rgba(244,178,101,.16) 0%,rgba(255,255,255,.06) 60%,rgba(255,255,255,.035) 100%); box-shadow: inset 0 1px 0 rgba(255,255,255,.14); }
.pay-cta-copy { display:flex; align-items:center; gap:10px; min-width:0; flex:1; }
.pay-cta-icon { width:38px; height:38px; border-radius:50%; display:grid; place-items:center; flex-shrink:0; background:rgba(244,178,101,.18); border:1px solid rgba(255,206,150,.34); color:#ffd9a8; }
.pay-cta-copy > div { display:flex; flex-direction:column; gap:2px; min-width:0; }
.pay-cta-copy strong { font-size:.84rem; color:var(--ink); }
.pay-cta-copy small { font-size:.74rem; color:var(--ink-muted); line-height:1.45; }
.pay-cta-btn { white-space:nowrap; }
@media (max-width: 560px) {
  .pay-cta { align-items:stretch; }
  .pay-cta-btn { width:100%; justify-content:center; }
}
.order-items { border-top:1px solid var(--border); border-bottom:1px solid var(--border); padding:10px 0; display:flex; flex-direction:column; gap:8px; }
.order-item-row { display:flex; justify-content:space-between; gap:12px; font-size:.88rem; }
.order-foot { margin-top:12px; display:flex; justify-content:space-between; gap:12px; align-items:flex-end; flex-wrap:wrap; }
.order-foot small { color: var(--ink-muted); }
.order-foot strong { color: var(--primary); font-size:1rem; }
</style>
