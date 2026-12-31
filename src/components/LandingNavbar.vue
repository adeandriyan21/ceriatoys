<script setup>
import { ref } from 'vue'
import { useStore } from '../composables/useStore.js'
import ToyArt from './ToyArt.vue'
import GlassLensTabs from './GlassLensTabs.vue'
import WaterDrops from './WaterDrops.vue'

const { state, currentUser, cartCount, navigate, openLogin, logout, showToast, claimPromo } = useStore()
const mobileOpen = ref(false)

const navPages = [
  { value: 'landing-1', label: 'Beranda', icon: 'home' },
  { value: 'landing-2', label: 'Edukasi & Usia', icon: 'edu' },
  { value: 'landing-3', label: 'Kado', icon: 'gift' },
  { value: 'landing-4', label: 'Tentang & Toko', icon: 'store' },
]

function go(viewId) {
  mobileOpen.value = false
  navigate(viewId)
}

function goUserLogin() {
  mobileOpen.value = false
  openLogin('user')
}

async function copyTopPromo() {
  const code = state.settings.promoCode
  if (!code) return
  try {
    await navigator.clipboard?.writeText(code)
  } catch {
  }
  if (currentUser.value) claimPromo(code)
  showToast(`Kode promo "${code}" disalin!`, 'success')
}
</script>

<template>
  <div class="nav-wrapper">
    <div v-if="state.settings.bannerText && currentUser" class="promo-strip">
      <div class="container strip-inner">
        <span class="strip-text">{{ state.settings.bannerText }}</span>
        <button
          v-if="state.settings.promoCode"
          type="button"
          class="strip-code"
          @click="copyTopPromo"
        >
          <span>{{ state.settings.promoCode }}</span>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </button>
      </div>
    </div>

    <header class="landing-navbar">
      <div class="container nav-inner water-surface">
        <WaterDrops :count="13" :seed="7" />
        <button class="brand" @click="go('landing-1')">
          <span class="brand-badge">
            <ToyArt type="rocket" :size="24" />
          </span>
          <span class="brand-text">
            <strong>{{ state.settings.storeName }}</strong>
            <small>Curated Play Atelier</small>
          </span>
        </button>

        <GlassLensTabs
          class="nav-lens"
          :items="navPages"
          :model-value="state.currentView"
          aria-label="Navigasi Utama"
          variant="bar"
          lens="frosted"
          @update:model-value="go"
        />

        <div class="nav-actions">
          <template v-if="currentUser">
            <button class="btn btn-outline btn-sm cart-quick" @click="go('cart')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              <span v-if="cartCount > 0" class="mini-count tabular-nums">{{ cartCount }}</span>
            </button>
            <button class="btn btn-dark btn-sm" @click="go('products')">
              Area Toko
            </button>
            <button class="btn btn-ghost btn-sm" @click="logout">
              Keluar
            </button>
          </template>
          <template v-else>
            <button class="btn btn-primary btn-sm" @click="goUserLogin()">
              <span>Masuk</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </template>

          <button
            class="menu-toggle"
            aria-label="Toggle Menu"
            @click="mobileOpen = !mobileOpen"
          >
            <svg v-if="!mobileOpen" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
            <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="6" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      <div class="mobile-dock">
        <GlassLensTabs
          :items="navPages"
          :model-value="state.currentView"
          aria-label="Navigasi Utama Seluler"
          variant="dock"
          lens="liquid"
          @update:model-value="go"
        />
      </div>

      <div v-if="mobileOpen" class="mobile-drawer water-surface">
        <WaterDrops variant="panel" :count="9" :seed="11" />
        <div class="container mobile-links">
          <button
            v-for="item in navPages"
            :key="item.value"
            class="mobile-item"
            :class="{ active: state.currentView === item.value }"
            @click="go(item.value)"
          >
            <span>{{ item.label }}</span>
            <span>&rarr;</span>
          </button>
          <button
            v-if="!currentUser"
            class="btn btn-primary"
            @click="goUserLogin()"
          >
            Masuk Pelanggan
          </button>
          <button
            v-else
            class="btn btn-dark"
            @click="go('products')"
          >
            Masuk Area Toko ({{ currentUser.name }})
          </button>
        </div>
      </div>
    </header>
  </div>
</template>

<style scoped>
.nav-wrapper {
  position: sticky;
  top: 0;
  z-index: 40;
  padding-top: 14px;
}

