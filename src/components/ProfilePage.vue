<script setup>
import { ref, watch, computed } from 'vue'
import { useStore, formatRupiah, fileToProfileImage } from '../composables/useStore.js'
import { ROLE_META } from '../data/initialData.js'
import ToyArt from './ToyArt.vue'

const { state, currentUser, cartCount, updateProfile, navigate, logout, showToast } = useStore()

const isAdminRole = computed(() => {
  const role = currentUser.value?.role
  return role === 'admin' || role === 'operator'
})

const form = ref({
  name: '',
  email: '',
  phone: '',
  address: '',
  newPassword: '',
  avatarImage: '',
})

const showPassword = ref(false)
const profilePictureInput = ref(null)

function fillForm(u) {
  if (!u) return
  form.value = {
    name: u.name || '',
    email: u.email || '',
    phone: u.phone || '',
    address: u.address || '',
    newPassword: '',
    avatarImage: u.avatarImage || '',
  }
}

watch(currentUser, fillForm, { immediate: true })

const roleMeta = computed(() => ROLE_META[currentUser.value?.role] || ROLE_META.user)

const initials = computed(() => {
  const source = (currentUser.value?.name || currentUser.value?.username || '?').trim()
  if (!source) return '?'
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
})

const memberSince = computed(() => {
  const raw = currentUser.value?.joinedAt
  if (!raw) return '-'
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return raw
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
})

const myOrders = computed(() => {
  const id = currentUser.value?.id
  if (!id) return []
  return state.orders.filter((o) => o.userId === id)
})

const orderCount = computed(() => myOrders.value.length)

const totalSpent = computed(() =>
  myOrders.value
    .filter((o) => o.status !== 'Dibatalkan')
    .reduce((sum, o) => sum + Number(o.total || 0), 0)
)

const profileCompleteness = computed(() => {
  const u = currentUser.value
  if (!u) return 0
  const checks = [u.name, u.email, u.phone, u.address]
  const filled = checks.filter((v) => {
    const s = String(v || '').trim()
    return s && s !== '-'
  }).length
  return Math.round((filled / checks.length) * 100)
})

async function handleProfilePictureUpload(event) {
  const file = event.target.files?.[0]
  if (!file) return

  try {
    const avatarImage = await fileToProfileImage(file)
    form.value.avatarImage = avatarImage
    updateProfile({ ...form.value, avatarImage, newPassword: '' })
  } catch (error) {
    showToast(error.message || 'Foto profil tidak bisa diproses.', 'error')
  } finally {
    event.target.value = ''
  }
}

function clearProfilePicture() {
  form.value.avatarImage = ''
  updateProfile({ ...form.value, avatarImage: '', newPassword: '' })
  if (profilePictureInput.value) profilePictureInput.value.value = ''
}

function resetForm() {
  fillForm(currentUser.value)
}

function handleSave() {
  updateProfile(form.value)
  form.value.newPassword = ''
}
</script>

