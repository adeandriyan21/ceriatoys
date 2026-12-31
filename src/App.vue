<script setup>
import { computed } from 'vue'
import { useStore } from './composables/useStore.js'
import LandingNavbar from './components/LandingNavbar.vue'
import LandingFooter from './components/LandingFooter.vue'
import LandingPage1 from './components/LandingPage1.vue'
import LandingPage2 from './components/LandingPage2.vue'
import LandingPage3 from './components/LandingPage3.vue'
import LandingPage4 from './components/LandingPage4.vue'
import LoginPage from './components/LoginPage.vue'
import RegisterPage from './components/RegisterPage.vue'
import AppNavbar from './components/AppNavbar.vue'
import DashboardPage from './components/DashboardPage.vue'
import ProductPage from './components/ProductPage.vue'
import CartPage from './components/CartPage.vue'
import HistoryPage from './components/HistoryPage.vue'
import ProfilePage from './components/ProfilePage.vue'
import PromoPage from './components/PromoPage.vue'

const { state, toasts, currentUser, dismissToast } = useStore()

const isLoggedIn = computed(() => !!currentUser.value)
const isAdminRole = computed(() => {
  const r = currentUser.value?.role
  return r === 'admin' || r === 'operator'
})

const landingComponents = {
  'landing-1': LandingPage1,
  'landing-2': LandingPage2,
  'landing-3': LandingPage3,
  'landing-4': LandingPage4,
}

const activeComponent = computed(() => {
  if (!isLoggedIn.value) {
    if (state.currentView === 'login') return LoginPage
    if (state.currentView === 'register') return RegisterPage
    return landingComponents[state.currentView] || LandingPage1
  }
  if (isAdminRole.value) {
    return state.currentView === 'profile' ? ProfilePage : DashboardPage
  }

  // user
  switch (state.currentView) {
    case 'cart': return CartPage
    case 'history': return HistoryPage
    case 'profile': return ProfilePage
    case 'promo': return PromoPage
    case 'products':
    default: return ProductPage
  }
})

const showAppNavbar = computed(() => isLoggedIn.value)
const showLandingChrome = computed(
  () => !isLoggedIn.value && String(state.currentView).startsWith('landing-')
)
</script>

<template>
  <div class="app-shell" :class="{ 'app-shell--landing': showLandingChrome }">
    <div v-if="showLandingChrome" class="landing-ambience" aria-hidden="true" />
    <LandingNavbar v-if="showLandingChrome" />
    <AppNavbar v-else-if="showAppNavbar" />

    <main class="app-main">
      <Transition name="page-fade" mode="out-in">
        <component :is="activeComponent" :key="(currentUser?.id || 'guest') + ':' + state.currentView" />
      </Transition>
    </main>

    <LandingFooter v-if="showLandingChrome" />

    <div class="toast-stack" aria-live="polite">
      <TransitionGroup name="toast-slide">
        <div
          v-for="t in toasts"
          :key="t.id"
          class="toast-item"
          :class="'toast-' + t.type"
          @click="dismissToast(t.id)"
        >
          <span class="toast-dot" />
          <span class="toast-msg">{{ t.message }}</span>
          <button type="button" aria-label="Tutup">&times;</button>
        </div>
      </TransitionGroup>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* Landing pages get their own calmer, warmer dusk palette: softer amber bloom,
   dusty rose and a hint of jade/violet so the glass has richer tones to bend. */
.app-shell--landing {
  --ink-soft: rgba(252, 246, 238, 0.9);
  --ink-muted: rgba(248, 236, 223, 0.76);
  --ink-faint: rgba(248, 236, 223, 0.54);
  --glass-fill: linear-gradient(
    140deg,
    rgba(255, 255, 255, 0.2) 0%,
    rgba(255, 255, 255, 0.085) 36%,
    rgba(255, 255, 255, 0.05) 64%,
    rgba(255, 255, 255, 0.11) 100%
  );
  --glass-border: rgba(255, 255, 255, 0.19);
  position: relative;
  isolation: isolate;
}

.landing-ambience {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-color: #100c0d;
  background-image:
    radial-gradient(1100px 760px at 84% -10%, rgba(255, 184, 120, 0.36) 0%, rgba(196, 114, 86, 0.17) 36%, transparent 66%),
    radial-gradient(940px 720px at -8% 12%, rgba(196, 122, 140, 0.24) 0%, rgba(124, 74, 102, 0.11) 40%, transparent 66%),
    radial-gradient(900px 720px at 88% 88%, rgba(120, 164, 152, 0.18) 0%, transparent 62%),
    radial-gradient(860px 700px at 8% 84%, rgba(152, 128, 204, 0.16) 0%, transparent 62%),
    linear-gradient(180deg, #211718 0%, #171213 44%, #100c0d 100%);
}

.app-main {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.toast-stack {
  position: fixed;
  right: 22px;
  bottom: 22px;
  z-index: 80;
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 380px;
}

.toast-item {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 14px 18px;
  border-radius: 22px;
  background: linear-gradient(150deg, rgba(72, 52, 38, 0.72) 0%, rgba(26, 19, 15, 0.88) 100%);
  -webkit-backdrop-filter: blur(28px) saturate(170%);
  backdrop-filter: blur(28px) saturate(170%);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #fffaf3;
  font-size: 0.86rem;
  font-weight: 600;
  box-shadow:
    0 24px 50px -22px rgba(0, 0, 0, 0.78),
    inset 0 1px 0 rgba(255, 255, 255, 0.26);
  cursor: pointer;
}

.toast-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  background: #60a5fa;
}

.toast-success .toast-dot {
  background: #34d399;
}

.toast-error .toast-dot {
  background: #fb7185;
}

.toast-msg {
  flex: 1;
  line-height: 1.4;
}

.toast-item button {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 50%;
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  color: rgba(255, 255, 255, 0.8);
  font-size: 1rem;
  line-height: 1;
  padding: 0;
  flex-shrink: 0;
}

.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.25s var(--ease-out);
}

.toast-slide-enter-from {
  opacity: 0;
  transform: translateY(12px) scale(0.96);
}

.toast-slide-leave-to {
  opacity: 0;
  transform: translateX(20px);
}
</style>
