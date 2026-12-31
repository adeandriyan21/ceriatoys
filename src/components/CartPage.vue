<script setup>
import { ref, computed, watch } from 'vue'
import { useStore, formatRupiah } from '../composables/useStore.js'
import ToyArt from './ToyArt.vue'
import PaymentIcon from './PaymentIcon.vue'
import GlassLensTabs from './GlassLensTabs.vue'

const {
  state,
  currentUser,
  cartDetailed,
  updateCartQty,
  removeFromCart,
  checkout,
  navigate,
  showToast,
  findPromoVoucher,
  isVoucherUsed,
  voucherPercent,
  promoApplyRequest,
  activePaymentMethods,
} = useStore()

const appliedPromo = ref('')
const shippingOption = ref('reguler')
const address = ref(currentUser.value?.address || '')
const paymentMethod = ref('')

const selectedPayment = computed(
  () => activePaymentMethods.value.find((method) => method.code === paymentMethod.value) || null
)

const PAYMENT_TAB_LABELS = {
  'transfer bank': 'Transfer',
  'kartu debit': 'Debit',
}

function paymentTabLabel(name) {
  const raw = String(name || '')
  const key = Object.keys(PAYMENT_TAB_LABELS).find((k) => raw.toLowerCase().startsWith(k))
  return key ? PAYMENT_TAB_LABELS[key] : raw
}

const paymentTabItems = computed(() =>
  activePaymentMethods.value.map((method) => ({
    value: method.code,
    label: paymentTabLabel(method.name),
    icon: 'wallet',
    payIcon: method.icon,
  }))
)

watch(
  activePaymentMethods,
  (methods) => {
    if (!methods.length) {
      paymentMethod.value = ''
      return
    }
    if (!methods.some((method) => method.code === paymentMethod.value)) {
      paymentMethod.value = methods[0].code
    }
  },
  { immediate: true }
)

const subtotal = computed(() =>
  cartDetailed.value.reduce((sum, item) => sum + item.subtotal, 0)
)

const claimedPromoCodes = computed(() => {
  const claimed = Array.isArray(currentUser.value?.claimedCoupons)
    ? currentUser.value.claimedCoupons
    : []
  return [...new Set(claimed.map((code) => String(code || '').trim().toUpperCase()).filter(Boolean))]
})

function isPromoCodeActive(code) {
  const voucher = findPromoVoucher(code)
  return !!voucher && voucher.active !== false && !isVoucherUsed(voucher.code || code)
}

function isPromoCodeUsed(code) {
  return isVoucherUsed(code)
}

function promoCodePercent(code) {
  return voucherPercent(findPromoVoucher(code))
}

const promoDiscount = computed(() => {
  if (!appliedPromo.value) return 0
  if (isPromoCodeUsed(appliedPromo.value)) return 0
  const voucher = findPromoVoucher(appliedPromo.value)
  if (!voucher || voucher.active === false) return 0
  return Math.round(subtotal.value * (voucherPercent(voucher) / 100))
})

const qualifiesFreeShipping = computed(
  () => subtotal.value >= Number(state.settings.freeShippingMin || 0)
)

const shippingProgress = computed(() => {
  const target = Number(state.settings.freeShippingMin || 0)
  if (target <= 0) return 100
  return Math.min(100, Math.round((subtotal.value / target) * 100))
})

const shippingCost = computed(() => {
  if (cartDetailed.value.length === 0) return 0
  if (qualifiesFreeShipping.value) return 0
  return shippingOption.value === 'ekspres' ? 20000 : 12000
})

const grandTotal = computed(() =>
  Math.max(0, subtotal.value - promoDiscount.value + shippingCost.value)
)

function applyPromoCode(value, { toggle = true } = {}) {
  const code = String(value || '').trim().toUpperCase()
  if (!code) {
    appliedPromo.value = ''
    return
  }
  // Voucher hanya bisa digunakan 1x
  if (isPromoCodeUsed(code)) {
    if (appliedPromo.value === code) appliedPromo.value = ''
    showToast(
      `Kode promo ${code} sudah pernah digunakan dan tidak bisa dipakai lagi.`,
      'error'
    )
    return
  }
  // Klik lagi voucher yang sama = batalkan pemakaian
  if (appliedPromo.value === code) {
    if (toggle) {
      appliedPromo.value = ''
      showToast(`Kode promo ${code} dibatalkan.`, 'info')
    }
    return
  }
  if (isPromoCodeActive(code)) {
    appliedPromo.value = code
    showToast(
      `Kode promo ${code} diterapkan (Diskon ${promoCodePercent(code)}%)!`,
      'success'
    )
  } else {
    appliedPromo.value = ''
    showToast(`Kode promo "${code}" tidak valid.`, 'error')
  }
}

