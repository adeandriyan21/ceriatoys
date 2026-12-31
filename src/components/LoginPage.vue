<script setup>
import { computed, ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useStore } from '../composables/useStore.js'
import {
  getGoogleClientId,
  loadGoogleIdentity,
  parseGoogleCredential,
} from '../composables/useGoogleAuth.js'
import ToyArt from './ToyArt.vue'

const { login, loginWithGoogle, navigate, openLogin, loginIntent, getLoginIntentMeta } = useStore()
const loginMeta = computed(() => getLoginIntentMeta(loginIntent.value))
const isCustomerLogin = computed(() => loginIntent.value === 'user')
const isStaffTheme = computed(() => ['staff', 'admin', 'operator'].includes(loginIntent.value))

const username = ref('')
const password = ref('')
const showPassword = ref(false)
const errorMessage = ref('')

const backgroundToys = [
  { key: 'rocket', type: 'rocket', top: '5%', size: 54, duration: '20s', delay: '-4s', opacity: 0.24 },
  { key: 'bear', type: 'bear', top: '18%', size: 54, duration: '28s', delay: '-10s', opacity: 0.22, reverse: true },
  { key: 'blocks', type: 'blocks', top: '32%', size: 46, duration: '24s', delay: '-18s', opacity: 0.2 },
  { key: 'robot', type: 'robot', top: '46%', size: 52, duration: '30s', delay: '-6s', opacity: 0.2, reverse: true },
  { key: 'train', type: 'train', top: '60%', size: 60, duration: '22s', delay: '-12s', opacity: 0.23 },
  { key: 'kitchen', type: 'kitchen', top: '74%', size: 48, duration: '26s', delay: '-20s', opacity: 0.21, reverse: true },
  { key: 'dino', type: 'dino', top: '86%', size: 54, duration: '32s', delay: '-8s', opacity: 0.22 },
  { key: 'puzzle', type: 'puzzle', top: '12%', size: 44, duration: '34s', delay: '-24s', opacity: 0.18, reverse: true },
  { key: 'dollhouse', type: 'dollhouse', top: '8%', size: 52, duration: '30s', delay: '-14s', opacity: 0.2 },
  { key: 'train', type: 'train', top: '38%', size: 52, duration: '28s', delay: '-2s', opacity: 0.18, reverse: true },
  { key: 'rccar', type: 'rccar', top: '54%', size: 48, duration: '18s', delay: '-3s', opacity: 0.22 },
  { key: 'boardgame', type: 'boardgame', top: '70%', size: 46, duration: '36s', delay: '-30s', opacity: 0.18 },
]

const poppingToys = ref([])
const cursorX = ref(0)
const cursorY = ref(0)
const sparks = ref([])
let sparkId = 0

function popToy(key) {
  if (poppingToys.value.includes(key)) return
  poppingToys.value = [...poppingToys.value, key]
  setTimeout(() => {
    poppingToys.value = poppingToys.value.filter((item) => item !== key)
  }, 520)
}

function handleMouseMove(event) {
  const rect = event.currentTarget.getBoundingClientRect()
  cursorX.value = event.clientX - rect.left
  cursorY.value = event.clientY - rect.top
}

function spawnSparks(event) {
  const rect = event.currentTarget.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  const colors = isStaffTheme.value
    ? ['#7C3AED', '#A855F7', '#F97316', '#FB923C', '#C084FC', '#FDBA74']
    : ['#B86B55', '#C4975A', '#5A7D6C', '#526A7E', '#9E6E7B', '#D4AA6E']
  const batch = Array.from({ length: 9 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 9 + Math.random() * 0.25
    const distance = 24 + Math.random() * 42
    const id = ++sparkId
    return {
      id,
      x,
      y,
      dx: `${Math.cos(angle) * distance}px`,
      dy: `${Math.sin(angle) * distance}px`,
      color: colors[index % colors.length],
    }
  })
  const ids = new Set(batch.map((spark) => spark.id))
  sparks.value = [...sparks.value, ...batch].slice(-72)
  setTimeout(() => {
    sparks.value = sparks.value.filter((spark) => !ids.has(spark.id))
  }, 760)
}

function handleLogin() {
  errorMessage.value = ''
  if (!username.value.trim() || !password.value) {
    errorMessage.value = 'Username dan password wajib diisi.'
    return
  }
  const result = login({
    username: username.value,
    password: password.value,
    role: loginMeta.value.role,
  })
  if (!result.ok) {
    errorMessage.value = result.message
  }
}

/* ---------- Login dengan Google ---------- */

const googleClientId = getGoogleClientId()
// 'real' = tombol Google resmi (GIS) saat Client ID tersedia; 'demo' = pemilih akun lokal.
const googleMode = ref(googleClientId ? 'real' : 'demo')
const googleReady = ref(false)
const googleLoading = ref(Boolean(googleClientId))
const googleBusy = ref(false)
const googleBtnEl = ref(null)
const googleError = ref('')
const activeGoogleError = computed(() => googleError.value || errorMessage.value)

const DEMO_GOOGLE_ACCOUNTS = [
  {
    name: 'Rani Kusuma',
    email: 'rani.kusuma@email.com',
    initials: 'RK',
    color: '#4285F4',
  },
  {
    name: 'Andi Wijaya',
    email: 'andi.wijaya@gmail.com',
    initials: 'AW',
    color: '#34A853',
  },
  {
    name: 'Sinta Maharani',
    email: 'sinta.maharani@gmail.com',
    initials: 'SM',
    color: '#EA4335',
  },
]

