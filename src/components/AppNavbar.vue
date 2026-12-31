<script setup>
import { computed } from 'vue'
import { useStore } from '../composables/useStore.js'
import { ROLE_META } from '../data/initialData.js'
import ToyArt from './ToyArt.vue'
import GlassLensTabs from './GlassLensTabs.vue'
import WaterDrops from './WaterDrops.vue'

const { state, currentUser, cartCount, navigate, logout } = useStore()

const isAdminRole = computed(() => {
  const r = currentUser.value?.role
  return r === 'admin' || r === 'operator'
})

const navItems = computed(() => {
  if (isAdminRole.value) {
    return [{ id: 'dashboard', label: 'Dashboard', icon: 'chart' }]
  }
  return [
    { id: 'products', label: 'Produk', icon: 'grid' },
    { id: 'cart', label: 'Keranjang', icon: 'cart' },
    { id: 'history', label: 'Riwayat', icon: 'history' },
  ]
})

const navLensItems = computed(() =>
  navItems.value.map((item) => ({
    value: item.id,
    label: item.label,
    icon: item.icon,
    badge: item.id === 'cart' && cartCount.value > 0 ? cartCount.value : null,
  }))
)

function goHome() {
  navigate(isAdminRole.value ? 'dashboard' : 'products')
}
</script>

<template>
  <header class="app-navbar">
    <div class="container app-nav-inner water-surface">
      <WaterDrops :count="13" :seed="3" />
      <button class="brand" @click="goHome">
        <span class="brand-icon">
          <ToyArt type="blocks" :size="26" />
        </span>
        <span>
          <strong>{{ state.settings.storeName }}</strong>
          <small>{{ isAdminRole ? 'Admin Dashboard' : 'Toko Mainan' }}</small>
        </span>
      </button>

      <GlassLensTabs
        class="app-nav-lens"
        :items="navLensItems"
        :model-value="state.currentView"
        aria-label="Navigasi"
        variant="bar"
        lens="frosted"
        @update:model-value="navigate"
      />

      <div class="user-area" v-if="currentUser">
        <button
          v-if="!isAdminRole"
          type="button"
          class="profile-action-btn icon-only voucher-btn"
          title="Voucher"
          aria-label="Voucher"
          :class="{ active: state.currentView === 'promo' }"
          @click="navigate('promo')"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
            <path d="M9 5v2" /><path d="M9 11v2" /><path d="M9 17v2" />
          </svg>
        </button>

        <div class="user-profile-bar">
          <button type="button" class="profile-main" @click="navigate('profile')" title="Profil saya">
            <span class="avatar-dot" :style="{ background: currentUser.avatarColor }">
              <img v-if="currentUser.avatarImage" :src="currentUser.avatarImage" :alt="currentUser.name" />
              <template v-else>{{ currentUser.name.charAt(0).toUpperCase() }}</template>
            </span>
            <span class="user-chip-text">
              <strong>{{ currentUser.name }}</strong>
              <span class="badge" :class="ROLE_META[currentUser.role]?.badgeClass || 'badge-slate'">
                {{ ROLE_META[currentUser.role]?.shortLabel || currentUser.role }}
              </span>
            </span>
          </button>
        </div>

        <button class="btn btn-outline btn-sm logout-btn" @click="logout">Logout</button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-navbar {
  position: sticky;
  top: 0;
  z-index: 35;
  padding: 14px 0 6px;
  background: transparent;
  border: none;
}

.app-nav-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 8px 10px 8px 18px;
  border-radius: 999px;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.17) 0%,
    rgba(255, 255, 255, 0.07) 36%,
    rgba(255, 255, 255, 0.04) 64%,
    rgba(255, 255, 255, 0.1) 100%
  );
  -webkit-backdrop-filter: blur(28px) saturate(180%) brightness(1.05);
  backdrop-filter: blur(28px) saturate(180%) brightness(1.05);
  border: 1px solid rgba(255, 255, 255, 0.17);
  box-shadow:
    0 24px 48px -24px rgba(0, 0, 0, 0.7),
    0 8px 20px -12px rgba(0, 0, 0, 0.4),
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
  cursor: pointer;
}

.brand-icon {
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
  transition: transform 0.25s var(--ease-out), border-color 0.2s ease;
}