<template>
  <div class="container page-wrap" v-if="currentUser">
    <section class="profile-hero card">
      <div class="hero-bg" />
      <div class="hero-decor hero-decor-1" />
      <div class="hero-decor hero-decor-2" />

      <div class="hero-main">
        <div class="avatar-wrap">
          <div class="avatar-lg" :style="{ background: currentUser.avatarColor || '#5E5075' }">
            <img v-if="currentUser.avatarImage" :src="currentUser.avatarImage" :alt="currentUser.name" />
            <template v-else>{{ initials }}</template>
          </div>
          <span class="avatar-status" :class="{ inactive: currentUser.active === false }" />
          <input
            id="profile-picture-upload"
            ref="profilePictureInput"
            class="profile-picture-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            @change="handleProfilePictureUpload"
          />
        </div>

        <div class="hero-identity">
          <span class="badge badge-coral hero-eyebrow">Profil Saya</span>
          <h1>{{ currentUser.name }}</h1>
          <p class="uname">@{{ currentUser.username }}</p>
          <div class="profile-picture-actions">
            <label class="btn btn-outline btn-sm" for="profile-picture-upload">Ubah Foto</label>
            <button
              v-if="currentUser.avatarImage"
              type="button"
              class="btn btn-danger btn-sm"
              @click="clearProfilePicture"
            >
              Hapus Foto
            </button>
          </div>
          <div class="hero-meta">
            <span class="badge" :class="roleMeta.badgeClass">{{ roleMeta.label }}</span>
            <span class="meta-chip">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
              {{ currentUser.email }}
            </span>
            <span class="meta-chip">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              Bergabung {{ memberSince }}
            </span>
            <span class="meta-chip" :class="currentUser.active === false ? 'meta-off' : 'meta-on'">
              <span class="status-dot" />
              {{ currentUser.active === false ? 'Akun Dinonaktifkan' : 'Akun Aktif' }}
            </span>
          </div>
        </div>
      </div>

      <div class="hero-side">
        <ToyArt type="rocket" :size="108" class="hero-art" />
        <button
          class="btn btn-primary btn-sm hero-action"
          @click="navigate(isAdminRole ? 'dashboard' : 'products')"
        >
          {{ isAdminRole ? 'Kembali ke Dashboard' : 'Belanja Mainan' }}
        </button>
      </div>
    </section>

    <section class="stats-row">
      <template v-if="isAdminRole">
        <article class="card stat-card stat-coral">
          <div class="stat-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <path d="m3.3 7 8.7 5 8.7-5" />
              <path d="M12 22V12" />
            </svg>
          </div>
          <div class="stat-body">
            <strong class="stat-value">{{ state.products.length }}</strong>
            <small class="stat-label">Total Produk</small>
          </div>
        </article>

        <article class="card stat-card stat-mint">
          <div class="stat-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          </div>
          <div class="stat-body">
            <strong class="stat-value">{{ state.orders.length }}</strong>
            <small class="stat-label">Total Pesanan</small>
          </div>
        </article>
      </template>

      <template v-else>
        <article class="card stat-card stat-coral">
          <div class="stat-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          </div>
          <div class="stat-body">
            <strong class="stat-value">{{ orderCount }}</strong>
            <small class="stat-label">Pesanan Saya</small>
          </div>
        </article>

        <article class="card stat-card stat-mint">
          <div class="stat-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
          </div>
          <div class="stat-body">
            <strong class="stat-value stat-value-sm">{{ formatRupiah(totalSpent) }}</strong>
            <small class="stat-label">Total Belanja</small>
          </div>
        </article>
      </template>

      <article class="card stat-card stat-amber">
        <div class="stat-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
          </svg>
        </div>
        <div class="stat-body">
          <strong class="stat-value">{{ cartCount }}</strong>
          <small class="stat-label">Item di Keranjang</small>
        </div>
      </article>

      <article class="card stat-card stat-purple">
        <div class="stat-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        </div>
        <div class="stat-body">
          <strong class="stat-value">{{ profileCompleteness }}%</strong>
          <small class="stat-label">Profil Lengkap</small>
          <div class="progress">
            <div class="progress-fill" :style="{ width: profileCompleteness + '%' }" />
          </div>
        </div>
      </article>
    </section>

    <div class="profile-grid">
      <aside class="card profile-aside">
        <div class="aside-section">
          <div class="section-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            Hak Akses Akun
          </div>
          <span class="role-pill" :class="roleMeta.badgeClass">{{ roleMeta.shortLabel }}</span>
          <p class="role-summary">{{ roleMeta.summary }}</p>
          <ul class="perm-list">
            <li v-for="perm in roleMeta.permissions" :key="perm">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>{{ perm }}</span>
            </li>
          </ul>
        </div>

        <div v-if="roleMeta.restrictions && roleMeta.restrictions.length" class="aside-section">
          <div class="section-title section-title-muted">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Batasan Akses
          </div>
          <ul class="restrict-list">
            <li v-for="item in roleMeta.restrictions" :key="item">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              <span>{{ item }}</span>
            </li>
          </ul>
        </div>

        <div class="aside-section">
          <div class="section-title section-title-muted">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            Pintasan Halaman
          </div>
          <div class="jump-row">
            <template v-if="isAdminRole">
              <button type="button" class="btn btn-outline btn-sm" @click="navigate('dashboard')">Dashboard</button>
              <button type="button" class="btn btn-outline btn-sm" @click="navigate('profile')">Profil</button>
            </template>
            <template v-else>
              <button type="button" class="btn btn-outline btn-sm" @click="navigate('landing-1')">Beranda</button>
              <button type="button" class="btn btn-outline btn-sm" @click="navigate('landing-2')">Edukasi</button>
              <button type="button" class="btn btn-outline btn-sm" @click="navigate('landing-3')">Promo</button>
              <button type="button" class="btn btn-outline btn-sm" @click="navigate('landing-4')">Tentang</button>
              <button type="button" class="btn btn-outline btn-sm" @click="navigate('history')">Riwayat</button>
              <button type="button" class="btn btn-outline btn-sm" @click="navigate('cart')">Keranjang</button>
            </template>
          </div>
        </div>

        <button class="btn btn-danger btn-sm logout-full" @click="logout">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Logout dari Akun
        </button>
      </aside>

      <form class="card profile-form" @submit.prevent="handleSave">
        <div class="form-header">
          <span class="badge badge-mint self-start">Pengaturan Akun</span>
          <h2>Pengaturan Data Akun</h2>
          <p class="muted">
            {{
              isAdminRole
                ? 'Perbarui informasi kontak dan data akun pengelola toko Anda.'
                : 'Perbarui informasi kontak dan alamat pengiriman mainan Anda.'
            }}
          </p>
        </div>

        <div class="form-section">
          <div class="section-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            Informasi Pribadi
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="profile-name">Nama Lengkap</label>
              <div class="input-icon-wrap">
                <svg class="field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <input id="profile-name" v-model="form.name" class="input with-icon" autocomplete="name" required />
              </div>
            </div>
            <div class="field">
              <label for="profile-email">Email</label>
              <div class="input-icon-wrap">
                <svg class="field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
                <input id="profile-email" v-model="form.email" type="email" class="input with-icon" autocomplete="email" required />
              </div>
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="section-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            Kontak &amp; Pengiriman
          </div>
          <div class="field">
            <label for="profile-phone">Nomor Telepon / WhatsApp</label>
            <div class="input-icon-wrap">
              <svg class="field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              <input id="profile-phone" v-model="form.phone" class="input with-icon" autocomplete="tel" placeholder="08xx-xxxx-xxxx" />
            </div>
          </div>
          <div class="field">
            <label for="profile-address">Alamat Pengiriman Lengkap</label>
            <div class="input-icon-wrap textarea-wrap">
              <svg class="field-icon field-icon-top" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <textarea id="profile-address" v-model="form.address" rows="3" class="textarea with-icon" placeholder="Jalan, nomor rumah, kelurahan, kota, kode pos" />
            </div>
          </div>
        </div>

        <div class="form-section">
          <div class="section-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Keamanan Akun
          </div>
          <div class="field">
            <label for="profile-new-password">Password Baru (Opsional)</label>
            <div class="input-icon-wrap">
              <svg class="field-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <input
                id="profile-new-password"
                v-model="form.newPassword"
                :type="showPassword ? 'text' : 'password'"
                class="input with-icon with-toggle"
                placeholder="Kosongkan jika tidak diganti"
                autocomplete="new-password"
              />
              <button
                type="button"
                class="toggle-pw"
                :aria-label="showPassword ? 'Sembunyikan password' : 'Lihat password'"
                @click="showPassword = !showPassword"
              >
                <svg v-if="!showPassword" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              </button>
            </div>
            <small class="field-hint">Password saat ini tidak ditampilkan. Isi hanya jika ingin mengubahnya.</small>
          </div>
        </div>

        <div class="form-actions">
          <button
            type="button"
            class="btn btn-outline"
            @click="navigate(isAdminRole ? 'dashboard' : 'products')"
          >
            {{ isAdminRole ? 'Kembali ke Dashboard' : 'Kembali ke Produk' }}
          </button>
          <button type="button" class="btn btn-outline" @click="resetForm">Batalkan Perubahan</button>
          <button type="submit" class="btn btn-primary">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
            Simpan Perubahan Profil
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.page-wrap {
  padding-top: 30px;
  padding-bottom: 64px;
}