const demoOpen = ref(false)
const demoName = ref('')
const demoEmail = ref('')
const demoError = ref('')
const demoModalEl = ref(null)

function finishGoogleLogin(profile) {
  googleBusy.value = true
  try {
    const result = loginWithGoogle(profile)
    if (!result.ok) {
      googleError.value = result.message
      if (demoOpen.value) demoError.value = result.message
      return false
    }
    googleError.value = ''
    demoError.value = ''
    demoOpen.value = false
    errorMessage.value = ''
    return true
  } finally {
    googleBusy.value = false
  }
}

function handleGoogleCredential(response) {
  googleError.value = ''
  try {
    const payload = parseGoogleCredential(response?.credential, googleClientId)
    finishGoogleLogin({
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
    })
  } catch (err) {
    googleError.value = err?.message || 'Login Google gagal. Silakan coba lagi.'
  }
}

let googleResizeObserver = null
let googleResizeTimer = 0
let googleDetectTimer = 0
let googleDomObserver = null
let lastGoogleWidth = 0
// GIS bisa merender tombol sebagai div[role=button] (mode DOM) atau <iframe> (mode iframe,
// mis. di HTTPS Vercel). Penanda ini dipakai CSS agar lapisan klik selalu pas di kedua mode.
const googleRenderMode = ref('')

function googleButtonWidth() {
  const w = googleBtnEl.value?.clientWidth || 0
  // Lebar tombol resmi GIS: minimal 200px, maksimal 400px.
  return Math.min(400, Math.max(200, Math.round(w || 360)))
}

function detectGoogleRenderMode() {
  const el = googleBtnEl.value
  if (!el) return
  if (el.querySelector('[role="button"]')) googleRenderMode.value = 'dom'
  else if (el.querySelector('iframe')) googleRenderMode.value = 'iframe'
  else googleRenderMode.value = ''
}

function renderRealGoogleButton() {
  if (!window.google?.accounts?.id || !googleBtnEl.value) return
  lastGoogleWidth = googleButtonWidth()
  window.google.accounts.id.renderButton(googleBtnEl.value, {
    type: 'standard',
    theme: 'filled_black',
    size: 'large',
    shape: 'pill',
    text: 'continue_with',
    logo_alignment: 'center',
    width: lastGoogleWidth,
  })
  // Deteksi langsung, setelah frame berikutnya, dan setelah GIS selesai menukar markup.
  detectGoogleRenderMode()
  window.requestAnimationFrame(detectGoogleRenderMode)
  window.clearTimeout(googleDetectTimer)
  googleDetectTimer = window.setTimeout(detectGoogleRenderMode, 350)
}

async function initRealGoogle() {
  googleLoading.value = true
  try {
    const google = await loadGoogleIdentity()
    await nextTick()
    if (!googleBtnEl.value) return
    google.accounts.id.initialize({
      client_id: googleClientId,
      callback: handleGoogleCredential,
      auto_select: false,
      cancel_on_tap_outside: true,
      ux_mode: 'popup',
      locale: 'id',
    })
    renderRealGoogleButton()
    googleReady.value = true
    googleMode.value = 'real'

    // Render ulang saat lebar kartu berubah (rotasi layar / resize) agar tombol tetap pas.
    if (typeof ResizeObserver !== 'undefined') {
      googleResizeObserver = new ResizeObserver(() => {
        if (!googleReady.value) return
        const width = googleButtonWidth()
        if (Math.abs(width - lastGoogleWidth) < 8) return
        window.clearTimeout(googleResizeTimer)
        googleResizeTimer = window.setTimeout(() => {
          if (!googleReady.value || !googleBtnEl.value) return
          renderRealGoogleButton()
        }, 140)
      })
      googleResizeObserver.observe(googleBtnEl.value)
    }

    // GIS bisa menukar markup tombol (div[role=button] <-> iframe) secara asinkron
    // setelah renderButton; pantau perubahan DOM-nya agar penanda mode selalu tepat.
    if (typeof MutationObserver !== 'undefined') {
      googleDomObserver = new MutationObserver(detectGoogleRenderMode)
      googleDomObserver.observe(googleBtnEl.value, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['role'],
      })
    }
  } catch {
    // Script GIS gagal dimuat (offline / diblokir): pakai mode demo agar login tetap bisa.
    googleMode.value = 'demo'
    googleReady.value = false
  } finally {
    googleLoading.value = false
  }
}

function openDemoPicker() {
  googleError.value = ''
  errorMessage.value = ''
  demoError.value = ''
  demoName.value = ''
  demoEmail.value = ''
  demoOpen.value = true
  nextTick(() => demoModalEl.value?.focus?.())
}

function closeDemoPicker() {
  if (googleBusy.value) return
  demoOpen.value = false
  demoError.value = ''
}

function demoLogin(account) {
  demoError.value = ''
  googleError.value = ''
  const email = String(account?.email || '').trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    demoError.value = 'Masukkan alamat email yang valid.'
    return
  }
  const fallbackName = email
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
  const name = String(account?.name || '').trim() || fallbackName
  finishGoogleLogin({
    sub: `demo-${email.toLowerCase()}`,
    email,
    name,
    picture: '',
  })
}

