<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useStore, formatRupiah, fileToPaymentProof } from '../composables/useStore.js'
import PaymentIcon from './PaymentIcon.vue'

const props = defineProps({
  order: { type: Object, default: null },
})

const emit = defineEmits(['close', 'paid'])

const {
  activePaymentMethods,
  confirmOrderPayment,
  updateOrderPaymentMethod,
} = useStore()

const methodCode = ref('')
const proof = ref('')
const proofBusy = ref(false)
const busy = ref(false)
const error = ref('')

const selectedMethod = computed(
  () => activePaymentMethods.value.find((method) => method.code === methodCode.value) || null
)
const isCash = computed(() => selectedMethod.value?.icon === 'cash')
const originalMethodInactive = computed(() => {
  const code = String(props.order?.paymentMethod || '').trim()
  if (!code) return false
  return !activePaymentMethods.value.some((method) => method.code === code)
})

watch(
  () => props.order,
  (order) => {
    if (!order) return
    const methods = activePaymentMethods.value
    const current = methods.find((method) => method.code === order.paymentMethod)
    methodCode.value = current?.code || methods[0]?.code || ''
    proof.value = order.paymentProof || ''
    error.value = ''
    busy.value = false
    proofBusy.value = false
  },
  { immediate: true }
)

function close() {
  if (busy.value) return
  emit('close')
}

function chooseMethod(method) {
  if (!method || busy.value || method.code === methodCode.value) return
  const result = updateOrderPaymentMethod(props.order?.id, method.code, { silent: true })
  if (!result.ok) {
    error.value = result.message || 'Metode pembayaran tidak bisa diubah.'
    return
  }
  methodCode.value = method.code
  error.value = ''
}

async function handleProofUpload(event) {
  const input = event?.target
  const file = input?.files?.[0]
  if (!file) return
  error.value = ''
  proofBusy.value = true
  try {
    proof.value = await fileToPaymentProof(file)
  } catch (err) {
    error.value = err?.message || 'Gagal memproses bukti pembayaran.'
  } finally {
    proofBusy.value = false
    if (input) input.value = ''
  }
}

function removeProof() {
  proof.value = ''
  error.value = ''
}

function submitPayment() {
  if (busy.value || !props.order) return
  if (!selectedMethod.value) {
    error.value = 'Pilih metode pembayaran terlebih dahulu.'
    return
  }
  busy.value = true
  const result = confirmOrderPayment(props.order.id, {
    paymentMethod: selectedMethod.value.code,
    proof: isCash.value ? undefined : proof.value,
  })
  busy.value = false
  if (!result.ok) {
    error.value = result.message || 'Pembayaran gagal dikonfirmasi.'
    return
  }
  emit('paid', result.order)
  emit('close')
}