.profile-hero {
  position: relative;
  overflow: hidden;
  padding: 34px 36px;
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  background: var(--glass-fill);
  -webkit-backdrop-filter: var(--glass-filter);
  backdrop-filter: var(--glass-filter);
  border: 1px solid var(--glass-border);
  border-radius: 32px;
  box-shadow: var(--glass-shadow);
  animation: riseIn 0.45s var(--ease-out);
}

.hero-bg {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 480px 260px at 12% -20%, rgba(255, 178, 104, 0.24), transparent 62%),
    radial-gradient(ellipse 420px 300px at 88% 118%, rgba(208, 188, 255, 0.18), transparent 62%),
    linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 45%, rgba(255, 255, 255, 0.05) 100%);
  pointer-events: none;
}

.hero-decor {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
  filter: blur(46px);
}

.hero-decor-1 {
  width: 200px;
  height: 200px;
  top: -80px;
  right: 32%;
  background: rgba(244, 168, 96, 0.32);
}

.hero-decor-2 {
  width: 170px;
  height: 170px;
  bottom: -70px;
  right: -40px;
  background: rgba(214, 120, 70, 0.28);
}

.hero-main {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 22px;
  min-width: 0;
}

.avatar-wrap {
  position: relative;
  flex-shrink: 0;
}