function onGlobalKeydown(event) {
  if (event.key === 'Escape' && demoOpen.value) {
    event.preventDefault()
    closeDemoPicker()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onGlobalKeydown)
  if (googleClientId) initRealGoogle()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onGlobalKeydown)
  window.clearTimeout(googleResizeTimer)
  window.clearTimeout(googleDetectTimer)
  googleResizeObserver?.disconnect?.()
  googleResizeObserver = null
  googleDomObserver?.disconnect?.()
  googleDomObserver = null
})
</script>

<template>
  <div
    class="login-page"
    :class="{ 'theme-admin': isStaffTheme }"
    :style="{ '--mouse-x': cursorX + 'px', '--mouse-y': cursorY + 'px' }"
    @mousemove="handleMouseMove"
    @click="spawnSparks"
  >
    <div class="toy-playground">
      <button
        v-for="toy in backgroundToys"
        :key="toy.key"
        type="button"
        class="bg-toy"
        :class="[toy.key, { 'toy-reverse': toy.reverse, 'is-popping': poppingToys.includes(toy.key) }]"
        :style="{
          '--toy-top': toy.top,
          '--toy-size': toy.size + 'px',
          '--toy-duration': toy.duration,
          '--toy-delay': toy.delay,
          '--toy-opacity': toy.opacity,
        }"
        :aria-label="'Mainkan ' + toy.type"
        @click="popToy(toy.key)"
      >
        <ToyArt :type="toy.type" :size="toy.size" />
      </button>
      <span
        v-for="spark in sparks"
        :key="spark.id"
        class="click-spark"
        :style="{
          left: spark.x + 'px',
          top: spark.y + 'px',
          '--dx': spark.dx,
          '--dy': spark.dy,
          background: spark.color,
        }"
      />
    </div>
    <div class="login-grid-bg" />
    <span
      class="cursor-glow"
      :style="{ left: cursorX + 'px', top: cursorY + 'px' }"
      aria-hidden="true"
    />
    <div class="login-ambient login-ambient-1" />
    <div class="login-ambient login-ambient-2" />

    <main class="container login-wrap">
      <section class="card login-card">
        <button type="button" class="back-home" @click="navigate('landing-1')">
          <span aria-hidden="true">&larr;</span>
          Kembali ke Beranda
        </button>

        <div class="login-header">
          <div class="brand-mark">
            <ToyArt type="rocket" :size="42" />
          </div>
          <span class="brand-eyebrow">CeriaToys Portal</span>
          <span class="login-mode-pill" :class="`mode-${loginIntent}`">{{ loginMeta.label }}</span>
          <h1>{{ loginMeta.title }}</h1>
          <p class="muted">{{ loginMeta.description }}</p>
        </div>

        <form class="login-form" @submit.prevent="handleLogin">
          <div class="field">
            <label for="login-username">Username</label>
            <div class="input-icon-wrap">
              <svg class="field-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <input
                id="login-username"
                v-model="username"
                type="text"
                class="input with-icon"
                placeholder="Masukkan username"
                autocomplete="username"
              />
            </div>
          </div>

          <div class="field">
            <label for="login-password">Password</label>
            <div class="input-icon-wrap">
              <svg class="field-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <input
                id="login-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                class="input with-icon with-toggle"
                placeholder="Masukkan password"
                autocomplete="current-password"
              />
              <button
                type="button"
                class="toggle-pw"
                :aria-label="showPassword ? 'Sembunyikan password' : 'Lihat password'"
                @click="showPassword = !showPassword"
              >
                <svg v-if="!showPassword" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <svg v-else width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              </button>
            </div>
          </div>

          <div v-if="activeGoogleError" class="login-error" role="alert">
            {{ activeGoogleError }}
          </div>

          <button type="submit" class="btn btn-primary btn-lg login-submit">
            <span>Masuk Sekarang</span>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </form>

        <div class="auth-divider" aria-hidden="true"><span>atau</span></div>

        <div class="google-signin">
          <template v-if="googleMode === 'real'">
            <div class="google-real-wrap" :class="{ 'is-ready': googleReady }">
              <button v-if="!googleReady" type="button" class="google-btn" disabled>
                <span class="google-btn-spinner" aria-hidden="true"></span>
                <span>Memuat Google...</span>
              </button>
              <span v-else class="google-btn google-btn--visual" aria-hidden="true">
                <svg class="google-btn-logo" width="18" height="18" viewBox="0 0 48 48">
                  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                  <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 18.9 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4c-7.7 0-14.4 4.4-17.7 10.7z" />
                  <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
                </svg>
                <span>Masuk dengan Google</span>
              </span>
              <!-- Tombol resmi Google (GIS) tetap dirender di sini sebagai lapisan
                   transparan di atas tombol kaca agar klik/keyboard tetap memakai GIS asli. -->
              <div
                ref="googleBtnEl"
                class="google-real-btn"
                :class="{ 'is-ready': googleReady, 'is-iframe': googleRenderMode === 'iframe' }"
              ></div>
            </div>
          </template>
          <template v-else>
            <button
              type="button"
              class="google-btn"
              :disabled="googleBusy || googleLoading"
              @click="openDemoPicker"
            >
              <svg class="google-btn-logo" width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 18.9 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4c-7.7 0-14.4 4.4-17.7 10.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
              </svg>
              <span>Masuk dengan Google</span>
            </button>
          </template>
          <p v-if="googleMode === 'demo'" class="google-note">
            <strong>Mode demo lokal</strong> &mdash; Client ID Google belum diatur.
          </p>
          <p v-if="!isCustomerLogin" class="google-note">
            Login dengan Google selalu masuk sebagai akun pelanggan.
          </p>
        </div>

        <div v-if="isCustomerLogin" class="auth-switch">
          <span>Belum punya akun?</span>
          <button type="button" class="register-link" @click="navigate('register')">
            Buat Akun
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </div>
        <div v-else class="staff-note">
          <span>Ini halaman khusus {{ loginMeta.label.toLowerCase() }}.</span>
          <button type="button" class="register-link" @click="openLogin('user')">Masuk sebagai Pelanggan</button>
        </div>

      </section>
    </main>

    <div
      v-if="demoOpen"
      class="google-demo-overlay"
      role="presentation"
      @click.self="closeDemoPicker"
      @click.stop
    >
      <div
        ref="demoModalEl"
        class="google-demo-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="google-demo-title"
        tabindex="-1"
        @click.stop
      >
        <header class="google-demo-head">
          <div class="google-demo-title-wrap">
            <span class="google-demo-logo" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 48 48">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 18.9 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4c-7.7 0-14.4 4.4-17.7 10.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
              </svg>
            </span>
            <div>
              <span class="google-demo-eyebrow">Mode Demo</span>
              <h2 id="google-demo-title">Masuk dengan Google</h2>
              <p>Pilih salah satu akun di bawah atau masukkan email lain.</p>
            </div>
          </div>
          <button
            type="button"
            class="google-demo-close"
            aria-label="Tutup pemilih akun Google"
            @click="closeDemoPicker"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="18" y1="6" x2="6" y2="18" />
            </svg>
          </button>
        </header>

        <div class="google-demo-accounts">
          <button
            v-for="acc in DEMO_GOOGLE_ACCOUNTS"
            :key="acc.email"
            type="button"
            class="google-demo-account"
            :disabled="googleBusy"
            @click="demoLogin(acc)"
          >
            <span class="google-demo-avatar" :style="{ background: acc.color }">{{ acc.initials }}</span>
            <span class="google-demo-account-copy">
              <strong>{{ acc.name }}</strong>
              <small>{{ acc.email }}</small>
            </span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </div>

        <div class="google-demo-sep" aria-hidden="true"><span>atau gunakan email lain</span></div>

        <form class="google-demo-form" @submit.prevent="demoLogin({ name: demoName, email: demoEmail })">
          <div class="field">
            <label for="google-demo-name">Nama (opsional)</label>
            <input
              id="google-demo-name"
              v-model="demoName"
              type="text"
              class="input"
              placeholder="Nama Anda"
              autocomplete="name"
            />
          </div>
          <div class="field">
            <label for="google-demo-email">Email Google</label>
            <input
              id="google-demo-email"
              v-model="demoEmail"
              type="email"
              class="input"
              placeholder="nama@gmail.com"
              autocomplete="email"
              required
            />
          </div>
          <div v-if="demoError" class="login-error" role="alert">{{ demoError }}</div>
          <button type="submit" class="btn btn-primary btn-lg login-submit" :disabled="googleBusy">
            <span>Lanjutkan</span>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </form>

        <p class="google-demo-foot">
          Mode demo lokal: akun disimpan di browser (localStorage), tanpa koneksi ke Google.
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  position: relative;
  overflow: hidden;
  min-height: 100vh;
  padding: 40px 0;
  display: flex;
  align-items: center;
  background:
    radial-gradient(ellipse 560px 360px at 10% 8%, rgba(244, 168, 96, 0.2), transparent 60%),
    radial-gradient(ellipse 520px 340px at 88% 92%, rgba(190, 96, 50, 0.2), transparent 60%),
    radial-gradient(ellipse 430px 280px at 82% 12%, rgba(255, 214, 160, 0.12), transparent 58%),
    radial-gradient(ellipse 430px 300px at 18% 88%, rgba(150, 140, 60, 0.12), transparent 58%),
    transparent;
}