watch(
  promoApplyRequest,
  (code) => {
    if (!code) return
    applyPromoCode(code, { toggle: false })
    promoApplyRequest.value = ''
  },
  { immediate: true }
)

function handleCheckout() {
  if (!address.value.trim()) {
    showToast('Mohon isi alamat pengiriman.', 'error')
    return
  }
  if (!selectedPayment.value) {
    showToast('Pilih metode pembayaran terlebih dahulu.', 'error')
    return
  }
  const shippingLabel = qualifiesFreeShipping.value
    ? 'Gratis Ongkir'
    : shippingOption.value === 'ekspres'
      ? 'Ekspres (1-2 Hari)'
      : 'Reguler (3-4 Hari)'

  const usablePromo =
    appliedPromo.value && !isPromoCodeUsed(appliedPromo.value) ? appliedPromo.value : ''

  const res = checkout({
    address: address.value,
    shippingMethod: shippingLabel,
    shippingCost: shippingCost.value,
    promoInput: usablePromo,
    paymentMethod: selectedPayment.value.code,
  })
  if (!res.ok) {
    showToast(res.message || 'Checkout gagal. Silakan coba lagi.', 'error')
    return
  }
  if (res.ok) {
    appliedPromo.value = ''
    if (res.promoIgnored) {
      showToast('Kupon sudah pernah digunakan, pesanan diproses tanpa diskon.', 'info')
    }
    navigate('history')
  }
}
</script>