.avatar-lg {
  width: 92px;
  height: 92px;
  border-radius: 50%;
  color: #fff;
  font-family: var(--font-display);
  font-size: 2.1rem;
  font-weight: 800;
  display: grid;
  place-items: center;
  letter-spacing: 0.02em;
  box-shadow:
    0 0 0 4px rgba(20, 14, 11, 0.72),
    0 0 0 6px rgba(255, 214, 160, 0.4),
    0 0 34px -8px rgba(244, 170, 96, 0.55),
    0 12px 26px -10px rgba(0, 0, 0, 0.55);
}

.avatar-lg img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.avatar-status {
  position: absolute;
  right: 4px;
  bottom: 4px;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  background: var(--mint);
  border: 3px solid #1a120d;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
}

.avatar-status.inactive {
  background: #f87171;
}

.profile-picture-input {
  display: none;
}

.profile-picture-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.profile-picture-actions label {
  cursor: pointer;
}

.hero-identity {
  min-width: 0;
}

.hero-eyebrow {
  margin-bottom: 8px;
}

.hero-identity h1 {
  font-size: 1.95rem;
  margin: 4px 0 2px;
  overflow-wrap: break-word;
}

.uname {
  color: var(--ink-muted);
  font-size: 0.9rem;
  margin-bottom: 12px;
}

.hero-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--ink-soft);
  max-width: 100%;
  overflow-wrap: anywhere;
}

.meta-chip svg {
  flex-shrink: 0;
  color: var(--ink-muted);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

.meta-on {
  color: #b6f2dd;
  background: rgba(155, 232, 199, 0.14);
  border-color: rgba(155, 232, 199, 0.3);
}

.meta-off {
  color: #ffb9b0;
  background: rgba(248, 113, 113, 0.14);
  border-color: rgba(248, 113, 113, 0.32);
}

.hero-side {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.hero-art :deep(.toy-art),
.hero-art {
  filter: drop-shadow(0 14px 20px rgba(0, 0, 0, 0.45));
  animation: floatSlow 4.5s ease-in-out infinite;
}

.hero-action {
  width: 100%;
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 24px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  transition:
    transform 0.22s var(--ease-out),
    box-shadow 0.22s var(--ease-out);
  animation: riseIn 0.45s var(--ease-out);
}

.stat-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border: 1px solid rgba(255, 255, 255, 0.13);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);
}

.stat-coral .stat-icon {
  background: var(--primary-soft);
  color: var(--primary);
}

.stat-mint .stat-icon {
  background: var(--mint-soft);
  color: var(--mint);
}