.brand:hover .brand-icon {
  transform: rotate(-6deg) scale(1.04);
  border-color: rgba(255, 255, 255, 0.45);
}

.brand strong {
  display: block;
  font-family: var(--font-display);
  font-size: 1.14rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.05;
  color: #fffaf3;
}

.brand small {
  display: block;
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: rgba(255, 222, 184, 0.72);
  margin-top: 2px;
}

.app-nav-lens {
  flex: 0 1 auto;
  min-width: 0;
}

.user-area {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-profile-bar {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px 4px 5px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 999px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 10px 22px -16px rgba(0, 0, 0, 0.6);
}

.profile-main {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  background: transparent;
  border: none;
  padding: 0;
  min-width: 0;
  cursor: pointer;
  color: var(--ink);
}

.profile-main:hover .user-chip-text strong {
  color: var(--primary);
}

.avatar-dot {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  color: #fff;
  font-weight: 800;
  font-size: 0.86rem;
  display: grid;
  place-items: center;
  overflow: hidden;
  flex-shrink: 0;
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.35), 0 6px 14px -6px rgba(0, 0, 0, 0.6);
}

.avatar-dot img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-chip-text {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.user-chip-text strong {
  font-size: 0.83rem;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
  transition: color 0.18s ease;
}

.profile-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--ink-muted);
  font-size: 0.76rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.18s var(--ease-out);
}

.profile-action-btn.icon-only {
  width: 38px;
  height: 38px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.07);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
}

.profile-action-btn:hover {
  background: rgba(244, 178, 101, 0.16);
  color: var(--primary-dark);
  border-color: rgba(244, 178, 101, 0.34);
}

.profile-action-btn.active {
  background: rgba(244, 178, 101, 0.2);
  color: var(--primary-dark);
  border-color: rgba(244, 178, 101, 0.4);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
}

.profile-action-btn svg {
  flex-shrink: 0;
}

.logout-btn:hover {
  border-color: rgba(255, 148, 138, 0.5);
  color: #ffc2ba;
  background: rgba(248, 113, 113, 0.16);
}

@media (max-width: 900px) {
  .profile-action-btn span {
    display: none;
  }
  .profile-action-btn {
    padding: 8px;
  }
}

@media (max-width: 720px) {
  .app-navbar {
    padding-top: 10px;
  }
  .app-nav-inner {
    flex-wrap: wrap;
    row-gap: 8px;
    border-radius: 26px;
    padding: 8px 10px 9px 12px;
  }
  .brand {
    gap: 9px;
  }
  .brand-icon {
    width: 36px;
    height: 36px;
  }
  .brand strong {
    font-size: 1.02rem;
  }
  .user-area {
    margin-left: auto;
    gap: 6px;
  }
  .user-chip-text strong {
    display: none;
  }
  .profile-action-btn.icon-only {
    width: 34px;
    height: 34px;
  }
  .user-profile-bar {
    padding: 3px 5px 3px 3px;
  }
  .avatar-dot {
    width: 30px;
    height: 30px;
    font-size: 0.78rem;
  }
  .user-area .logout-btn {
    padding: 8px 12px;
    font-size: 0.78rem;
  }
  .app-nav-lens {
    order: 3;
    flex: 1 0 100%;
    width: 100%;
  }
  .app-nav-lens :deep(.lens-tabs__track) {
    width: 100%;
  }
  .app-nav-lens :deep(.lens-tabs__tab) {
    flex: 1 1 0;
    min-width: 0;
    justify-content: center;
    padding-left: 10px;
    padding-right: 10px;
  }
}

@media (max-width: 520px) {
  .brand small {
    display: none;
  }
  .user-chip-text .badge {
    display: none;
  }
  .app-nav-lens {
    --lt-font: 0.74rem;
    --lt-px: 7px;
    --lt-py: 7px;
  }
  .app-nav-lens :deep(.lens-tabs__icon) {
    display: none;
  }
  .app-nav-lens :deep(.lens-tabs__tab) {
    gap: 4px;
    padding-left: 7px;
    padding-right: 7px;
  }
  .app-nav-lens :deep(.lens-tabs__badge) {
    min-width: 16px;
    padding: 1px 4px;
    font-size: 0.6rem;
  }
}
</style>