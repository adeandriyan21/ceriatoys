<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useStore } from '../composables/useStore.js'
import ToyArt from './ToyArt.vue'

const { state, currentUser, navigate, claimPromo, requestApplyPromo, voucherPercent, isVoucherUsed, showToast } =
  useStore()

function normalizeCode(code) {
  return String(code || '').trim().toUpperCase()
}

function localDayNumber(date = new Date()) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)
}

const dayNumber = ref(localDayNumber())
let dayTimer

const activeVouchers = computed(() => {
  const vouchers = Array.isArray(state.vouchers) ? state.vouchers : []
  return vouchers
    .filter((voucher) => voucher.active !== false && normalizeCode(voucher.code))
    .sort((a, b) => normalizeCode(a.code).localeCompare(normalizeCode(b.code)))
})

// Voucher yang masih bisa dipakai (belum pernah digunakan di transaksi mana pun)
const availableVouchers = computed(() =>
  activeVouchers.value.filter((voucher) => !isVoucherUsed(voucher.code))
)

const dailyVoucher = computed(() => {
  if (!availableVouchers.value.length) return null
  return availableVouchers.value[dayNumber.value % availableVouchers.value.length]
})

function isUsed(code) {
  return isVoucherUsed(code)
}

const claimedPromoCodes = computed(() => {
  const claimed = Array.isArray(currentUser.value?.claimedCoupons)
    ? currentUser.value.claimedCoupons
    : []
  return [...new Set(claimed.map((code) => normalizeCode(code)).filter(Boolean))]
})

function isClaimed(code) {
  return claimedPromoCodes.value.includes(normalizeCode(code))
}

onMounted(() => {
  dayNumber.value = localDayNumber()
  dayTimer = window.setInterval(() => {
    dayNumber.value = localDayNumber()
  }, 60000)
})

onUnmounted(() => {
  if (dayTimer) window.clearInterval(dayTimer)
})

function claimVoucher(voucher) {
  const code = normalizeCode(voucher.code)
  if (!code || isClaimed(code)) return
  if (isUsed(code)) {
    showToast(`Voucher ${code} sudah pernah digunakan dan tidak bisa dipakai lagi.`, 'error')
    return
  }

  const result = claimPromo(code)
  if (!result.ok) {
    showToast(result.message || 'Voucher promo tidak dapat diklaim.', 'error')
    return
  }

  showToast(`Voucher ${code} berhasil diklaim.`, 'success')
}

function useVoucher(voucher) {
  const code = normalizeCode(voucher.code)
  if (!code) return
  if (isUsed(code)) {
    showToast(`Voucher ${code} sudah pernah digunakan dan tidak bisa dipakai lagi.`, 'error')
    return
  }

  if (!isClaimed(code)) {
    const result = claimPromo(code)
    if (!result.ok) {
      showToast(result.message || 'Voucher promo tidak dapat diklaim.', 'error')
      return
    }
  }

  requestApplyPromo(code)
}
</script>

<template>
  <div class="container page-wrap promo-page">
    <section class="promo-intro card">
      <div>
        <span class="badge badge-coral">Promo Akun</span>
        <h1>Claim Voucher Promo</h1>
        <p>
          Klaim voucher aktif yang tersedia, lalu pakai kodenya di halaman keranjang
          sebelum checkout. Setiap voucher hanya bisa digunakan <strong>1x</strong>;
          jika sudah dipakai, tidak bisa digunakan lagi untuk transaksi berikutnya.
        </p>
      </div>
      <div class="promo-art">
        <ToyArt type="rocket" :size="92" />
      </div>
    </section>

    <section v-if="dailyVoucher" class="card daily-promo">
      <div class="daily-promo-copy">
        <span class="badge badge-mint">Claim Voucher Harian</span>
        <h2>{{ normalizeCode(dailyVoucher.code) }}</h2>
        <p>
          Diskon {{ voucherPercent(dailyVoucher) }}% &bull;
          {{ dailyVoucher.description || 'Voucher promo CeriaToys' }}
        </p>
        <small>Voucher ini berganti otomatis setiap hari.</small>
      </div>
      <div class="voucher-actions">
        <button
          type="button"
          class="btn btn-outline"
          :disabled="isClaimed(dailyVoucher.code) || isUsed(dailyVoucher.code)"
          @click="claimVoucher(dailyVoucher)"
        >
          {{
            isUsed(dailyVoucher.code)
              ? 'Sudah Dipakai'
              : isClaimed(dailyVoucher.code)
                ? 'Sudah Diklaim'
                : 'Claim Voucher'
          }}
        </button>
        <button
          type="button"
          class="btn btn-primary"
          :disabled="isUsed(dailyVoucher.code)"
          @click="useVoucher(dailyVoucher)"
        >
          {{ isUsed(dailyVoucher.code) ? 'Tidak Tersedia' : 'Gunakan' }}
        </button>
      </div>
    </section>

    <section v-if="activeVouchers.length" class="voucher-grid">
      <article
        v-for="voucher in activeVouchers"
        :key="voucher.id || voucher.code"
        class="card promo-voucher"
        :class="{ 'is-used': isUsed(voucher.code) }"
      >
        <div class="voucher-top">
          <span class="badge badge-mint">Diskon {{ voucherPercent(voucher) }}%</span>
          <span
            class="voucher-state"
            :class="{ claimed: isClaimed(voucher.code) && !isUsed(voucher.code), used: isUsed(voucher.code) }"
          >
            {{
              isUsed(voucher.code)
                ? 'Sudah Dipakai'
                : isClaimed(voucher.code)
                  ? 'Sudah Diklaim'
                  : 'Tersedia'
            }}
          </span>
        </div>

        <strong class="voucher-code">{{ normalizeCode(voucher.code) }}</strong>
        <p class="voucher-description">
          {{ voucher.description || 'Voucher promo CeriaToys' }}
        </p>

        <div class="voucher-actions">
          <button
            type="button"
            class="btn btn-outline"
            :disabled="isClaimed(voucher.code) || isUsed(voucher.code)"
            @click="claimVoucher(voucher)"
          >
            {{
              isUsed(voucher.code)
                ? 'Sudah Dipakai'
                : isClaimed(voucher.code)
                  ? 'Sudah Diklaim'
                  : 'Claim Voucher'
            }}
          </button>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="isUsed(voucher.code)"
            @click="useVoucher(voucher)"
          >
            {{ isUsed(voucher.code) ? 'Tidak Tersedia' : 'Gunakan' }}
          </button>
        </div>
      </article>
    </section>

    <section v-else class="card empty-promo">
      <h2>Belum ada voucher aktif</h2>
      <p>Voucher promo yang sudah dibuat akan tampil di sini ketika aktif.</p>
      <button type="button" class="btn btn-primary" @click="navigate('products')">
        Belanja Mainan
      </button>
    </section>

    <div class="promo-footer-actions">
      <button type="button" class="btn btn-outline" @click="navigate('products')">
        Lanjut Belanja
      </button>
      <button
        type="button"
        class="btn btn-dark"
        :disabled="!claimedPromoCodes.length"
        @click="navigate('cart')"
      >
        Lihat Keranjang
      </button>
    </div>
  </div>