.promo-strip {
  width: fit-content;
  max-width: calc(100% - 32px);
  margin: 0 auto 10px;
  padding: 6px 18px;
  border-radius: 999px;
  background: linear-gradient(120deg, rgba(255, 196, 136, 0.16) 0%, rgba(196, 156, 226, 0.1) 100%);
  -webkit-backdrop-filter: blur(22px) saturate(150%);
  backdrop-filter: blur(22px) saturate(150%);
  border: 1px solid rgba(255, 214, 168, 0.24);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 14px 30px -18px rgba(0, 0, 0, 0.5);
  color: #ffedd6;
  font-size: 0.76rem;
}

.strip-inner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
  text-align: center;
  padding: 0;
}

.strip-text {
  font-weight: 500;
  letter-spacing: 0.01em;
  color: #ffe9cf;
}

.strip-code {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid rgba(255, 224, 186, 0.45);
  background: rgba(255, 224, 186, 0.14);
  color: #fff1dd;
  font-family: var(--font-mono);
  font-size: 0.71rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  transition: background 0.18s ease, border-color 0.18s ease;
}

.strip-code:hover {
  background: rgba(255, 224, 186, 0.26);
  border-color: rgba(255, 224, 186, 0.7);
}

.landing-navbar {
  background: transparent;
  border: none;
  padding: 0 0 4px;
}

.nav-inner {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 8px 10px 8px 18px;
  border-radius: 999px;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.16) 0%,
    rgba(255, 255, 255, 0.065) 36%,
    rgba(255, 255, 255, 0.035) 64%,
    rgba(255, 255, 255, 0.09) 100%
  );
  -webkit-backdrop-filter: blur(30px) saturate(165%) brightness(1.04);
  backdrop-filter: blur(30px) saturate(165%) brightness(1.04);
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow:
    0 24px 48px -24px rgba(0, 0, 0, 0.6),
    0 8px 20px -12px rgba(0, 0, 0, 0.34),
    inset 0 1px 0 rgba(255, 255, 255, 0.34),
    inset 0 -1px 0 rgba(255, 255, 255, 0.06);
}

.brand {
  display: flex;
  align-items: center;
  gap: 11px;
  background: none;
  border: none;
  padding: 0;
  text-align: left;
  color: var(--ink);
}

.brand-badge {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 25%, rgba(255, 226, 186, 0.35), rgba(255, 255, 255, 0.08) 60%),
    rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.24);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 8px 18px -10px rgba(0, 0, 0, 0.6);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  transition: border-color 0.2s ease, transform 0.25s var(--ease-out);
}

.brand:hover .brand-badge {
  border-color: rgba(255, 255, 255, 0.45);
  transform: rotate(-6deg) scale(1.04);
}

.brand-text strong {
  display: block;
  font-family: var(--font-display);
  font-size: 1.14rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #fffaf3;
  line-height: 1.05;
}

.brand-text small {
  display: block;
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: rgba(255, 226, 190, 0.8);
  margin-top: 2px;
}

.nav-lens {
  flex: 0 1 auto;
  min-width: 0;
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cart-quick {
  padding: 9px 13px;
}

.mini-count {
  background: linear-gradient(180deg, #ffd596 0%, #f0a555 100%);
  color: #2c1707;
  font-size: 0.69rem;
  font-weight: 800;
  padding: 1px 7px;
  border-radius: 999px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5);
}

.menu-toggle {
  display: none;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.08);
  color: var(--ink);
  place-items: center;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
}

.mobile-dock {
  display: none;
}

.mobile-drawer {
  margin-top: 10px;
  border: 1px solid rgba(255, 255, 255, 0.17);
  border-radius: 26px;
  background: var(--glass-fill-strong);
  -webkit-backdrop-filter: blur(40px) saturate(170%);
  backdrop-filter: blur(40px) saturate(170%);
  box-shadow: var(--glass-shadow);
  padding: 14px 0 18px;
}

.mobile-links {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mobile-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.06);
  font-weight: 600;
  font-size: 0.9rem;
  color: var(--ink);
}

.mobile-item.active {
  border-color: rgba(255, 255, 255, 0.6);
  background: linear-gradient(180deg, #ffffff 0%, #f1e7da 100%);
  color: #24170d;
  font-weight: 700;
}

@media (max-width: 980px) {
  .nav-lens {
    display: none;
  }
  .menu-toggle {
    display: grid;
  }
  .mobile-dock {
    display: flex;
    justify-content: center;
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(14px + env(safe-area-inset-bottom, 0px));
    z-index: 45;
    padding: 0 14px;
    pointer-events: none;
  }
  .mobile-dock :deep(.lens-tabs) {
    width: min(100%, 430px);
    pointer-events: auto;
  }
}

@media (max-width: 560px) {
  .nav-wrapper {
    padding-top: 10px;
  }
  .nav-inner {
    padding: 7px 8px 7px 12px;
  }
  .brand-text small {
    display: none;
  }
}
</style>