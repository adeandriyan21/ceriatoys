<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { useStore, formatRupiah } from '../composables/useStore.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  order: { type: Object, default: null },
  cashier: { type: String, default: '' },
  customerName: { type: String, default: '' },
  payAmount: { type: Number, default: 0 },
  change: { type: Number, default: 0 },
})

const emit = defineEmits(['close'])
const { state } = useStore()

const items = computed(() => (Array.isArray(props.order?.items) ? props.order.items : []))
const subtotal = computed(() =>
  items.value.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0),
    0
  )
)
const discount = computed(() =>
  Number(props.order?.discountAmount ?? props.order?.discount ?? 0)
)
const shippingCost = computed(() => Number(props.order?.shippingCost || 0))
const total = computed(() => Number(props.order?.total || 0))
const buyerName = computed(() => props.customerName || props.order?.customerName || '-')
const addressText = computed(() => {
  const raw = String(props.order?.address || '').trim()
  if (!raw || raw === 'Pembelian langsung (kasir)') return ''
  if (raw === `Pelanggan: ${buyerName.value}`) return ''
  return raw
})
const pay = computed(() => Number(props.payAmount || 0))
const changeAmount = computed(() => Number(props.change || 0))
const PAYMENT_LABELS = {
  cash: 'Tunai',
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  card: 'Kartu Debit / Kredit',
  ewallet: 'E-Wallet',
}
const paymentLabel = computed(() => {
  const order = props.order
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
})
const paymentStatusLabel = computed(() => {
  const status = props.order?.paymentStatus
  if (status === 'paid') return 'Lunas'
  if (status === 'unpaid') return 'Belum Dibayar'
  return ''
})

function close() {
  emit('close')
}

function printReceipt() {
  if (!props.order) return
  window.print()
}

function onKeydown(event) {
  if (event.key === 'Escape' && props.open) close()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="receipt-pop">
      <div
        v-if="open && order"
        class="receipt-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Struk pembayaran"
        @click.self="close"
      >
        <div class="receipt-shell">
          <div class="receipt-toolbar no-print">
            <div class="receipt-toolbar-title">
              <span class="receipt-toolbar-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M6 2h12v20l-2.5-1.6L13 22l-2.5-1.6L8 22l-2-1.6z" />
                  <path d="M9 7h6" /><path d="M9 11h6" /><path d="M9 15h4" />
                </svg>
              </span>
              <div>
                <strong>Struk Pembayaran</strong>
                <small>{{ order.id }}</small>
              </div>
            </div>
            <div class="receipt-toolbar-actions">
              <button type="button" class="btn btn-outline btn-sm" @click="close">Tutup</button>
              <button type="button" class="btn btn-primary btn-sm" @click="printReceipt">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polyline points="6 9 6 2 18 2 18 9" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect x="6" y="14" width="12" height="8" />
                </svg>
                Cetak Struk
              </button>
            </div>
          </div>

          <div class="receipt-sheet">
            <header class="receipt-head">
              <strong class="receipt-store">{{ state.settings.storeName }}</strong>
              <span class="receipt-sub">Curated Play Atelier</span>
              <span class="receipt-title">STRUK PEMBELIAN</span>
            </header>

            <div class="receipt-divider" />

            <div class="receipt-info">
              <div><span>No. Struk</span><strong>{{ order.id }}</strong></div>
              <div><span>Tanggal</span><strong>{{ order.createdAt }}</strong></div>
              <div v-if="cashier"><span>Kasir</span><strong>{{ cashier }}</strong></div>
              <div><span>Pelanggan</span><strong>{{ buyerName }}</strong></div>
              <div v-if="addressText">
                <span>Alamat / Catatan</span><strong>{{ addressText }}</strong>
              </div>
              <div><span>Pengiriman</span><strong>{{ order.shippingMethod || '-' }}</strong></div>
              <div v-if="paymentLabel"><span>Metode Pembayaran</span><strong>{{ paymentLabel }}</strong></div>
              <div v-if="paymentStatusLabel">
                <span>Status Pembayaran</span><strong>{{ paymentStatusLabel }}</strong>
              </div>
              <div v-if="order.paidAt"><span>Waktu Bayar</span><strong>{{ order.paidAt }}</strong></div>
            </div>

            <div class="receipt-divider" />

            <div class="receipt-items">
              <div
                v-for="(item, idx) in items"
                :key="item.productId || idx"
                class="receipt-item"
              >
                <div class="receipt-item-main">
                  <strong>{{ item.name }}</strong>
                  <small class="tabular-nums">{{ item.qty }} x {{ formatRupiah(item.price) }}</small>
                </div>
                <span class="tabular-nums">{{ formatRupiah(Number(item.price) * Number(item.qty)) }}</span>
              </div>
            </div>

            <div class="receipt-divider" />

            <div class="receipt-totals">
              <div class="receipt-total-row">
                <span>Subtotal</span>
                <span class="tabular-nums">{{ formatRupiah(subtotal) }}</span>
              </div>
              <div v-if="discount > 0" class="receipt-total-row is-discount">
                <span>Diskon{{ order.promoCode ? ' (' + order.promoCode + ')' : '' }}</span>
                <span class="tabular-nums">-{{ formatRupiah(discount) }}</span>
              </div>
              <div class="receipt-total-row">
                <span>Ongkir</span>
                <span class="tabular-nums">{{ shippingCost > 0 ? formatRupiah(shippingCost) : 'Gratis' }}</span>
              </div>
              <div class="receipt-total-row is-grand">
                <span>TOTAL</span>
                <span class="tabular-nums">{{ formatRupiah(total) }}</span>
              </div>
              <template v-if="pay > 0">
                <div class="receipt-total-row">
                  <span>Tunai / Dibayar</span>
                  <span class="tabular-nums">{{ formatRupiah(pay) }}</span>
                </div>
                <div class="receipt-total-row">
                  <span>Kembalian</span>
                  <span class="tabular-nums">{{ formatRupiah(changeAmount) }}</span>
                </div>
              </template>
            </div>

            <div class="receipt-divider" />

            <footer class="receipt-foot">
              <strong>Terima kasih telah berbelanja!</strong>
              <span>Simpan struk ini sebagai bukti pembayaran.</span>
            </footer>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.receipt-overlay {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 28px 16px;
  overflow-y: auto;
  background: rgba(28, 25, 23, 0.5);
  backdrop-filter: blur(8px);
}

.receipt-shell {
  width: 100%;
  max-width: 420px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 22px;
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.receipt-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 16px 18px;
  border-bottom: 1px solid var(--border);
  background: var(--surface-soft);
}

.receipt-toolbar-title {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.receipt-toolbar-icon {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: var(--primary-soft);
  border: 1px solid rgba(189, 63, 77, 0.16);
  color: var(--primary);
  flex-shrink: 0;
}

.receipt-toolbar-title strong {
  display: block;
  font-size: 0.92rem;
  color: var(--ink);
  line-height: 1.25;
}

.receipt-toolbar-title small {
  display: block;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--ink-muted);
}

.receipt-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.receipt-sheet {
  padding: 26px 24px 28px;
  background: #fff;
  color: #1f1b24;
  font-size: 0.84rem;
}

.receipt-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  text-align: center;
}