.stat-amber .stat-icon {
  background: var(--amber-soft);
  color: var(--amber);
}

.stat-purple .stat-icon {
  background: var(--purple-soft);
  color: var(--purple);
}

.stat-body {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}

.stat-value {
  font-size: 1.35rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.25;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.stat-value-sm {
  font-size: 1.02rem;
}

.stat-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--ink-muted);
}

.progress {
  width: 100%;
  height: 5px;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.12);
  overflow: hidden;
  margin-top: 7px;
}

.progress-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: linear-gradient(90deg, var(--purple), var(--primary));
  transition: width 0.5s var(--ease-out);
}

.profile-grid {
  display: grid;
  grid-template-columns: 0.82fr 1.18fr;
  gap: 24px;
  align-items: start;
}

.profile-aside {
  padding: 26px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  animation: riseIn 0.45s var(--ease-out);
}

.aside-section {
  width: 100%;
  text-align: left;
}

.aside-section + .aside-section {
  padding-top: 18px;
  border-top: 1px dashed var(--border);
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--ink);
  margin-bottom: 12px;
}

.section-title svg {
  color: var(--primary);
  flex-shrink: 0;
}

.section-title-muted svg {
  color: var(--ink-muted);
}

.role-pill {
  margin-bottom: 10px;
}

.role-summary {
  color: var(--ink-muted);
  font-size: 0.82rem;
  line-height: 1.6;
  margin-bottom: 12px;
}

.perm-list,
.restrict-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 0.8rem;
}

.perm-list li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  color: var(--ink-soft);
}

.perm-list li svg {
  color: var(--mint);
  flex-shrink: 0;
  margin-top: 3px;
}

.restrict-list li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  color: var(--ink-muted);
}

.restrict-list li svg {
  color: #ffb3a8;
  flex-shrink: 0;
  margin-top: 3px;
}

.jump-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.jump-row .btn {
  width: 100%;
}

.logout-full {
  width: 100%;
  margin-top: auto;
}

.profile-form {
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  animation: riseIn 0.45s var(--ease-out);
}

.form-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.self-start {
  align-self: flex-start;
}

.form-header h2 {
  font-size: 1.6rem;
  margin-top: 4px;
}

.muted {
  color: var(--ink-muted);
  font-size: 0.9rem;
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 22px;
  border-top: 1px solid var(--border);
}

.form-section .section-title {
  margin-bottom: 2px;
}

.form-section .grid-2 {
  gap: 18px;
}

.input-icon-wrap {
  position: relative;
}

.field-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--ink-muted);
  pointer-events: none;
  z-index: 1;
}

.field-icon-top {
  top: 16px;
  transform: none;
}

.with-icon {
  padding-left: 42px;
}

.with-toggle {
  padding-right: 46px;
}

.textarea.with-icon {
  padding-top: 12px;
}

.toggle-pw {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--ink-muted);
  display: grid;
  place-items: center;
  transition: background 0.16s ease, color 0.16s ease;
}

.toggle-pw:hover {
  background: rgba(255, 255, 255, 0.12);
  color: var(--ink);
}

.field-hint {
  font-size: 0.76rem;
  color: var(--ink-muted);
  line-height: 1.5;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
  padding-top: 20px;
  border-top: 1px solid var(--border);
}

@keyframes riseIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 980px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }

  .stats-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .profile-hero {
    flex-wrap: wrap;
  }
}

@media (max-width: 680px) {
  .profile-hero {
    padding: 26px 22px;
  }

  .profile-form,
  .profile-aside {
    padding: 24px 20px;
  }

  .hero-main {
    flex-direction: column;
    align-items: flex-start;
    text-align: left;
  }

  .hero-side {
    width: 100%;
    flex-direction: row;
    justify-content: space-between;
  }

  .hero-side .hero-art {
    width: 72px;
    height: 72px;
  }

  .hero-action {
    width: auto;
  }

  .stats-row {
    grid-template-columns: 1fr;
  }

  .form-actions .btn {
    width: 100%;
  }
}
</style>