.toy-playground {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.bg-toy {
  position: absolute;
  top: var(--toy-top);
  left: 0;
  width: var(--toy-size);
  height: var(--toy-size);
  padding: 0;
  border: none;
  background: transparent;
  color: inherit;
  pointer-events: auto;
  cursor: pointer;
  opacity: var(--toy-opacity);
  filter: drop-shadow(0 12px 18px rgba(0, 0, 0, 0.4));
  animation-name: toyRun;
  animation-duration: var(--toy-duration);
  animation-delay: var(--toy-delay);
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  transition:
    opacity 0.22s var(--ease-out),
    filter 0.22s var(--ease-out);
}

.bg-toy :deep(.toy-art) {
  transition: transform 0.22s var(--ease-out);
}

.bg-toy:hover,
.bg-toy:focus-visible {
  opacity: 0.4;
  filter: drop-shadow(0 16px 30px rgba(0, 0, 0, 0.5));
  animation-play-state: paused;
}

.bg-toy:hover :deep(.toy-art),
.bg-toy:focus-visible :deep(.toy-art) {
  transform: scale(1.14);
}

.bg-toy.is-popping :deep(.toy-art) {
  animation: toyClickPop 0.52s var(--ease-out);
}

.toy-reverse {
  animation-direction: reverse;
}

.cursor-glow {
  position: absolute;
  left: var(--mouse-x, 50%);
  top: var(--mouse-y, 50%);
  width: 340px;
  height: 340px;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 186, 112, 0.16) 0%, rgba(240, 140, 70, 0.08) 42%, transparent 70%);
  pointer-events: none;
  z-index: 1;
  transition: left 0.08s linear, top 0.08s linear;
}