<template>
  <div class="container page-wrap">
    <div class="page-head">
      <div>
        <span class="badge badge-coral">Keranjang Belanja</span>
        <h1>Pesanan Mainan Anda</h1>
      </div>
      <button class="btn btn-outline" @click="navigate('products')">
        &larr; Lanjut Pilih Mainan
      </button>
    </div>

    <div v-if="cartDetailed.length === 0" class="card empty-cart">
      <div class="empty-art">
        <ToyArt type="bear" :size="110" />
      </div>
      <h2>Keranjang Masih Kosong</h2>
      <p>Yuk jelajahi katalog mainan seru kami dan tambahkan ke keranjang.</p>
      <button class="btn btn-primary" @click="navigate('products')">
        Buka Katalog Produk
      </button>
    </div>

    <div v-else class="cart-grid">
      <div class="cart-items-col">
        <div class="card shipping-progress-card">
          <div class="progress-text">
            <span v-if="qualifiesFreeShipping" class="free-ok">
              Selamat! Anda berhak atas Gratis Ongkir.
            </span>
            <span v-else>
              Tambah <strong>{{ formatRupiah(state.settings.freeShippingMin - subtotal) }}</strong> lagi untuk Gratis Ongkir
            </span>
            <small class="tabular-nums">{{ shippingProgress }}%</small>
          </div>
          <div class="progress-track">
            <div class="progress-fill" :style="{ width: shippingProgress + '%' }" />
          </div>
        </div>

        <div v-for="item in cartDetailed" :key="item.productId" class="card cart-item">
          <div class="item-art" :style="{ background: item.product.accentColor + '14' }">
            <img
              v-if="item.product.image"
              :src="item.product.image"
              :alt="item.product.name"
              class="item-img"
            />
            <ToyArt v-else :type="item.product.svgKey" :size="72" />
          </div>

          <div class="item-info">
            <small>{{ item.product.category }} &bull; {{ item.product.ageRange }}</small>
            <h3>{{ item.product.name }}</h3>
            <div class="item-price tabular-nums">{{ formatRupiah(item.unitPrice) }} / unit</div>
          </div>

          <div class="item-controls">
            <div class="qty-stepper">
              <button @click="updateCartQty(item.productId, -1)">&minus;</button>
              <span class="tabular-nums">{{ item.qty }}</span>
              <button @click="updateCartQty(item.productId, 1)">+</button>
            </div>
            <strong class="item-sub tabular-nums">{{ formatRupiah(item.subtotal) }}</strong>
            <button
              class="btn btn-danger btn-sm"
              @click="removeFromCart(item.productId)"
            >
              Hapus
            </button>
          </div>
        </div>
      </div>

      <aside class="card summary-card">
        <h2>Ringkasan Belanja</h2>

        <div class="field">
          <label>Alamat Pengiriman</label>
          <textarea
            v-model="address"
            rows="2"
            class="textarea"
            placeholder="Masukkan alamat lengkap penerima"
          />
        </div>

        <div class="field">
          <label>Metode Pengiriman</label>
          <select v-model="shippingOption" class="select" :disabled="qualifiesFreeShipping">
            <option value="reguler">Reguler (3-4 Hari) — Rp 12.000</option>
            <option value="ekspres">Ekspres (1-2 Hari) — Rp 20.000</option>
          </select>
          <small v-if="qualifiesFreeShipping" class="free-ship-note">
            Selamat! Pesanan Anda memenuhi syarat Gratis Ongkir (min.
            {{ formatRupiah(state.settings.freeShippingMin) }}).
          </small>
        </div>

        <div class="field payment-field">
          <label>Metode Pembayaran</label>
          <GlassLensTabs
            v-if="activePaymentMethods.length"
            class="pay-lens"
            :items="paymentTabItems"
            v-model="paymentMethod"
            aria-label="Pilih metode pembayaran"
            variant="compact"
            lens="frosted"
            wrap
            :columns="3"
          >
            <template #icon="{ item }">
              <PaymentIcon :type="item.payIcon" :size="14" />
            </template>
          </GlassLensTabs>
          <small v-else class="payment-empty">
            Metode pembayaran belum tersedia. Hubungi Owner toko untuk mengaktifkannya.
          </small>
          <div v-if="selectedPayment" class="payment-selected-note">
            <span class="payment-selected-icon" aria-hidden="true">
              <PaymentIcon :type="selectedPayment.icon" :size="15" />
            </span>
            <span>
              <strong>{{ selectedPayment.name }} dipilih.</strong>
              {{ selectedPayment.description || 'Pembayaran diproses sesuai metode yang dipilih.' }}
            </span>
          </div>
          <div v-if="selectedPayment" class="pay-after-note">
            <span class="pay-after-icon" aria-hidden="true">
              <PaymentIcon :type="selectedPayment.icon" :size="16" />
            </span>
            <span>
              <strong>Pembayaran dilakukan setelah checkout.</strong>
              Pesanan akan berstatus <em>Menunggu Pembayaran</em>. Setelah pesanan dibuat, klik
              <strong>Bayar Sekarang</strong> di halaman Riwayat untuk menyelesaikan pembayaran{{
                selectedPayment.icon === 'qris' ? ' (kode QRIS muncul di sana)' : ''
              }}.
            </span>
          </div>
        </div>

        <div v-if="claimedPromoCodes.length" class="field promo-field">
          <label>Kode Promo</label>
          <div class="promo-options">
            <button
              v-for="code in claimedPromoCodes"
              :key="code"
              type="button"
              class="promo-choice"
              :class="{
                'is-active': appliedPromo === code,
                'is-unavailable': !isPromoCodeActive(code),
              }"
              :disabled="isPromoCodeUsed(code)"
              :title="
                isPromoCodeUsed(code)
                  ? 'Kupon sudah pernah digunakan'
                  : appliedPromo === code
                    ? 'Klik lagi untuk batal pakai voucher'
                    : 'Klik untuk pakai voucher'
              "
              @click="applyPromoCode(code)"
            >
              <span class="promo-ticket" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z" />
                  <path d="M13 5v14" />
                </svg>
              </span>
              <span class="promo-choice-copy">
                <strong>{{ code }}</strong>
                <small>
                  {{
                    isPromoCodeUsed(code)
                      ? 'Sudah dipakai (1x pakai)'
                      : isPromoCodeActive(code)
                        ? 'Diskon ' + promoCodePercent(code) + '%'
                        : 'Kupon tidak aktif'
                  }}
                </small>
              </span>
              <span class="promo-choice-action">
                {{
                  isPromoCodeUsed(code)
                    ? 'Terpakai'
                    : appliedPromo === code
                      ? 'Dipakai (Batal)'
                      : 'Pakai'
                }}
              </span>
            </button>
          </div>
        </div>

        <div class="totals-list tabular-nums">
          <div class="tot-row">
            <span>Subtotal</span>
            <span>{{ formatRupiah(subtotal) }}</span>
          </div>
          <div v-if="promoDiscount > 0" class="tot-row discount-row">
            <span>Diskon Kupon ({{ appliedPromo }})</span>
            <span>-{{ formatRupiah(promoDiscount) }}</span>
          </div>
          <div class="tot-row">
            <span>Ongkos Kirim</span>
            <span>{{ shippingCost === 0 ? 'Gratis' : formatRupiah(shippingCost) }}</span>
          </div>
          <div class="tot-row grand-row">
            <strong>Total Pembayaran</strong>
            <strong>{{ formatRupiah(grandTotal) }}</strong>
          </div>
        </div>

        <button class="btn btn-primary btn-lg checkout-btn" @click="handleCheckout">
          Checkout &amp; Buat Pesanan
        </button>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.page-wrap {
  padding-top: 30px;
  padding-bottom: 64px;
}