</template>

<style scoped>
.page-wrap {
  padding-top: 30px;
  padding-bottom: 64px;
}

.promo-page {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.promo-intro {
  padding: 30px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.promo-intro h1 {
  margin: 8px 0 8px;
  font-size: clamp(1.7rem, 3vw, 2.25rem);
}

.promo-intro p {
  color: var(--ink-muted);
  max-width: 560px;
  line-height: 1.6;
  margin: 0;
}

.promo-art {
  width: 112px;
  height: 112px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 24%, rgba(255, 232, 200, 0.28), rgba(155, 232, 199, 0.12) 62%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.26), 0 16px 32px -18px rgba(0, 0, 0, 0.65);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.daily-promo {
  padding: 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  border-color: rgba(155, 232, 199, 0.28);
  background: linear-gradient(140deg, rgba(155, 232, 199, 0.14) 0%, rgba(255, 255, 255, 0.06) 50%, rgba(244, 178, 101, 0.1) 100%);
  box-shadow: 0 26px 60px -28px rgba(0, 0, 0, 0.68), 0 0 44px -22px rgba(155, 232, 199, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.22);
}

.daily-promo-copy {
  min-width: 0;
}

.daily-promo-copy .badge {
  margin-bottom: 8px;
}

.daily-promo-copy h2 {
  margin: 0 0 6px;
  font-family: var(--font-mono);
  font-size: 1.25rem;
  letter-spacing: 0.06em;
  color: var(--primary-dark);
}

.daily-promo-copy p {
  color: var(--ink-soft);
  font-size: 0.88rem;
  line-height: 1.5;
  margin: 0 0 4px;
}

.daily-promo-copy small {
  color: var(--ink-muted);
  font-size: 0.72rem;
}

.daily-promo .voucher-actions {
  min-width: 260px;
}

.voucher-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
}

.promo-voucher {
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.promo-voucher.is-used {
  opacity: 0.68;
  filter: saturate(0.72);
  background: var(--surface-soft);
}

.voucher-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.voucher-state {
  color: var(--ink-muted);
  font-size: 0.72rem;
  font-weight: 700;
}

.voucher-state.claimed {
  color: var(--mint);
}

.voucher-state.used {
  color: #ffb3a8;
}

.voucher-code {
  font-family: var(--font-mono);
  font-size: 1.25rem;
  letter-spacing: 0.06em;
  color: var(--primary-dark);
}

.voucher-description {
  color: var(--ink-muted);
  font-size: 0.88rem;
  line-height: 1.55;
  margin: 0;
  flex: 1;
}

.voucher-actions,
.promo-footer-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.voucher-actions .btn,
.promo-footer-actions .btn {
  flex: 1;
}

.voucher-actions .btn:disabled,
.promo-footer-actions .btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.empty-promo {
  padding: 44px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.empty-promo p {
  color: var(--ink-muted);
  margin: 0;
}

.promo-footer-actions {
  justify-content: center;
}

.promo-footer-actions .btn {
  flex: 0 1 220px;
}

@media (max-width: 720px) {
  .promo-intro,
  .daily-promo {
    flex-direction: column;
    align-items: stretch;
  }

  .promo-art {
    display: none;
  }

  .daily-promo .voucher-actions {
    min-width: 0;
    width: 100%;
  }
}
</style>