function onKeydown(event) {
  if (event.key === 'Escape' && props.order) close()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="pay-pop">
      <div
        v-if="order"
        class="pay-modal-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Pembayaran pesanan"
        @click.self="close"
      >
        <div class="pay-modal">
          <header class="pay-modal-head">
            <div class="pay-modal-head-copy">
              <span class="pay-modal-badge">
                <PaymentIcon type="qris" :size="13" />
                Pembayaran
              </span>
              <h3>Bayar Pesanan</h3>
              <small>{{ order.id }} &bull; {{ order.customerName }}</small>
            </div>
            <button type="button" class="pay-modal-close" aria-label="Tutup" @click="close">
              &times;
            </button>
          </header>

          <div class="pay-modal-body">
            <div class="pay-summary">
              <div>
                <span>Total tagihan</span>
                <strong class="tabular-nums">{{ formatRupiah(order.total) }}</strong>
              </div>
              <div class="pay-summary-meta">
                <span class="pay-status-pill">Menunggu Pembayaran</span>
                <small>{{ order.createdAt }}</small>
              </div>
            </div>

            <div class="pay-step">
              <span class="pay-step-label">1. Pilih metode pembayaran</span>
              <div class="pay-method-grid" role="radiogroup" aria-label="Metode pembayaran">
                <button
                  v-for="method in activePaymentMethods"
                  :key="method.id"
                  type="button"
                  role="radio"
                  class="pay-method-option"
                  :class="['pay-' + method.icon, { 'is-active': methodCode === method.code }]"
                  :aria-checked="methodCode === method.code"
                  @click="chooseMethod(method)"
                >
                  <span class="pay-method-icon" aria-hidden="true">
                    <PaymentIcon :type="method.icon" :size="18" />
                  </span>
                  <span class="pay-method-copy">
                    <strong>{{ method.name }}</strong>
                    <small>
                      {{
                        method.description ||
                        (method.icon === 'qris' ? 'Scan & bayar' : 'Pilih metode ini')
                      }}
                    </small>
                  </span>
                  <span class="pay-method-check" aria-hidden="true">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                </button>
              </div>
              <small v-if="!activePaymentMethods.length" class="pay-error">
                Belum ada metode pembayaran aktif. Hubungi Owner toko.
              </small>
              <small v-else-if="originalMethodInactive" class="pay-warning">
                Metode pembayaran sebelumnya tidak aktif lagi. Pilih metode yang tersedia.
              </small>
            </div>

            <div v-if="selectedMethod" class="pay-step">
              <span class="pay-step-label">2. Selesaikan pembayaran</span>
              <div class="pay-instructions" :class="'pay-' + selectedMethod.icon">
                <template v-if="selectedMethod.icon === 'qris'">
                  <div v-if="selectedMethod.qrisImage" class="pay-qris-card">
                    <img :src="selectedMethod.qrisImage" alt="Kode QRIS toko" />
                  </div>
                  <p v-else class="pay-warning">
                    Foto QRIS belum diatur Owner. Silakan pilih metode lain atau hubungi toko.
                  </p>
                  <div class="pay-amount-line">
                    <span>Nominal QRIS</span>
                    <strong class="tabular-nums">{{ formatRupiah(order.total) }}</strong>
                  </div>
                  <small class="pay-instr-hint">
                    Pindai kode QRIS memakai aplikasi bank atau e-wallet, bayar sesuai nominal,
                    lalu konfirmasi di bawah.
                  </small>
                </template>
                <template v-else>
                  <div class="pay-instr-head">
                    <span class="pay-instr-icon" aria-hidden="true">
                      <PaymentIcon :type="selectedMethod.icon" :size="18" />
                    </span>
                    <div>
                      <strong>{{ selectedMethod.name }}</strong>
                      <small>
                        {{ selectedMethod.description || 'Ikuti instruksi pembayaran berikut.' }}
                      </small>
                    </div>
                  </div>
                  <div class="pay-amount-line">
                    <span>Total tagihan</span>
                    <strong class="tabular-nums">{{ formatRupiah(order.total) }}</strong>
                  </div>
                  <small class="pay-instr-hint">
                    <template v-if="isCash">
                      Bayar tunai di kasir toko atau saat pesanan diantar. Setelah pembayaran
                      diterima, tekan tombol konfirmasi agar pesanan diproses.
                    </template>
                    <template v-else>
                      Lakukan pembayaran sesuai metode ini, lalu konfirmasi agar pesanan
                      diproses.
                    </template>
                  </small>
                </template>
              </div>
            </div>

            <div v-if="selectedMethod && !isCash" class="pay-step">
              <span class="pay-step-label">
                3. Bukti pembayaran <em>(opsional)</em>
              </span>
              <div class="pay-proof">
                <div v-if="proof" class="pay-proof-preview">
                  <img :src="proof" alt="Pratinjau bukti pembayaran" />
                  <button
                    type="button"
                    class="pay-proof-remove"
                    aria-label="Hapus bukti pembayaran"
                    @click="removeProof"
                  >
                    &times;
                  </button>
                </div>
                <label v-else class="pay-proof-upload" :class="{ 'is-busy': proofBusy }">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    :disabled="proofBusy"
                    @change="handleProofUpload"
                  />
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <strong>{{ proofBusy ? 'Memproses...' : 'Unggah bukti bayar' }}</strong>
                  <small>JPG, PNG, WebP &middot; maks 5 MB</small>
                </label>
                <small class="pay-proof-hint">
                  Bukti membantu Owner memverifikasi pembayaranmu.
                </small>
              </div>
            </div>

            <p v-if="error" class="pay-error">{{ error }}</p>
            <p class="pay-note">
              <span aria-hidden="true">&#8505;</span>
              Pesanan otomatis diproses setelah pembayaran dikonfirmasi.
            </p>
          </div>

          <footer class="pay-modal-foot">
            <button type="button" class="btn btn-outline" :disabled="busy" @click="close">
              Nanti Saja
            </button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="busy || !selectedMethod"
              @click="submitPayment"
            >
              {{ busy ? 'Memproses...' : isCash ? 'Konfirmasi Bayar di Toko' : 'Saya Sudah Bayar' }}
            </button>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.pay-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 95;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 28px 16px;
  overflow-y: auto;
  background: rgba(6, 4, 3, 0.58);
  -webkit-backdrop-filter: blur(18px) saturate(130%);
  backdrop-filter: blur(18px) saturate(130%);
}