.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.page-head h1 {
  font-size: clamp(1.65rem, 2.8vw, 2.15rem);
  margin-top: 8px;
}

.empty-cart {
  padding: 58px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.empty-art {
  width: 144px;
  height: 144px;
  border-radius: 50%;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
  margin-bottom: 4px;
}

.empty-cart p {
  color: var(--ink-muted);
}

.cart-grid {
  display: grid;
  grid-template-columns: 1.3fr 0.9fr;
  gap: 24px;
  align-items: start;
}

.cart-grid > * {
  min-width: 0;
}

.cart-items-col {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}

.summary-card {
  min-width: 0;
}

.shipping-progress-card {
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.progress-text {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.85rem;
  color: var(--ink-soft);
}

.free-ok {
  color: #9be8c7;
  font-weight: 700;
}

.progress-track {
  height: 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.3);
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--primary) 0%, var(--mint) 100%);
  transition: width 0.3s var(--ease-out);
}

.cart-item {
  padding: 18px;
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.item-art {
  width: 92px;
  height: 92px;
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.03) 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  overflow: hidden;
}

.item-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.item-info {
  flex: 1;
  min-width: 180px;
}

.item-info small {
  color: var(--ink-muted);
  font-weight: 600;
  font-size: 0.76rem;
}

.item-info h3 {
  font-size: 1.04rem;
  margin: 4px 0;
}

.item-price {
  font-size: 0.85rem;
  color: var(--ink-muted);
}

.item-controls {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.qty-stepper {
  display: inline-flex;
  align-items: center;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: var(--radius-pill);
  background: linear-gradient(150deg, rgba(255, 255, 255, 0.13) 0%, rgba(255, 255, 255, 0.05) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 6px 14px -10px rgba(0, 0, 0, 0.6);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  backdrop-filter: blur(14px) saturate(150%);
  overflow: hidden;
}

.qty-stepper button {
  width: 32px;
  height: 30px;
  border: none;
  background: transparent;
  font-weight: 800;
}

.qty-stepper button:hover {
  background: rgba(255, 255, 255, 0.12);
}

.qty-stepper span {
  padding: 0 12px;
  font-weight: 700;
}

.item-sub {
  min-width: 112px;
  text-align: right;
  font-weight: 800;
  color: var(--primary-dark);
}

.summary-card {
  position: sticky;
  top: 86px;
  padding: 26px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-shadow: var(--shadow-md);
}

.summary-card h2 {
  font-size: 1.45rem;
}

.free-ship-note {
  color: #9be8c7;
  font-weight: 700;
  font-size: 0.8rem;
}

.payment-field {
  gap: 9px;
  min-width: 0;
}

.pay-lens {
  width: 100%;
  max-width: 100%;
  margin: -4px 0 -6px;
}

.payment-empty {
  font-size: 0.78rem;
  color: var(--ink-muted);
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px dashed var(--border-strong);
  background: var(--surface-soft);
}

.payment-selected-note {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 12px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(208, 188, 255, 0.14) 0%, rgba(255, 255, 255, 0.055) 100%);
  border: 1px solid rgba(208, 188, 255, 0.24);
  font-size: 0.76rem;
  line-height: 1.5;
  color: var(--ink-soft);
}

.payment-selected-note strong {
  color: var(--ink);
}

.payment-selected-icon {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(208, 188, 255, 0.28);
  color: var(--purple);
}

.pay-after-note {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding: 10px 12px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(244, 178, 101, 0.15) 0%, rgba(255, 255, 255, 0.05) 100%);
  border: 1px dashed rgba(255, 206, 150, 0.36);
  font-size: 0.76rem;
  line-height: 1.5;
  color: var(--ink-soft);
}