.click-spark {
  position: absolute;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  pointer-events: none;
  transform: translate(-50%, -50%);
  animation: clickSpark 0.76s var(--ease-out) forwards;
  box-shadow: 0 0 12px currentColor;
}

.login-grid-bg {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(255, 244, 230, 0.11) 1px, transparent 1px);
  background-size: 24px 24px;
  mask-image: radial-gradient(ellipse at center, black 35%, transparent 82%);
  -webkit-mask-image: radial-gradient(ellipse at center, black 35%, transparent 82%);
  pointer-events: none;
}

.login-ambient {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
  filter: blur(80px);
}

.login-ambient-1 {
  width: 360px;
  height: 360px;
  top: -120px;
  left: -80px;
  background: rgba(244, 160, 84, 0.34);
}

.login-ambient-2 {
  width: 340px;
  height: 340px;
  right: -90px;
  bottom: -110px;
  background: rgba(214, 110, 60, 0.3);
}

.login-wrap {
  position: relative;
  z-index: 2;
  max-width: 520px;
}

.login-card {
  padding: 36px 40px 30px;
  display: flex;
  flex-direction: column;
  gap: 22px;
  border-radius: 34px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow:
    0 50px 110px -36px rgba(0, 0, 0, 0.8),
    0 20px 44px -20px rgba(0, 0, 0, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.32),
    inset 0 -1px 0 rgba(255, 255, 255, 0.05);
  background: linear-gradient(
    150deg,
    rgba(78, 56, 40, 0.6) 0%,
    rgba(36, 26, 20, 0.74) 46%,
    rgba(16, 11, 9, 0.86) 100%
  );
  -webkit-backdrop-filter: blur(40px) saturate(175%);
  backdrop-filter: blur(40px) saturate(175%);
  animation: loginIn 0.45s var(--ease-out);
}

.back-home {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.07);
  color: var(--ink-soft);
  border-radius: var(--radius-pill);
  padding: 6px 14px;
  font-size: 0.78rem;
  font-weight: 700;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.16);
  transition:
    transform 0.18s var(--ease-out),
    background 0.18s var(--ease-out),
    border-color 0.18s var(--ease-out),
    color 0.18s var(--ease-out);
}

.back-home:hover {
  transform: translateY(-1px);
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(255, 255, 255, 0.42);
  color: #fff;
}

.login-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 9px;
}

.brand-mark {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at 30% 24%, rgba(255, 228, 190, 0.36), rgba(255, 255, 255, 0.07) 62%);
  border: 1px solid rgba(255, 255, 255, 0.22);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.34), 0 14px 28px -14px rgba(0, 0, 0, 0.7);
  margin-bottom: 4px;
}

.brand-mark :deep(.toy-art) {
  filter: drop-shadow(0 8px 12px rgba(0, 0, 0, 0.4));
}

.brand-eyebrow {
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--primary);
}

.login-mode-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 0.66rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.07);
  color: var(--ink-soft);
}

.login-mode-pill.mode-admin {
  background: rgba(126, 168, 255, 0.16);
  border-color: rgba(146, 184, 255, 0.36);
  color: #cbdcff;
}

.login-mode-pill.mode-operator {
  background: rgba(255, 196, 130, 0.16);
  border-color: rgba(255, 196, 130, 0.38);
  color: #ffe0b8;
}

.staff-note {
  padding-top: 18px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
  color: var(--ink-muted);
  font-size: 0.84rem;
  text-align: center;
}

/* Tema admin/internal: gradasi ungu-oranye di atas ambience gelap */
.login-page.theme-admin {
  background:
    radial-gradient(ellipse 560px 360px at 10% 8%, rgba(140, 92, 250, 0.32), transparent 60%),
    radial-gradient(ellipse 520px 340px at 88% 92%, rgba(249, 128, 44, 0.32), transparent 60%),
    radial-gradient(ellipse 430px 280px at 82% 12%, rgba(168, 96, 247, 0.2), transparent 58%),
    radial-gradient(ellipse 430px 300px at 18% 88%, rgba(251, 146, 60, 0.2), transparent 58%),
    transparent;
}

.login-page.theme-admin .login-grid-bg {
  background-image: radial-gradient(rgba(226, 214, 255, 0.11) 1px, transparent 1px);
}

.login-page.theme-admin .cursor-glow {
  background: radial-gradient(circle, rgba(150, 110, 250, 0.2) 0%, rgba(249, 130, 60, 0.14) 42%, transparent 70%);
}

.login-page.theme-admin .login-ambient-1 {
  background: rgba(140, 84, 246, 0.34);
}

.login-page.theme-admin .login-ambient-2 {
  background: rgba(249, 130, 56, 0.32);
}

.login-page.theme-admin .brand-mark {
  background: radial-gradient(circle at 30% 24%, rgba(214, 196, 255, 0.32), rgba(255, 190, 130, 0.14) 62%);
  border-color: rgba(206, 186, 255, 0.32);
}

.login-page.theme-admin .brand-eyebrow {
  color: #d8c8ff;
}

