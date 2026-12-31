<script setup>
import { useStore } from '../composables/useStore.js'
import ToyArt from './ToyArt.vue'

const { state, currentUser, navigate, openLogin } = useStore()
</script>

<template>
  <footer class="landing-footer">
    <div class="footer-glow" />
    <div class="container footer-grid">
      <div class="footer-brand">
        <div class="brand-row">
          <div class="footer-logo-box">
            <ToyArt type="blocks" :size="28" />
          </div>
          <div>
            <h3>{{ state.settings.storeName }}</h3>
            <small>Curated Play Atelier &bull; Berstandar SNI</small>
          </div>
        </div>
        <p v-if="currentUser">
          {{ state.settings.bannerText }}
        </p>
        <div class="promo-tag" v-if="state.settings.promoCode && currentUser">
          <span>Kupon Aktif:</span>
          <strong>{{ state.settings.promoCode }}</strong>
          <span>&bull; Diskon {{ state.settings.promoCodePercent }}%</span>
        </div>
      </div>

      <div class="footer-col">
        <h4>Jelajahi</h4>
        <button @click="navigate('landing-1')">Beranda &amp; Koleksi</button>
        <button @click="navigate('landing-2')">Edukasi &amp; Tahap Usia</button>
        <button @click="navigate('landing-3')">Paket Kado</button>
        <button @click="navigate('landing-4')">Tentang Kami &amp; Cabang</button>
      </div>

      <div class="footer-col">
        <h4>Akses Portal</h4>
        <button @click="openLogin('user')">Masuk Akun Pelanggan</button>
        <button @click="navigate(currentUser ? 'products' : 'login')">
          Katalog Produk Mainan
        </button>
        <button @click="navigate(currentUser ? 'cart' : 'login')">
          Keranjang &amp; Checkout
        </button>
        <button @click="navigate(currentUser ? 'history' : 'login')">
          Riwayat &amp; Pesanan
        </button>
      </div>
    </div>

    <div class="container footer-bottom">
      <span>&copy; 2026 {{ state.settings.storeName }}. Kurasi Mainan &amp; Gaya Hidup Keluarga.</span>
      <div class="footer-bottom-right">
        <div class="footer-certs">
          <span>SNI Certified</span>
          <span>BPA-Free</span>
          <span>EN-71 Standard</span>
        </div>
        <button
          type="button"
          class="footer-stealth-access"
          aria-label="Akses"
          @click="openLogin('staff')"
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="8" />
            <circle cx="12" cy="12" r="2.5" />
          </svg>
        </button>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.landing-footer {
  position: relative;
  margin-top: auto;
  background: linear-gradient(180deg, rgba(24, 17, 17, 0.55) 0%, rgba(11, 8, 9, 0.9) 100%);
  -webkit-backdrop-filter: blur(24px) saturate(150%);
  backdrop-filter: blur(24px) saturate(150%);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  color: #f6eee4;
  padding: 64px 0 32px;
  overflow: hidden;
}

.footer-glow {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 720px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255, 218, 170, 0.55), rgba(206, 160, 230, 0.45), transparent);
  box-shadow: 0 0 22px rgba(250, 190, 130, 0.35);
}

.footer-grid {
  display: grid;
  grid-template-columns: 1.55fr 1fr 1fr;
  gap: 36px;
  padding-bottom: 36px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-bottom: 14px;
}

.footer-logo-box {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  display: grid;
  place-items: center;
}

.footer-logo-box {
  background: radial-gradient(circle at 30% 25%, rgba(255, 226, 186, 0.32), rgba(255, 255, 255, 0.07) 62%);
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 50%;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.brand-row h3 {
  font-family: var(--font-display);
  color: #fffaf3;
  font-size: 1.36rem;
  font-weight: 800;
  letter-spacing: -0.03em;
}

.brand-row small {
  color: rgba(255, 226, 192, 0.74);
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  display: block;
}

.footer-brand p {
  font-size: 0.87rem;
  color: rgba(252, 242, 230, 0.76);
  max-width: 390px;
  line-height: 1.68;
}

.promo-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 16px;
  padding: 6px 14px;
  border-radius: var(--radius-pill);
  background: rgba(244, 178, 101, 0.13);
  border: 1px solid rgba(244, 178, 101, 0.3);
  color: #ffe3bd;
  font-size: 0.78rem;
}

.promo-tag strong {
  font-family: var(--font-mono);
  color: #fffaf3;
  letter-spacing: 0.05em;
}

.footer-col {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 11px;
}

.footer-col h4 {
  color: #ffe3bd;
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  margin-bottom: 4px;
}

.footer-col button {
  background: none;
  border: none;
  padding: 0;
  color: rgba(252, 242, 230, 0.78);
  font-size: 0.85rem;
  text-align: left;
  transition: color 0.18s ease, transform 0.18s ease;
}

.footer-col button:hover {
  color: #fffaf3;
  transform: translateX(3px);
}

.footer-bottom {
  padding-top: 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 0.78rem;
  color: rgba(252, 242, 230, 0.6);
}

.footer-bottom-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 12px 18px;
}

.footer-certs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.footer-certs span {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.055);
  border: 1px solid rgba(255, 255, 255, 0.11);
  color: #eae3da;
  font-size: 0.71rem;
  font-weight: 500;
}

.footer-stealth-access {
  width: 20px;
  height: 20px;
  padding: 0;
  display: inline-grid;
  place-items: center;
  border: none;
  background: transparent;
  color: #6f6a66;
  opacity: 0.35;
  cursor: pointer;
  transition: opacity 0.2s ease, color 0.2s ease;
}

.footer-stealth-access:hover,
.footer-stealth-access:focus-visible {
  opacity: 0.75;
  color: #a8a29e;
  outline: none;
}

@media (max-width: 820px) {
  .footer-grid {
    grid-template-columns: 1fr;
    gap: 28px;
  }
  .footer-bottom-right {
    justify-content: flex-start;
  }
}

@media (max-width: 980px) {
  .landing-footer {
    padding-bottom: calc(108px + env(safe-area-inset-bottom, 0px));
  }
}
</style>