.pay-modal {
  width: 100%;
  max-width: 560px;
  margin: auto;
  background: linear-gradient(155deg, rgba(72, 52, 38, 0.7) 0%, rgba(32, 23, 18, 0.86) 48%, rgba(14, 10, 8, 0.94) 100%);
  -webkit-backdrop-filter: blur(44px) saturate(175%);
  backdrop-filter: blur(44px) saturate(175%);
  border: 1px solid rgba(255, 255, 255, 0.19);
  border-radius: 30px;
  box-shadow:
    0 60px 120px -36px rgba(0, 0, 0, 0.82),
    0 24px 48px -22px rgba(0, 0, 0, 0.6),
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    inset 0 -1px 0 rgba(255, 255, 255, 0.05);
  overflow: hidden;
}

.pay-modal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 20px 22px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  background:
    radial-gradient(circle at 92% 10%, rgba(208, 188, 255, 0.24), transparent 48%),
    linear-gradient(135deg, rgba(208, 188, 255, 0.16) 0%, rgba(244, 178, 101, 0.12) 60%, rgba(255, 255, 255, 0.04) 100%);
}

.pay-modal-head-copy {
  min-width: 0;
}

.pay-modal-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  border-radius: 999px;
  background: rgba(167, 139, 250, 0.24);
  border: 1px solid rgba(208, 188, 255, 0.42);
  color: #ebe2ff;
  font-size: 0.64rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.pay-modal-head h3 {
  margin: 8px 0 2px;
  font-size: 1.35rem;
  color: #fffaf3;
}

.pay-modal-head small {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--ink-muted);
}

.pay-modal-close {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.09);
  color: var(--ink-soft);
  font-size: 1.25rem;
  line-height: 1;
  flex-shrink: 0;
  cursor: pointer;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
  transition: background 0.16s var(--ease-out), color 0.16s var(--ease-out);
}

.pay-modal-close:hover {
  background: linear-gradient(180deg, #ffffff 0%, #f1e7da 100%);
  color: #24170d;
}

.pay-modal-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px 22px;
}

.pay-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  padding: 15px 17px;
  border-radius: 20px;
  border: 1px solid rgba(208, 188, 255, 0.26);
  background: linear-gradient(135deg, rgba(208, 188, 255, 0.16) 0%, rgba(255, 255, 255, 0.06) 60%, rgba(255, 255, 255, 0.035) 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);
}

.pay-summary > div:first-child {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.pay-summary span {
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--ink-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.pay-summary strong {
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #e6d8ff;
  line-height: 1.2;
}

.pay-summary-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
}

.pay-summary-meta small {
  font-size: 0.7rem;
  color: var(--ink-muted);
}

.pay-status-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 196, 130, 0.16);
  color: #ffd9ae !important;
  border: 1px solid rgba(255, 196, 130, 0.34);
  font-size: 0.66rem !important;
  letter-spacing: 0.03em !important;
  text-transform: none !important;
}