.login-page.theme-admin .login-card {
  border-color: rgba(206, 186, 255, 0.24);
  background: linear-gradient(
    150deg,
    rgba(64, 46, 88, 0.58) 0%,
    rgba(32, 22, 34, 0.78) 46%,
    rgba(14, 10, 12, 0.88) 100%
  );
  box-shadow:
    0 50px 110px -36px rgba(0, 0, 0, 0.82),
    0 0 80px -30px rgba(140, 92, 250, 0.5),
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    inset 0 -1px 0 rgba(255, 255, 255, 0.05);
}

.login-page.theme-admin .input:focus {
  border-color: rgba(206, 186, 255, 0.62);
  box-shadow: 0 0 0 4px rgba(140, 92, 250, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.22);
}

.login-page.theme-admin .back-home:hover {
  border-color: rgba(206, 186, 255, 0.55);
  color: #efe6ff;
}

.login-page.theme-admin .login-submit {
  background: linear-gradient(180deg, #ffffff 0%, #f5ecdf 58%, #e7d8c5 100%);
  color: #24170d;
  border-color: rgba(255, 255, 255, 0.85);
  box-shadow:
    0 16px 32px -14px rgba(0, 0, 0, 0.72),
    0 0 36px -10px rgba(160, 110, 255, 0.55),
    inset 0 1px 0 #ffffff,
    inset 0 -1px 0 rgba(122, 86, 46, 0.28);
}

.login-page.theme-admin .login-submit:hover:not(:disabled) {
  background: linear-gradient(180deg, #ffffff 0%, #faf3ea 56%, #efe2d1 100%);
  box-shadow:
    0 20px 40px -14px rgba(0, 0, 0, 0.76),
    0 0 44px -8px rgba(249, 146, 70, 0.55),
    inset 0 1px 0 #ffffff,
    inset 0 -1px 0 rgba(122, 86, 46, 0.28);
}

.login-page.theme-admin .register-link {
  background: rgba(160, 120, 250, 0.2);
  color: #e6d9ff;
}

.login-page.theme-admin .register-link:hover {
  background: rgba(249, 146, 70, 0.2);
  color: #ffe0c2;
}

.login-mode-pill.mode-staff {
  background: linear-gradient(135deg, rgba(150, 104, 250, 0.24), rgba(249, 140, 62, 0.22));
  border-color: rgba(214, 190, 255, 0.36);
  color: #ece2ff;
}

.login-header h1 {
  font-size: 1.85rem;
  line-height: 1.15;
}

.muted {
  color: var(--ink-muted);
  font-size: 0.88rem;
  line-height: 1.55;
  max-width: 330px;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.field label {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--ink-soft);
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

.input.with-icon {
  padding-left: 44px;
}

.input.with-toggle {
  padding-right: 50px;
}

.input {
  width: 100%;
  padding: 13px 18px;
  border: 1px solid rgba(255, 255, 255, 0.17);
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.05) 100%);
  color: var(--ink);
  font-size: 0.9rem;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.16),
    inset 0 -10px 18px rgba(0, 0, 0, 0.18);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
  backdrop-filter: blur(14px) saturate(150%);
  transition:
    border-color 0.2s var(--ease-out),
    box-shadow 0.2s var(--ease-out),
    background 0.2s var(--ease-out);
}

.input::placeholder {
  color: rgba(246, 233, 218, 0.42);
}

.input:focus {
  outline: none;
  border-color: rgba(255, 255, 255, 0.48);
  background: rgba(255, 255, 255, 0.08);
  box-shadow:
    0 0 0 4px rgba(244, 178, 101, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);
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

.login-error {
  background: rgba(248, 113, 113, 0.14);
  border: 1px solid rgba(248, 113, 113, 0.34);
  color: #ffc0b8;
  padding: 11px 16px;
  border-radius: 16px;
  font-size: 0.85rem;
  font-weight: 600;
}

.login-submit {
  width: 100%;
  margin-top: 4px;
  background: linear-gradient(180deg, #ffffff 0%, #f5ecdf 58%, #e7d8c5 100%);
  color: #24170d;
  border-color: rgba(255, 255, 255, 0.85);
  box-shadow:
    0 16px 32px -14px rgba(0, 0, 0, 0.72),
    0 4px 12px -6px rgba(0, 0, 0, 0.36),
    inset 0 1px 0 #ffffff,
    inset 0 -1px 0 rgba(122, 86, 46, 0.28);
}

.login-submit:hover:not(:disabled) {
  background: linear-gradient(180deg, #ffffff 0%, #faf3ea 56%, #efe2d1 100%);
  box-shadow:
    0 22px 42px -14px rgba(0, 0, 0, 0.76),
    0 0 0 4px rgba(255, 255, 255, 0.1),
    inset 0 1px 0 #ffffff,
    inset 0 -1px 0 rgba(122, 86, 46, 0.28);
}

.auth-switch {
  padding-top: 18px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
  color: var(--ink-muted);
  font-size: 0.86rem;
}

.register-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid rgba(255, 214, 160, 0.24);
  border-radius: var(--radius-pill);
  padding: 8px 16px;
  background: rgba(244, 178, 101, 0.16);
  color: #ffe0b8;
  font-size: 0.84rem;
  font-weight: 800;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
  transition:
    transform 0.18s var(--ease-out),
    background 0.18s var(--ease-out),
    color 0.18s var(--ease-out);
}

.register-link:hover {
  transform: translateY(-1px);
  background: rgba(244, 178, 101, 0.26);
  color: #fff3e0;
}

/* ---------- Login dengan Google ---------- */

.auth-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: -4px 0;
  color: var(--ink-muted);
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.auth-divider::before,
.auth-divider::after {
  content: '';
  flex: 1;
  height: 1px;
}

.auth-divider::before {
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.24));
}