.pay-after-note strong {
  color: var(--ink);
}

.pay-after-note em {
  font-style: normal;
  font-weight: 800;
  color: #ffd0a1;
}

.pay-after-icon {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  background: rgba(244, 178, 101, 0.18);
  border: 1px solid rgba(255, 206, 150, 0.3);
  color: #ffd0a1;
}

.promo-options {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.promo-choice {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 12px;
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background:
    linear-gradient(150deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.045) 48%, rgba(255, 255, 255, 0.03) 100%);
  color: var(--ink);
  text-align: left;
  -webkit-backdrop-filter: blur(16px) saturate(160%);
  backdrop-filter: blur(16px) saturate(160%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    0 10px 24px -20px rgba(0, 0, 0, 0.6);
  transition:
    transform 0.18s var(--ease-out),
    border-color 0.18s var(--ease-out),
    background 0.18s var(--ease-out),
    color 0.18s var(--ease-out),
    box-shadow 0.18s var(--ease-out);
}

.promo-choice:hover:not(:disabled) {
  transform: translateY(-1px);
  border-color: rgba(255, 214, 160, 0.45);
  background:
    radial-gradient(120% 160% at 0% 0%, rgba(244, 178, 101, 0.2), transparent 55%),
    linear-gradient(150deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.055) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.26),
    0 14px 28px -18px rgba(0, 0, 0, 0.7),
    0 0 26px -14px rgba(244, 170, 96, 0.5);
}

.promo-choice.is-active {
  border-color: rgba(255, 255, 255, 0.78);
  background:
    radial-gradient(90% 150% at 50% 0%, rgba(255, 255, 255, 0.6), rgba(255, 255, 255, 0) 58%),
    linear-gradient(180deg, #ffffff 0%, #f3e8d9 55%, #e6d5be 100%);
  color: #24170d;
  box-shadow:
    inset 0 1px 0 #fff,
    inset 0 -1px 0 rgba(255, 255, 255, 0.45),
    inset 0 -10px 16px -10px rgba(140, 96, 54, 0.3),
    0 14px 28px -14px rgba(0, 0, 0, 0.72),
    0 0 30px -10px rgba(255, 200, 130, 0.55);
}

.promo-choice.is-unavailable {
  color: var(--ink-muted);
}

.promo-choice:disabled {
  cursor: not-allowed;
  opacity: 0.55;
  background: rgba(255, 255, 255, 0.035);
  border-color: rgba(255, 255, 255, 0.1);
  box-shadow: none;
  transform: none;
}

.promo-choice:disabled .promo-ticket {
  color: var(--ink-muted);
}

.promo-ticket {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.08);
  color: #ffd7a3;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
  flex-shrink: 0;
}

.promo-choice.is-active .promo-ticket {
  color: #8a4d12;
  background: rgba(255, 255, 255, 0.55);
  border-color: rgba(255, 255, 255, 0.8);
}

.promo-choice-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.promo-choice-copy strong {
  font-family: var(--font-mono);
  font-size: 0.86rem;
  letter-spacing: 0.04em;
  color: inherit;
}

.promo-choice-copy small {
  color: var(--ink-muted);
  font-size: 0.74rem;
  font-weight: 600;
}

.promo-choice.is-active .promo-choice-copy strong {
  color: #24170d;
}

.promo-choice.is-active .promo-choice-copy small {
  color: rgba(36, 23, 13, 0.68);
}

.promo-choice-action {
  border-radius: var(--radius-pill);
  padding: 5px 10px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #ffd7a3;
  font-size: 0.72rem;
  font-weight: 800;
  flex-shrink: 0;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
}

.promo-choice.is-active .promo-choice-action {
  color: #24170d;
  border-color: rgba(36, 23, 13, 0.16);
  background: rgba(36, 23, 13, 0.1);
  box-shadow: none;
}

.totals-list {
  border-top: 1px solid var(--border);
  padding-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tot-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.91rem;
  color: var(--ink-soft);
}

.discount-row {
  color: #9be8c7;
  font-weight: 700;
}

.grand-row {
  border-top: 1px dashed var(--border-strong);
  padding-top: 12px;
  font-size: 1.12rem;
  color: var(--primary-dark);
}

.checkout-btn {
  width: 100%;
}

@media (max-width: 880px) {
  .cart-grid {
    grid-template-columns: 1fr;
  }
  .summary-card {
    position: static;
  }
}
</style>