.receipt-store {
  font-family: var(--font-display);
  font-size: 1.45rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: #1f1b24;
}

.receipt-sub {
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ink-muted);
}

.receipt-title {
  margin-top: 10px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  font-size: 0.66rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: var(--ink-soft);
}

.receipt-divider {
  margin: 16px 0;
  border-top: 1px dashed rgba(37, 32, 46, 0.24);
}

.receipt-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.receipt-info > div {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  font-size: 0.8rem;
}

.receipt-info span {
  color: var(--ink-muted);
  flex-shrink: 0;
}

.receipt-info strong {
  text-align: right;
  font-weight: 600;
  color: #1f1b24;
  overflow-wrap: anywhere;
}

.receipt-items {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.receipt-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.82rem;
}

.receipt-item-main {
  min-width: 0;
}

.receipt-item-main strong {
  display: block;
  font-weight: 600;
  color: #1f1b24;
  line-height: 1.35;
}

.receipt-item-main small {
  display: block;
  margin-top: 2px;
  font-size: 0.74rem;
  color: var(--ink-muted);
}

.receipt-item > span {
  font-weight: 700;
  white-space: nowrap;
  color: #1f1b24;
}

.receipt-totals {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.receipt-total-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.82rem;
  color: var(--ink-soft);
}

.receipt-total-row.is-discount {
  color: var(--mint);
  font-weight: 600;
}

.receipt-total-row.is-grand {
  margin-top: 4px;
  padding-top: 10px;
  border-top: 1px solid rgba(37, 32, 46, 0.18);
  font-size: 0.98rem;
  font-weight: 800;
  color: #1f1b24;
}

.receipt-foot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  text-align: center;
}

.receipt-foot strong {
  font-size: 0.82rem;
  color: #1f1b24;
}

.receipt-foot span {
  font-size: 0.72rem;
  color: var(--ink-muted);
}

.receipt-pop-enter-active,
.receipt-pop-leave-active {
  transition: opacity 0.2s var(--ease-out);
}

.receipt-pop-enter-active .receipt-shell,
.receipt-pop-leave-active .receipt-shell {
  transition: transform 0.24s var(--ease-out), opacity 0.2s var(--ease-out);
}

.receipt-pop-enter-from,
.receipt-pop-leave-to {
  opacity: 0;
}

.receipt-pop-enter-from .receipt-shell,
.receipt-pop-leave-to .receipt-shell {
  opacity: 0;
  transform: translateY(14px) scale(0.97);
}

@media (max-width: 520px) {
  .receipt-overlay {
    padding: 14px 10px;
  }

  .receipt-sheet {
    padding: 22px 18px 24px;
  }
}

@media print {
  @page {
    margin: 4mm;
  }

  :global(html),
  :global(body) {
    margin: 0 !important;
    padding: 0 !important;
    background: #fff !important;
    height: auto !important;
    overflow: visible !important;
  }

  :global(#app) {
    display: none !important;
  }

  .receipt-overlay {
    position: static !important;
    display: block !important;
    padding: 0 !important;
    overflow: visible !important;
    background: #fff !important;
    backdrop-filter: none !important;
  }

  .receipt-shell {
    width: 80mm !important;
    max-width: 80mm !important;
    margin: 0 auto !important;
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    background: #fff !important;
    overflow: visible !important;
  }

  .receipt-toolbar,
  .no-print {
    display: none !important;
  }

  .receipt-sheet {
    padding: 0 !important;
    font-size: 10pt;
  }

  .receipt-item,
  .receipt-total-row,
  .receipt-info > div {
    break-inside: avoid;
  }
}
</style>