.auth-divider::after {
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.24), transparent);
}

.auth-divider span {
  flex: none;
}

.google-signin {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.google-real-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 100%;
}

/* Lapisan tombol resmi Google: transparan & menutupi seluruh tombol kaca di bawahnya. */
.google-real-btn {
  position: absolute;
  inset: 0;
  width: 100%;
  opacity: 0;
  overflow: hidden;
  pointer-events: none;
  cursor: pointer;
  border-radius: 999px;
}

.google-real-btn.is-ready {
  pointer-events: auto;
}

/* Regangkan tombol GIS (40px) agar memenuhi tinggi & lebar tombol kaca (48px). */
.google-real-btn :deep(> div),
.google-real-btn :deep(> div > div) {
  width: 100%;
  height: 100%;
}

.google-real-btn :deep([role='button']) {
  width: 100% !important;
  height: 100% !important;
  min-height: 48px;
  border-radius: 999px !important;
}

/* Di sebagian browser/domain (mis. HTTPS Vercel) GIS merender tombol sebagai
   <iframe> (ukuran asli 402x44 dengan margin negatif), bukan div[role=button].
   Catatan: Chrome tidak meneruskan klik ke iframe bila induknya opacity: 0,
   jadi di mode ini lapisan diberi opacity 0.01 (tetap tak terlihat).
   Isi iframe GIS punya offset 10px kiri dan 2px atas, lalu diskalakan agar
   area klik tombol GIS menutupi seluruh tombol kaca 48px. Pada mode
   div[role=button], iframe bantu GIS dibiarkan apa adanya. */
.google-real-btn.is-iframe {
  opacity: 0.01;
}

.google-real-btn.is-iframe :deep(iframe) {
  position: absolute !important;
  top: -2px !important;
  left: -10px !important;
  width: calc(100% + 20px) !important;
  height: calc(100% + 4px) !important;
  margin: 0 !important;
  border: 0 !important;
  transform: scaleY(1.2);
  transform-origin: top center;
}

.google-btn--visual {
  pointer-events: none;
}

/* Efek hover/tekan/fokus disamakan dengan tombol Google kaca (mode demo). */
.google-real-wrap.is-ready:hover .google-btn--visual {
  transform: translateY(-1px);
  border-color: rgba(255, 255, 255, 0.48);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.08) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.34),
    0 18px 32px -18px rgba(0, 0, 0, 0.76);
}

.google-real-wrap.is-ready:active .google-btn--visual {
  transform: translateY(0);
}

.google-real-wrap:focus-within .google-btn--visual {
  outline: 2px solid rgba(255, 214, 160, 0.85);
  outline-offset: 2px;
}

.google-btn {
  width: 100%;
  min-height: 48px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 11px 18px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.055) 100%);
  color: #fff8ee;
  font-family: var(--font-sans);
  font-size: 0.9rem;
  font-weight: 700;
  letter-spacing: 0.005em;
  cursor: pointer;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.26),
    0 14px 28px -18px rgba(0, 0, 0, 0.72);
  -webkit-backdrop-filter: blur(16px) saturate(150%);
  backdrop-filter: blur(16px) saturate(150%);
  transition:
    transform 0.2s var(--ease-out),
    background 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.google-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  border-color: rgba(255, 255, 255, 0.48);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.08) 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.34),
    0 18px 32px -18px rgba(0, 0, 0, 0.76);
}

.google-btn:active:not(:disabled) {
  transform: translateY(0);
}

.google-btn:focus-visible {
  outline: 2px solid rgba(255, 214, 160, 0.85);
  outline-offset: 2px;
}

.google-btn:disabled {
  opacity: 0.62;
  cursor: default;
}

.google-btn-logo {
  flex: none;
  display: block;
}

.google-btn-spinner {
  flex: none;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.24);
  border-top-color: #fff;
  animation: googleSpin 0.8s linear infinite;
}

.google-note {
  margin: 0;
  text-align: center;
  color: var(--ink-muted);
  font-size: 0.75rem;
  line-height: 1.5;
}

.google-note strong {
  color: #ffd7a3;
  font-weight: 700;
}

.login-page.theme-admin .google-note strong {
  color: #e0d1ff;
}

.login-page.theme-admin .google-btn {
  border-color: rgba(206, 186, 255, 0.28);
  background: linear-gradient(180deg, rgba(190, 170, 255, 0.16) 0%, rgba(255, 255, 255, 0.05) 100%);
}

.login-page.theme-admin .google-btn:hover:not(:disabled) {
  border-color: rgba(206, 186, 255, 0.56);
}

.login-page.theme-admin .google-real-wrap.is-ready:hover .google-btn--visual {
  border-color: rgba(206, 186, 255, 0.56);
  background: linear-gradient(180deg, rgba(190, 170, 255, 0.22) 0%, rgba(255, 255, 255, 0.07) 100%);
}

/* Modal pemilih akun Google mode demo */
.google-demo-overlay {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(8, 5, 4, 0.64);
  -webkit-backdrop-filter: blur(14px) saturate(140%);
  backdrop-filter: blur(14px) saturate(140%);
  animation: googleFade 0.2s ease;
}