.pay-step {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pay-step-label {
  font-size: 0.76rem;
  font-weight: 800;
  color: var(--ink);
}

.pay-step-label em {
  font-style: normal;
  font-weight: 600;
  color: var(--ink-muted);
}

.pay-method-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(156px, 1fr));
  gap: 8px;
}

.pay-method-option {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 8px 10px;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.13);
  background: rgba(255, 255, 255, 0.055);
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1);
  transition:
    transform 0.16s var(--ease-out),
    border-color 0.16s var(--ease-out),
    background 0.16s var(--ease-out),
    box-shadow 0.16s var(--ease-out);
}

.pay-method-option:hover {
  transform: translateY(-1px);
  border-color: rgba(255, 255, 255, 0.32);
  background: rgba(255, 255, 255, 0.09);
}

.pay-method-option.is-active {
  border-color: rgba(244, 178, 101, 0.68);
  background: linear-gradient(135deg, rgba(244, 178, 101, 0.22) 0%, rgba(255, 255, 255, 0.08) 100%);
  box-shadow: 0 0 26px -12px rgba(244, 170, 96, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.pay-method-icon {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: var(--ink-soft);
}

.pay-method-option.pay-cash .pay-method-icon {
  background: rgba(52, 211, 153, 0.16);
  color: #8ef0c8;
  border-color: rgba(52, 211, 153, 0.28);
}

.pay-method-option.pay-qris .pay-method-icon {
  background: rgba(167, 139, 250, 0.2);
  color: #dccdff;
  border-color: rgba(196, 178, 255, 0.3);
}

.pay-method-option.pay-transfer .pay-method-icon {
  background: rgba(96, 165, 250, 0.18);
  color: #bcd9ff;
  border-color: rgba(147, 197, 253, 0.28);
}

.pay-method-option.pay-card .pay-method-icon {
  background: rgba(251, 146, 60, 0.18);
  color: #ffd2a3;
  border-color: rgba(253, 186, 116, 0.3);
}

.pay-method-option.pay-ewallet .pay-method-icon {
  background: rgba(244, 114, 182, 0.18);
  color: #ffc4de;
  border-color: rgba(249, 168, 212, 0.3);
}

.pay-method-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}

.pay-method-copy strong {
  font-size: 0.78rem;
  line-height: 1.3;
  color: var(--ink);
}

.pay-method-copy small {
  font-size: 0.66rem;
  color: var(--ink-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pay-method-check {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.08);
  color: transparent;
  border: 1px solid rgba(255, 255, 255, 0.22);
}

.pay-method-option.is-active .pay-method-check {
  background: linear-gradient(180deg, #ffd596 0%, #f0a555 100%);
  border-color: rgba(255, 232, 200, 0.7);
  color: #2c1707;
}

.pay-instructions {
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 15px;
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(12, 8, 7, 0.24);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.pay-instructions.pay-qris {
  border-color: rgba(208, 188, 255, 0.26);
  background: linear-gradient(135deg, rgba(208, 188, 255, 0.14) 0%, rgba(255, 255, 255, 0.055) 55%, rgba(255, 255, 255, 0.03) 100%);
}

.pay-instr-head {
  display: flex;
  align-items: flex-start;
  gap: 9px;
}

.pay-instr-icon {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.09);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: var(--ink-soft);
}

.pay-instr-head > div {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.pay-instr-head strong {
  font-size: 0.84rem;
  color: var(--ink);
}

.pay-instr-head small {
  font-size: 0.72rem;
  color: var(--ink-muted);
  line-height: 1.45;
}

.pay-qris-card {
  align-self: center;
  width: 100%;
  max-width: 230px;
  padding: 8px;
  border-radius: 18px;
  background: #fff;
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 16px 36px -16px rgba(0, 0, 0, 0.65), 0 0 34px -14px rgba(208, 188, 255, 0.55);
}

.pay-qris-card img {
  width: 100%;
  height: auto;
  display: block;
  border-radius: 10px;
}

.pay-amount-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px dashed rgba(255, 255, 255, 0.22);
}

.pay-amount-line span {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--ink-muted);
}

.pay-amount-line strong {
  font-family: var(--font-display);
  font-size: 1.08rem;
  font-weight: 700;
  color: var(--ink);
}

.pay-instructions.pay-qris .pay-amount-line strong {
  color: #e2d3ff;
}

.pay-instr-hint {
  font-size: 0.72rem;
  color: var(--ink-muted);
  line-height: 1.5;
}

.pay-warning {
  margin: 0;
  font-size: 0.72rem;
  font-weight: 700;
  color: #ffd9ae;
  background: rgba(255, 196, 130, 0.13);
  border: 1px dashed rgba(255, 196, 130, 0.34);
  border-radius: 14px;
  padding: 8px 11px;
  line-height: 1.4;
}

.pay-proof {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 12px;
  border-radius: 18px;
  border: 1px dashed rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.05);
}

.pay-proof-preview {
  position: relative;
  width: 108px;
  height: 108px;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: #fff;
}

.pay-proof-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.pay-proof-remove {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: none;
  background: rgba(14, 10, 8, 0.78);
  color: #fff;
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
}

.pay-proof-upload {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-width: 150px;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px dashed rgba(208, 188, 255, 0.42);
  background: rgba(208, 188, 255, 0.1);
  color: #e4d7ff;
  text-align: center;
  cursor: pointer;
  overflow: hidden;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
  transition: background 0.18s ease, border-color 0.18s ease;
}

.pay-proof-upload:hover {
  background: rgba(208, 188, 255, 0.18);
  border-color: rgba(224, 210, 255, 0.65);
}

.pay-proof-upload.is-busy {
  opacity: 0.65;
  pointer-events: none;
}

.pay-proof-upload input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.pay-proof-upload strong {
  font-size: 0.76rem;
  font-weight: 800;
}

.pay-proof-upload small {
  font-size: 0.64rem;
  color: var(--ink-muted);
}

.pay-proof-hint {
  font-size: 0.68rem;
  color: var(--ink-muted);
  line-height: 1.4;
  flex: 1;
  min-width: 140px;
}

.pay-error {
  margin: 0;
  font-size: 0.74rem;
  font-weight: 700;
  color: #ffc0b8;
  background: rgba(248, 113, 113, 0.14);
  border: 1px solid rgba(248, 113, 113, 0.34);
  border-radius: 14px;
  padding: 9px 12px;
  line-height: 1.4;
}

.pay-note {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0;
  font-size: 0.7rem;
  color: var(--ink-muted);
  line-height: 1.45;
}

.pay-modal-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 9px;
  padding: 15px 22px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.035);
}

.pay-pop-enter-active,
.pay-pop-leave-active {
  transition: opacity 0.2s var(--ease-out);
}

.pay-pop-enter-active .pay-modal,
.pay-pop-leave-active .pay-modal {
  transition: transform 0.24s var(--ease-out), opacity 0.2s var(--ease-out);
}

.pay-pop-enter-from,
.pay-pop-leave-to {
  opacity: 0;
}

.pay-pop-enter-from .pay-modal,
.pay-pop-leave-to .pay-modal {
  opacity: 0;
  transform: translateY(14px) scale(0.97);
}

@media (max-width: 520px) {
  .pay-modal-overlay {
    padding: 10px;
  }

  .pay-modal {
    border-radius: 24px;
  }

  .pay-modal-head {
    padding: 16px;
  }

  .pay-modal-body {
    padding: 16px;
  }

  .pay-method-grid {
    grid-template-columns: 1fr;
  }

  .pay-modal-foot {
    flex-direction: column-reverse;
    padding: 12px 16px;
  }

  .pay-modal-foot .btn {
    width: 100%;
    justify-content: center;
  }

  .pay-qris-card {
    max-width: 210px;
  }
}
</style>