.google-demo-modal {
  width: min(100%, 420px);
  max-height: calc(100vh - 40px);
  overflow-y: auto;
  padding: 24px 24px 20px;
  border-radius: 28px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: linear-gradient(
    155deg,
    rgba(72, 52, 38, 0.94) 0%,
    rgba(34, 25, 20, 0.97) 48%,
    rgba(16, 11, 9, 0.99) 100%
  );
  box-shadow:
    0 48px 110px -34px rgba(0, 0, 0, 0.88),
    0 0 70px -34px rgba(244, 160, 86, 0.42),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
  color: var(--ink);
  outline: none;
  animation: googlePop 0.28s var(--ease-out);
}

.login-page.theme-admin .google-demo-modal {
  border-color: rgba(206, 186, 255, 0.24);
  background: linear-gradient(
    155deg,
    rgba(64, 46, 88, 0.94) 0%,
    rgba(32, 22, 34, 0.97) 48%,
    rgba(14, 10, 12, 0.99) 100%
  );
  box-shadow:
    0 48px 110px -34px rgba(0, 0, 0, 0.88),
    0 0 70px -34px rgba(140, 92, 250, 0.5),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.google-demo-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.google-demo-title-wrap {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
}

.google-demo-logo {
  flex: none;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24);
}

.google-demo-eyebrow {
  display: inline-block;
  font-size: 0.64rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #ffd7a3;
}

.login-page.theme-admin .google-demo-eyebrow {
  color: #e0d1ff;
}

.google-demo-head h2 {
  margin: 3px 0 4px;
  font-family: var(--font-display);
  font-size: 1.32rem;
  line-height: 1.15;
  color: var(--ink);
}

.google-demo-head p {
  margin: 0;
  color: var(--ink-muted);
  font-size: 0.82rem;
  line-height: 1.5;
}

.google-demo-close {
  flex: none;
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.07);
  color: var(--ink-soft);
  cursor: pointer;
  transition:
    background 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.google-demo-close:hover {
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(255, 255, 255, 0.42);
  color: #fff;
}

.google-demo-close:focus-visible,
.google-demo-account:focus-visible {
  outline: 2px solid rgba(255, 214, 160, 0.85);
  outline-offset: 2px;
}

.google-demo-accounts {
  margin-top: 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.google-demo-account {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.055);
  color: var(--ink);
  text-align: left;
  cursor: pointer;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
  transition:
    transform 0.18s var(--ease-out),
    background 0.18s ease,
    border-color 0.18s ease;
}

.google-demo-account:hover:not(:disabled) {
  transform: translateY(-1px);
  background: rgba(255, 255, 255, 0.11);
  border-color: rgba(255, 255, 255, 0.38);
}

.google-demo-account:disabled {
  opacity: 0.6;
  cursor: default;
}

.google-demo-avatar {
  flex: none;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #fff;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  box-shadow:
    inset 0 0 0 2px rgba(255, 255, 255, 0.28),
    0 6px 14px -8px rgba(0, 0, 0, 0.7);
}

.google-demo-account-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.google-demo-account-copy strong {
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.google-demo-account-copy small {
  font-size: 0.76rem;
  color: var(--ink-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.google-demo-account > svg {
  flex: none;
  color: var(--ink-muted);
}

.google-demo-sep {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 16px 0 12px;
  color: var(--ink-muted);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.google-demo-sep::before,
.google-demo-sep::after {
  content: '';
  flex: 1;
  height: 1px;
  background: rgba(255, 255, 255, 0.16);
}

.google-demo-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.google-demo-form .input {
  padding-top: 11px;
  padding-bottom: 11px;
}

.google-demo-form .login-submit {
  margin-top: 2px;
}

.google-demo-foot {
  margin: 14px 0 0;
  color: var(--ink-muted);
  font-size: 0.72rem;
  line-height: 1.5;
  text-align: center;
}

@keyframes googleSpin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes googleFade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes googlePop {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes clickSpark {
  from {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
  to {
    opacity: 0;
    transform: translate(calc(-50% + var(--dx, 0px)), calc(-50% + var(--dy, 0px))) scale(0.2);
  }
}

@keyframes toyRun {
  from {
    transform: translateX(-14vw);
  }
  to {
    transform: translateX(114vw);
  }
}

@keyframes toyClickPop {
  0% {
    transform: scale(1) rotate(0deg);
  }
  35% {
    transform: scale(1.22) rotate(-8deg);
  }
  70% {
    transform: scale(0.96) rotate(5deg);
  }
  100% {
    transform: scale(1) rotate(0deg);
  }
}

@keyframes loginIn {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (max-width: 520px) {
  .login-page {
    padding: 24px 0;
  }

  .login-card {
    padding: 28px 22px 24px;
    gap: 19px;
  }

  .login-header h1 {
    font-size: 1.6rem;
  }

  .google-demo-overlay {
    padding: 12px;
  }

  .google-demo-modal {
    padding: 20px 18px 16px;
    border-radius: 24px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .login-card,
  .bg-toy,
  .bg-toy :deep(.toy-art) {
    animation: none;
  }

  .bg-toy.is-popping :deep(.toy-art) {
    animation: none;
  }

  .google-demo-overlay,
  .google-demo-modal,
  .google-btn-spinner {
    animation: none;
  }

  .google-btn,
  .google-demo-account {
    transition: none;
  }
}
</style>
