<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useStore, formatRupiah } from '../composables/useStore.js'
import ToyArt from './ToyArt.vue'
import GlassLensTabs from './GlassLensTabs.vue'

const { state, currentUser, getEffectivePrice, navigate, openLogin, addToCart, openCatalog } = useStore()

const heroSpotlights = computed(() => state.products.slice(0, 4))
const activeHeroIdx = ref(0)
const activeHeroToy = computed(
  () => heroSpotlights.value[activeHeroIdx.value] || state.products[0]
)

const heroPaused = ref(false)
const reduceMotion = ref(false)
const tiltX = ref(0)
const tiltY = ref(0)

const heroGlow = ref({ x: '74%', y: '16%' })
const heroGlowStyle = computed(() => ({
  '--glow-x': heroGlow.value.x,
  '--glow-y': heroGlow.value.y,
}))

const scrollProgress = ref(0)


const productCount = ref(0)
let countRaf = null
let touchStartX = null

let heroTimer = null
let revealObserver = null
let motionQuery = null

const heroTiltStyle = computed(() => {
  if (reduceMotion.value) return {}
  return {
    transform: `perspective(1100px) rotateX(${tiltX.value}deg) rotateY(${tiltY.value}deg)`,
  }
})

function stopHeroTimer() {
  if (heroTimer) {
    window.clearInterval(heroTimer)
    heroTimer = null
  }
}

function startHeroTimer() {
  stopHeroTimer()
  if (reduceMotion.value || heroPaused.value || heroSpotlights.value.length < 2) return
  heroTimer = window.setInterval(() => {
    nextHero()
  }, 4500)
}

function restartHeroTimer() {
  stopHeroTimer()
  startHeroTimer()
}

function nextHero() {
  const total = heroSpotlights.value.length
  if (!total) return
  activeHeroIdx.value = (activeHeroIdx.value + 1) % total
}

function prevHero() {
  const total = heroSpotlights.value.length
  if (!total) return
  activeHeroIdx.value = (activeHeroIdx.value - 1 + total) % total
}

function nextHeroManual() {
  nextHero()
  restartHeroTimer()
}

function prevHeroManual() {
  prevHero()
  restartHeroTimer()
}

function selectHero(idx) {
  activeHeroIdx.value = idx
  restartHeroTimer()
}

function pauseHero() {
  heroPaused.value = true
  stopHeroTimer()
}

function resetTilt() {
  tiltX.value = 0
  tiltY.value = 0
}

function onHeroMouseMove(event) {
  if (reduceMotion.value) return
  const rect = event.currentTarget.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  const px = (event.clientX - rect.left) / rect.width - 0.5
  const py = (event.clientY - rect.top) / rect.height - 0.5
  tiltX.value = Number((-py * 3.5).toFixed(2))
  tiltY.value = Number((px * 4.5).toFixed(2))
}

function onHeroMouseLeave() {
  resetTilt()
  heroPaused.value = false
  restartHeroTimer()
}

function onHeroSpotlight(event) {
  if (reduceMotion.value) return
  const rect = event.currentTarget.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  heroGlow.value = {
    x: `${(((event.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`,
    y: `${(((event.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`,
  }
}

function onScrollProgress() {
  const doc = document.documentElement
  const max = doc.scrollHeight - doc.clientHeight
  scrollProgress.value = max > 0 ? Math.min(100, (doc.scrollTop / max) * 100) : 0
}

function onStageKeydown(event) {
  if (event.key === 'ArrowRight') {
    event.preventDefault()
    nextHeroManual()
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault()
    prevHeroManual()
  }
}

function onStageTouchStart(event) {
  touchStartX = event.changedTouches[0]?.clientX ?? null
}

function onStageTouchEnd(event) {
  if (touchStartX === null) return
  const delta = (event.changedTouches[0]?.clientX ?? touchStartX) - touchStartX
  touchStartX = null
  if (Math.abs(delta) < 42) return
  if (delta < 0) nextHeroManual()
  else prevHeroManual()
}

function animateProductCount() {
  const target = state.products.length
  if (countRaf) {
    cancelAnimationFrame(countRaf)
    countRaf = null
  }
  if (reduceMotion.value || target === 0) {
    productCount.value = target
    return
  }
  const duration = 1100
  const startedAt = performance.now()
  const tick = (now) => {
    const progress = Math.min(1, (now - startedAt) / duration)
    productCount.value = Math.round(target * (1 - Math.pow(1 - progress, 3)))
    if (progress < 1) countRaf = requestAnimationFrame(tick)
    else countRaf = null
  }
  countRaf = requestAnimationFrame(tick)
}

watch(
  () => state.products.length,
  (total) => {
    if (!countRaf) productCount.value = total
  }
)

function addHeroToCart() {
  if (activeHeroToy.value) addToCart(activeHeroToy.value.id)
}

function addToyToCart(toy) {
  if (toy) addToCart(toy.id)
}

function handleMotionChange(event) {
  reduceMotion.value = event.matches
  if (event.matches) {
    stopHeroTimer()
    resetTilt()
    stopTestimonialTimer()
    if (countRaf) {
      cancelAnimationFrame(countRaf)
      countRaf = null
    }
    productCount.value = state.products.length
    document.querySelectorAll('.landing-one .reveal').forEach((el) => {
      el.classList.add('is-visible')
    })
  } else {
    startHeroTimer()
    startTestimonialTimer()
  }
}

async function initScrollReveal() {
  await nextTick()
  const elements = Array.from(document.querySelectorAll('.landing-one .reveal'))
  if (!elements.length) return

  if (reduceMotion.value || !('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('is-visible'))
    return
  }

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-visible')
        revealObserver?.unobserve(entry.target)
      })
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  )

  elements.forEach((el, index) => {
    el.style.setProperty('--reveal-delay', `${(index % 6) * 70}ms`)
    revealObserver.observe(el)
  })
}

onMounted(() => {
  motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') || null
  reduceMotion.value = Boolean(motionQuery?.matches)
  motionQuery?.addEventListener?.('change', handleMotionChange)
  startHeroTimer()
  initScrollReveal()
  animateProductCount()
  startTestimonialTimer()
  window.addEventListener('keydown', onWindowKeydown)
  window.addEventListener('scroll', onScrollProgress, { passive: true })
  window.addEventListener('resize', onScrollProgress)
  onScrollProgress()
})

onUnmounted(() => {
  stopHeroTimer()
  stopTestimonialTimer()
  revealObserver?.disconnect()
  revealObserver = null
  motionQuery?.removeEventListener?.('change', handleMotionChange)
  motionQuery = null
  if (countRaf) cancelAnimationFrame(countRaf)
  countRaf = null
  window.removeEventListener('keydown', onWindowKeydown)
  window.removeEventListener('scroll', onScrollProgress)
  window.removeEventListener('resize', onScrollProgress)
  document.body.style.overflow = ''
})

const sortMode = ref('sold')
const sortItems = [
  { value: 'sold', label: 'Terlaris', icon: 'fire' },
  { value: 'rating', label: 'Rating Tertinggi', icon: 'star' },
  { value: 'price', label: 'Harga Terendah', icon: 'tag' },
]

const topProducts = computed(() => {
  const list = [...state.products]
  if (sortMode.value === 'rating') {
    list.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.sold || 0) - (a.sold || 0))
  } else if (sortMode.value === 'price') {
    list.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b))
  } else {
    list.sort((a, b) => (b.sold || 0) - (a.sold || 0))
  }
  return list.slice(0, 4)
})

/* ---------- Quick view ---------- */
const quickViewToy = ref(null)

function openQuickView(toy) {
  if (!toy) return
  quickViewToy.value = toy
  heroPaused.value = true
  stopHeroTimer()
}

function closeQuickView() {
  quickViewToy.value = null
  heroPaused.value = false
  restartHeroTimer()
}

function onWindowKeydown(event) {
  if (event.key !== 'Escape') return
  if (quickViewToy.value) closeQuickView()
}

watch(quickViewToy, (toy) => {
  document.body.style.overflow = toy ? 'hidden' : ''
})

/* ---------- Testimoni berputar ---------- */
const testimonials = [
  {
    quote:
      'Anak saya yang usia 5 tahun langsung betah berjam-jam dengan balok kayunya. Finishing halus, warna lembut, dan yang paling penting aman dimasukkan ke mulut.',
    name: 'Ratna Prameswari',
    role: 'Ibu dua anak • Bandung',
    rating: 5,
  },
  {
    quote:
      'Pesan Jumat sore, Senin pagi sudah sampai Surabaya dalam keadaan rapi. Bungkus kadonya cantik sekali, anak senang saat membukanya di hari ulang tahun.',
    name: 'Bagus Hermawan',
    role: 'Ayah satu anak • Surabaya',
    rating: 5,
  },
  {
    quote:
      'Saya suka cara toko ini mengelompokkan mainan per kategori dan usia. Tidak perlu menebak-nebak lagi, tinggal telusuri katalognya dan pilih yang paling relevan.',
    name: 'Melati Anggraini',
    role: 'Guru PAUD • Yogyakarta',
    rating: 5,
  },
]

const activeTestimonial = ref(0)
let testimonialTimer = null

function startTestimonialTimer() {
  stopTestimonialTimer()
  if (reduceMotion.value) return
  testimonialTimer = window.setInterval(() => {
    activeTestimonial.value = (activeTestimonial.value + 1) % testimonials.length
  }, 6500)
}

function stopTestimonialTimer() {
  if (testimonialTimer) {
    window.clearInterval(testimonialTimer)
    testimonialTimer = null
  }
}

function selectTestimonial(index) {
  activeTestimonial.value = index
  startTestimonialTimer()
}

const categoryCards = [
  { name: 'Edukatif', art: 'puzzle', desc: 'Motorik, puzzle & sensorik' },
  { name: 'Konstruksi', art: 'blocks', desc: 'Balok kayu & rel kereta' },
  { name: 'Boneka & Plush', art: 'bear', desc: 'Material lembut & aman' },
  { name: 'Action Figure', art: 'rocket', desc: 'Antariksa & figur koleksi' },
  { name: 'Kendaraan & RC', art: 'rccar', desc: 'Kendali jarak jauh presisi' },
  { name: 'Board Game', art: 'boardgame', desc: 'Permainan strategi keluarga' },
]

const trustHighlights = [
  { title: 'Standar SNI & EN-71', sub: 'Cat berbasis air & bebas BPA', icon: 'shield' },
  { title: 'Layanan Bungkus Kado', sub: 'Lengkap dengan kartu ucapan', icon: 'gift' },
  { title: 'Garansi Tukar 7 Hari', sub: 'Jaminan kualitas produk utuh', icon: 'refresh' },
  { title: 'Pengiriman Terjaga', sub: 'Kemasan aman ke seluruh Indonesia', icon: 'truck' },
]

const shoppingSteps = computed(() => [
  {
    badge: 'Akses Akun',
    title: 'Masuk sebagai Pelanggan',
    desc: 'Masuk lewat tombol Masuk di beranda untuk berbelanja sebagai pelanggan. Akses Admin dan Owner tersedia lewat logo kecil di footer.',
    icon: 'user',
  },
  {
    badge: currentUser.value ? 'Kurasi & Kupon' : 'Kurasi & Belanja',
    title: currentUser.value ? 'Pilih Koleksi & Promo' : 'Pilih Koleksi',
    desc: currentUser.value
      ? `Telusuri berdasarkan kategori dan rentang usia, lalu manfaatkan kode kupon ${state.settings.promoCode || 'CERIA10'} saat checkout.`
      : 'Telusuri berdasarkan kategori dan rentang usia, lalu pilih koleksi mainan yang sesuai.',
    icon: 'sparkles',
  },
  {
    badge: 'Pengemasan',
    title: 'Kirim Cepat & Rapi',
    desc: 'Setiap pesanan dikemas rapi dengan pelindung ganda dan gratis ongkos kirim sesuai ketentuan minimum belanja.',
    icon: 'package',
  },
])

function countByCategory(catName) {
  return state.products.filter((p) => p.category === catName).length
}

function discountPct(toy) {
  const effective = getEffectivePrice(toy)
  if (!toy?.originalPrice || toy.originalPrice <= effective) return 0
  return Math.round(((toy.originalPrice - effective) / toy.originalPrice) * 100)
}

function goShop() {
  if (currentUser.value?.role === 'user') {
    navigate('products')
    return
  }
  openLogin('user')
}
</script>

<template>
  <div class="landing-one">
    <div class="scroll-progress" aria-hidden="true">
      <span :style="{ width: `${scrollProgress}%` }" />
    </div>

    <section class="hero-section" :style="heroGlowStyle" @mousemove="onHeroSpotlight">
      <div class="hero-ambient" />
      <div class="hero-spotlight" aria-hidden="true" />

      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="eyebrow-pill">
            <span class="eyebrow-dot" />
            <span>Kurasi Mainan Edukatif &amp; Berstandar SNI</span>
          </span>

          <h1>
            Wujudkan <em class="editorial-accent">Imajinasi</em> &amp; Ruang Bermain yang Bermakna
          </h1>

          <p class="hero-desc">
            <span v-if="currentUser">{{ state.settings.bannerText }} </span>
            Mulai dari balok kayu Montessori hingga perangkat STEM interaktif yang dirancang selaras dengan setiap tahap usia.
          </p>

          <div class="hero-cta">
            <button class="btn btn-primary btn-lg" @click="goShop">
              <span>{{ currentUser ? 'Buka Katalog Toko' : 'Jelajahi Katalog' }}</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
            <button class="btn btn-outline btn-lg" @click="navigate('landing-2')">
              Panduan Usia &amp; Edukasi
            </button>
          </div>

          <div class="hero-stats">
            <div class="stat-pill">
              <strong class="tabular-nums">{{ productCount }}+</strong>
              <span>Koleksi Terkurasi</span>
            </div>
            <div class="stat-divider" />
            <div class="stat-pill">
              <strong class="tabular-nums">4.9 / 5</strong>
              <span>Rating Keluarga</span>
            </div>
            <div class="stat-divider" />
            <div class="stat-pill">
              <strong>100% SNI</strong>
              <span>Material Non-Toksik</span>
            </div>
          </div>
        </div>

        <div class="hero-stage-wrap" v-if="activeHeroToy">
          <div
            class="hero-stage card"
            :style="heroTiltStyle"
            tabindex="0"
            role="group"
            aria-roledescription="carousel"
            aria-label="Sorotan koleksi mainan"
            @mouseenter="pauseHero"
            @mousemove="onHeroMouseMove"
            @mouseleave="onHeroMouseLeave"
            @keydown="onStageKeydown"
            @touchstart.passive="onStageTouchStart"
            @touchend.passive="onStageTouchEnd"
          >
            <div class="stage-top">
              <span class="badge badge-mint">{{ activeHeroToy.badge }}</span>
              <span class="badge badge-slate">{{ activeHeroToy.ageRange }}</span>
            </div>

            <div
              class="stage-visual"
              role="button"
              tabindex="0"
              :aria-label="`Lihat detail cepat ${activeHeroToy.name}`"
              title="Lihat detail cepat"
              @click="openQuickView(activeHeroToy)"
              @keydown.enter.prevent="openQuickView(activeHeroToy)"
              @keydown.space.prevent="openQuickView(activeHeroToy)"
            >
              <Transition name="toy-pop" mode="out-in">
                <div :key="activeHeroToy.id" class="stage-pedestal">
                  <img
                    v-if="activeHeroToy.image"
                    :src="activeHeroToy.image"
                    :alt="activeHeroToy.name"
                    class="stage-img"
                  />
                  <ToyArt v-else :type="activeHeroToy.svgKey" :size="160" />
                </div>
              </Transition>
              <span class="stage-hint">Detail cepat</span>
            </div>

            <div v-if="!reduceMotion && heroSpotlights.length > 1" class="stage-progress" aria-hidden="true">
              <span
                :key="activeHeroIdx"
                class="stage-progress-fill"
                :class="{ paused: heroPaused }"
              />
            </div>

            <div class="stage-meta">
              <div class="stage-meta-row">
                <small>{{ activeHeroToy.category }}</small>
                <span class="stage-rating tabular-nums">&#9733; {{ activeHeroToy.rating }} &bull; {{ activeHeroToy.sold }} terjual</span>
              </div>
              <h3>{{ activeHeroToy.name }}</h3>
              <div class="stage-bottom-row">
                <div class="stage-price tabular-nums">
                  <strong>{{ formatRupiah(getEffectivePrice(activeHeroToy)) }}</strong>
                  <span
                    v-if="currentUser && activeHeroToy.originalPrice > getEffectivePrice(activeHeroToy)"
                    class="strike"
                  >
                    {{ formatRupiah(activeHeroToy.originalPrice) }}
                  </span>
                </div>
                <button type="button" class="btn btn-dark btn-sm stage-add" @click="addHeroToCart">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="9" cy="21" r="1" />
                    <circle cx="20" cy="21" r="1" />
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                  </svg>
                  Tambah
                </button>
              </div>
            </div>

            <div class="hero-controls">
              <button
                type="button"
                class="hero-nav-btn"
                aria-label="Mainan sebelumnya"
                @click="prevHeroManual"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <span class="hero-counter" aria-live="polite">{{ activeHeroIdx + 1 }} / {{ heroSpotlights.length }}</span>
              <button
                type="button"
                class="hero-nav-btn"
                aria-label="Mainan berikutnya"
                @click="nextHeroManual"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

            <div class="stage-switcher">
              <button
                v-for="(toy, idx) in heroSpotlights"
                :key="toy.id"
                type="button"
                class="switch-thumb"
                :class="{ active: idx === activeHeroIdx }"
                :title="toy.name"
                :aria-label="`Pilih ${toy.name}`"
                :aria-pressed="idx === activeHeroIdx"
                @click="selectHero(idx)"
              >
                <img v-if="toy.image" :src="toy.image" :alt="toy.name" class="switch-img" />
                <ToyArt v-else :type="toy.svgKey" :size="30" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="container trust-strip">
        <div v-for="t in trustHighlights" :key="t.title" class="trust-card reveal">
          <div class="trust-icon">
            <svg v-if="t.icon === 'shield'" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
            <svg v-else-if="t.icon === 'gift'" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 12 20 22 4 22 4 12" />
              <rect x="2" y="7" width="20" height="5" />
              <line x1="12" y1="22" x2="12" y2="7" />
              <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
              <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
            </svg>
            <svg v-else-if="t.icon === 'refresh'" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            <svg v-else width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <rect x="1" y="3" width="15" height="13" />
              <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
              <circle cx="5.5" cy="18.5" r="2.5" />
              <circle cx="18.5" cy="18.5" r="2.5" />
            </svg>
          </div>
          <div>
            <strong>{{ t.title }}</strong>
            <small>{{ t.sub }}</small>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head reveal">
          <div>
            <span class="badge badge-slate">Kategori Pilihan</span>
            <h2>Jelajahi Dunia Bermain</h2>
          </div>
          <button class="btn btn-outline btn-sm" @click="goShop">
            Lihat Semua Koleksi &rarr;
          </button>
        </div>

        <div class="cat-grid">
          <button
            v-for="cat in categoryCards"
            :key="cat.name"
            class="card cat-card reveal"
            :aria-label="`Lihat katalog kategori ${cat.name}`"
            @click="openCatalog(cat.name)"
          >
            <div class="cat-icon">
              <ToyArt :type="cat.art" :size="52" />
            </div>
            <h3>{{ cat.name }}</h3>
            <p>{{ cat.desc }}</p>
            <span class="cat-count tabular-nums">{{ countByCategory(cat.name) }} Produk</span>
          </button>
        </div>
      </div>
    </section>

    <section class="section soft-band">
      <div class="container">
        <div class="section-head reveal">
          <div>
            <span class="badge badge-amber">Favorit Keluarga</span>
            <h2>Koleksi Paling Diminati</h2>
          </div>
          <div class="head-actions">
            <GlassLensTabs
              class="sort-lens"
              :items="sortItems"
              v-model="sortMode"
              aria-label="Urutkan koleksi"
              variant="compact"
              lens="frosted"
            />
            <button v-if="currentUser" class="btn btn-outline btn-sm" @click="navigate('landing-3')">
              Paket Kado &rarr;
            </button>
          </div>
        </div>

        <Transition name="grid-fade" mode="out-in">
          <div :key="sortMode" class="grid-4">
            <article v-for="toy in topProducts" :key="toy.id" class="card best-card">
              <div
                class="best-art"
                role="button"
                tabindex="0"
                :aria-label="`Lihat detail ${toy.name}`"
                @click="openQuickView(toy)"
                @keydown.enter.prevent="openQuickView(toy)"
                @keydown.space.prevent="openQuickView(toy)"
              >
                <span class="badge badge-slate best-badge">{{ toy.badge }}</span>
                <span v-if="currentUser && discountPct(toy) > 0" class="badge badge-coral best-disc tabular-nums">
                  -{{ discountPct(toy) }}%
                </span>
                <img v-if="toy.image" :src="toy.image" :alt="toy.name" class="best-img" />
                <ToyArt v-else :type="toy.svgKey" :size="108" />
                <span class="best-hint">Detail cepat</span>
              </div>
              <div class="best-body">
                <div class="best-meta">
                  <span>{{ toy.category }}</span>
                  <span class="rating-chip">&#9733; {{ toy.rating }}</span>
                </div>
                <h3>
                  <button type="button" class="best-title" @click="openQuickView(toy)">{{ toy.name }}</button>
                </h3>
                <p class="best-age">Usia {{ toy.ageRange }} &bull; Terjual {{ toy.sold }}</p>
                <div class="best-footer">
                  <div class="best-price tabular-nums">
                    <strong>{{ formatRupiah(getEffectivePrice(toy)) }}</strong>
                    <span
                      v-if="currentUser && toy.originalPrice > getEffectivePrice(toy)"
                      class="strike-sm"
                    >
                      {{ formatRupiah(toy.originalPrice) }}
                    </span>
                  </div>
                  <button class="btn btn-outline btn-sm" @click="addToyToCart(toy)">
                    Tambah
                  </button>
                </div>
              </div>
            </article>
          </div>
        </Transition>
      </div>
    </section>

    <section class="section testimonial-section">
      <div class="container testimonial-grid">
        <div class="testimonial-copy reveal">
          <span class="badge badge-slate">Kata Keluarga</span>
          <h2>Cerita dari Rumah yang Bermain</h2>
          <p>
            Ribuan keluarga mempercayakan momen bermain anak pada koleksi yang kami
            kurasi. Geser atau pilih cerita di samping.
          </p>
          <div class="testimonial-nav">
            <button
              v-for="(item, idx) in testimonials"
              :key="item.name"
              type="button"
              class="testimonial-dot"
              :class="{ active: idx === activeTestimonial }"
              :aria-label="`Cerita ${idx + 1}`"
              :aria-pressed="idx === activeTestimonial"
              @click="selectTestimonial(idx)"
            />
          </div>
        </div>

        <div
          class="testimonial-card card reveal"
          @mouseenter="stopTestimonialTimer"
          @mouseleave="startTestimonialTimer"
        >
          <Transition name="quote-fade" mode="out-in">
            <blockquote :key="activeTestimonial" class="testimonial-quote">
              <span class="quote-mark" aria-hidden="true">&ldquo;</span>
              <p>{{ testimonials[activeTestimonial].quote }}</p>
              <footer>
                <div class="quote-avatar" aria-hidden="true">
                  {{ testimonials[activeTestimonial].name.charAt(0) }}
                </div>
                <div>
                  <strong>{{ testimonials[activeTestimonial].name }}</strong>
                  <small>{{ testimonials[activeTestimonial].role }}</small>
                </div>
                <span class="quote-stars" aria-hidden="true">
                  {{ '\u2605'.repeat(testimonials[activeTestimonial].rating) }}
                </span>
              </footer>
            </blockquote>
          </Transition>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="steps-card card reveal">
          <div class="steps-head">
            <span class="badge badge-slate">Layanan {{ state.settings.storeName }}</span>
            <h2>Pengalaman Belanja yang Terkurasi &amp; Praktis</h2>
          </div>

          <div class="grid-3 steps-grid">
            <div v-for="step in shoppingSteps" :key="step.title" class="step-item reveal">
              <div class="step-top">
                <div class="step-icon">
                  <svg v-if="step.icon === 'user'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <svg v-else-if="step.icon === 'sparkles'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="9" cy="21" r="1" />
                    <circle cx="20" cy="21" r="1" />
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                  </svg>
                  <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                    <line x1="12" y1="22.08" x2="12" y2="12" />
                  </svg>
                </div>
                <span class="step-tag">{{ step.badge }}</span>
              </div>
              <h3>{{ step.title }}</h3>
              <p>{{ step.desc }}</p>
            </div>
          </div>

          <div class="steps-cta">
            <button class="btn btn-primary btn-lg" @click="openLogin('user')">
              {{ currentUser?.role === 'user' ? 'Masuk ke Area Toko' : 'Masuk sebagai Pelanggan' }}
            </button>
            <button class="btn btn-outline btn-lg" @click="navigate('landing-4')">
              Kenali Toko &amp; Cabang
            </button>
          </div>
        </div>
      </div>
    </section>

    <Teleport to="body">
      <Transition name="quick-fade">
        <div v-if="quickViewToy" class="quick-backdrop" @click.self="closeQuickView">
          <div class="quick-modal" role="dialog" aria-modal="true" :aria-label="quickViewToy.name">
            <button type="button" class="quick-close" aria-label="Tutup detail" @click="closeQuickView">
              &times;
            </button>

            <div class="quick-visual">
              <img v-if="quickViewToy.image" :src="quickViewToy.image" :alt="quickViewToy.name" />
              <ToyArt v-else :type="quickViewToy.svgKey" :size="150" />
              <span class="badge badge-mint quick-badge">{{ quickViewToy.badge }}</span>
            </div>

            <div class="quick-content">
              <div class="quick-meta">
                <span>{{ quickViewToy.category }} &bull; {{ quickViewToy.ageRange }}</span>
                <span class="rating-chip">&#9733; {{ quickViewToy.rating }} &bull; {{ quickViewToy.sold }} terjual</span>
              </div>
              <h2>{{ quickViewToy.name }}</h2>
              <p class="quick-desc">{{ quickViewToy.description }}</p>

              <div class="quick-facts">
                <div>
                  <small>Stok tersedia</small>
                  <strong class="tabular-nums">{{ quickViewToy.stock }} pcs</strong>
                </div>
                <div>
                  <small>Harga</small>
                  <strong class="tabular-nums">{{ formatRupiah(getEffectivePrice(quickViewToy)) }}</strong>
                </div>
                <div>
                  <small>Keamanan</small>
                  <strong>SNI &bull; BPA-Free</strong>
                </div>
              </div>

              <div class="quick-actions">
                <button
                  type="button"
                  class="btn btn-primary"
                  :disabled="quickViewToy.stock <= 0"
                  @click="addToyToCart(quickViewToy)"
                >
                  {{ quickViewToy.stock > 0 ? 'Tambah ke Keranjang' : 'Stok Habis' }}
                </button>
                <button type="button" class="btn btn-outline" @click="closeQuickView(); goShop()">
                  Lihat Katalog
                </button>
              </div>

              <p class="quick-note">
                Gratis bungkus kado &amp; garansi tukar 7 hari untuk setiap pesanan.
              </p>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.hero-section {
  position: relative;
  overflow: hidden;
  background: transparent;
  padding: 78px 0 56px;
  border-bottom: none;
}

.hero-ambient {
  position: absolute;
  width: 820px;
  height: 820px;
  top: -320px;
  right: -180px;
  border-radius: 50%;
  background:
    radial-gradient(circle at 42% 42%, rgba(255, 200, 150, 0.26) 0%, rgba(214, 136, 100, 0.12) 36%, transparent 68%);
  filter: blur(44px);
  pointer-events: none;
  animation: floatSlow 11s ease-in-out infinite;
}

.hero-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1.12fr 0.88fr;
  gap: 56px;
  align-items: center;
}

.eyebrow-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 16px;
  border-radius: var(--radius-pill);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.05) 100%);
  -webkit-backdrop-filter: blur(20px) saturate(170%);
  backdrop-filter: blur(20px) saturate(170%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), 0 14px 28px -18px rgba(0, 0, 0, 0.6);
  font-size: 0.69rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #ffe2bd;
}

.eyebrow-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--primary);
  box-shadow: 0 0 12px rgba(244, 178, 101, 0.9);
  animation: pulseRing 2.2s ease-out infinite;
}

.hero-copy h1 {
  font-size: clamp(2.7rem, 5vw, 4.2rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1.03;
  margin: 24px 0 20px;
  color: #fffaf4;
  text-shadow: 0 18px 50px rgba(0, 0, 0, 0.45);
  text-wrap: balance;
}

.editorial-accent {
  font-style: normal;
  font-weight: 800;
  color: #f7bd82;
  background: linear-gradient(104deg, #ffeacb 0%, #f9c48c 46%, #f39f7c 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  display: inline-block;
  transition: transform 0.3s var(--ease-out), filter 0.3s var(--ease-out);
}

.hero-copy:hover .editorial-accent {
  transform: translateY(-2px) rotate(-1deg);
  filter: drop-shadow(0 6px 18px rgba(244, 160, 86, 0.45));
}

.hero-desc {
  font-size: 1.02rem;
  color: rgba(252, 242, 232, 0.84);
  max-width: 540px;
  line-height: 1.72;
}

.hero-cta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 32px 0 34px;
}

.hero-stats {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 26px;
  padding: 16px 26px;
  background: linear-gradient(140deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.055) 50%, rgba(255, 255, 255, 0.08) 100%);
  -webkit-backdrop-filter: blur(24px) saturate(175%);
  backdrop-filter: blur(24px) saturate(175%);
  border: 1px solid rgba(255, 255, 255, 0.17);
  border-radius: 24px;
  box-shadow:
    0 24px 48px -26px rgba(0, 0, 0, 0.68),
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    inset 0 -1px 0 rgba(255, 255, 255, 0.05);
}

.stat-pill {
  transition: transform 0.22s var(--ease-out);
}

.stat-pill:hover {
  transform: translateY(-2px);
}

.stat-pill strong {
  display: block;
  font-family: var(--font-display);
  font-size: 1.36rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #fff8ee;
  line-height: 1.15;
}

.stat-pill span {
  font-size: 0.73rem;
  color: rgba(252, 240, 226, 0.74);
  font-weight: 500;
}

.stat-divider {
  width: 1px;
  height: 30px;
  background: rgba(255, 255, 255, 0.16);
}

.hero-stage-wrap {
  perspective: 1100px;
}

.hero-stage {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-shadow:
    0 44px 90px -34px rgba(0, 0, 0, 0.78),
    0 18px 40px -20px rgba(0, 0, 0, 0.5),
    0 0 70px -28px rgba(244, 160, 86, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    inset 0 -1px 0 rgba(255, 255, 255, 0.05);
  border-radius: 30px;
  background: linear-gradient(
    145deg,
    rgba(255, 255, 255, 0.19) 0%,
    rgba(255, 255, 255, 0.075) 34%,
    rgba(255, 255, 255, 0.035) 66%,
    rgba(255, 255, 255, 0.1) 100%
  );
  -webkit-backdrop-filter: blur(30px) saturate(180%) brightness(1.05);
  backdrop-filter: blur(30px) saturate(180%) brightness(1.05);
  border: 1px solid rgba(255, 255, 255, 0.2);
  transform-style: preserve-3d;
  transition: box-shadow 0.28s var(--ease-out);
}

.hero-stage:hover {
  box-shadow:
    0 52px 100px -34px rgba(0, 0, 0, 0.82),
    0 22px 46px -20px rgba(0, 0, 0, 0.5),
    0 0 90px -24px rgba(244, 160, 86, 0.6),
    inset 0 1px 0 rgba(255, 255, 255, 0.36),
    inset 0 -1px 0 rgba(255, 255, 255, 0.06);
}

.stage-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stage-visual {
  position: relative;
  height: 236px;
  border-radius: 20px;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.13) 0%, rgba(255, 255, 255, 0.035) 100%);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 -18px 34px rgba(0, 0, 0, 0.2);
  display: grid;
  place-items: center;
  overflow: hidden;
}

.stage-pedestal {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  transition: transform 0.35s var(--ease-out);
}

.stage-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 14px;
}

.hero-stage:hover .stage-pedestal {
  transform: translateY(-4px) scale(1.03);
}

.toy-pop-enter-active,
.toy-pop-leave-active {
  transition: opacity 0.18s var(--ease-out), transform 0.22s var(--ease-out);
}

.toy-pop-enter-from {
  opacity: 0;
  transform: scale(0.95) translateY(6px);
}

.toy-pop-leave-to {
  opacity: 0;
  transform: scale(0.97) translateY(-4px);
}

.stage-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.stage-meta small {
  color: var(--ink-muted);
  font-weight: 600;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.stage-rating {
  font-size: 0.76rem;
  font-weight: 600;
  color: #ffd8a6;
}

.stage-meta h3 {
  font-size: 1.15rem;
  margin: 6px 0 10px;
}

.stage-bottom-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.stage-price {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.stage-price strong {
  font-size: 1.24rem;
  font-weight: 700;
  color: var(--ink);
}

.strike {
  text-decoration: line-through;
  color: var(--ink-muted);
  font-size: 0.84rem;
}

.hero-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: -4px;
}

.hero-nav-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: var(--ink);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 8px 18px -12px rgba(0, 0, 0, 0.6);
  display: grid;
  place-items: center;
  transition: transform 0.2s var(--ease-out), background 0.2s var(--ease-out), color 0.2s var(--ease-out), border-color 0.2s var(--ease-out);
}

.hero-nav-btn:hover {
  background: linear-gradient(180deg, #ffffff 0%, #f1e7da 100%);
  color: #24170d;
  border-color: rgba(255, 255, 255, 0.7);
  transform: translateY(-1px);
}

.hero-nav-btn:active {
  transform: translateY(0) scale(0.96);
}

.hero-counter {
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--ink-muted);
  letter-spacing: 0.04em;
}

.stage-switcher {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.11);
}

.switch-thumb {
  height: 54px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  display: grid;
  place-items: center;
  transition: transform 0.2s var(--ease-out), border-color 0.2s var(--ease-out), background 0.2s var(--ease-out), box-shadow 0.2s var(--ease-out);
  overflow: hidden;
}

.switch-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.switch-thumb:hover {
  border-color: rgba(255, 255, 255, 0.4);
  transform: translateY(-2px);
}

.switch-thumb.active {
  border-color: rgba(255, 255, 255, 0.8);
  background: rgba(255, 255, 255, 0.12);
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.16), 0 10px 20px -10px rgba(0, 0, 0, 0.6);
}

.trust-strip {
  position: relative;
  z-index: 1;
  margin-top: 46px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.trust-card {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 16px 18px;
  border-radius: 22px;
  background: linear-gradient(140deg, rgba(255, 255, 255, 0.13) 0%, rgba(255, 255, 255, 0.045) 55%, rgba(255, 255, 255, 0.07) 100%);
  -webkit-backdrop-filter: blur(24px) saturate(170%);
  backdrop-filter: blur(24px) saturate(170%);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 20px 44px -26px rgba(0, 0, 0, 0.66), inset 0 1px 0 rgba(255, 255, 255, 0.24);
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.22s var(--ease-out), box-shadow 0.22s var(--ease-out);
}

.trust-card:hover {
  background: linear-gradient(140deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.07) 55%, rgba(255, 255, 255, 0.1) 100%);
  border-color: rgba(255, 255, 255, 0.3);
  transform: translateY(-3px);
  box-shadow: 0 26px 50px -26px rgba(0, 0, 0, 0.72), 0 0 34px -14px rgba(244, 160, 86, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.trust-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 25%, rgba(255, 226, 186, 0.3), rgba(255, 255, 255, 0.07) 62%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #ffd7a5;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  transition: transform 0.22s var(--ease-out), background 0.22s var(--ease-out), color 0.22s var(--ease-out);
}

.trust-card:hover .trust-icon {
  transform: translateY(-2px) scale(1.08) rotate(-4deg);
}

.trust-card strong {
  display: block;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--ink);
  line-height: 1.2;
}

.trust-card small {
  display: block;
  font-size: 0.73rem;
  color: var(--ink-muted);
  margin-top: 2px;
}

.section {
  padding: 76px 0;
}

.soft-band {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.024) 0%, rgba(255, 255, 255, 0.006) 50%, rgba(255, 255, 255, 0.02) 100%);
  border-top: 1px solid rgba(255, 255, 255, 0.055);
  border-bottom: 1px solid rgba(255, 255, 255, 0.055);
}

.section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 34px;
  flex-wrap: wrap;
}

.section-head h2 {
  font-size: clamp(1.85rem, 3vw, 2.55rem);
  margin-top: 12px;
  color: #fffaf3;
}

.cat-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 16px;
}

.cat-card {
  padding: 22px 14px 18px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 9px;
  transition: transform 0.24s var(--ease-out), box-shadow 0.24s var(--ease-out), border-color 0.24s var(--ease-out);
}

.cat-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md), 0 0 40px -16px rgba(244, 160, 86, 0.55);
  border-color: rgba(255, 255, 255, 0.32);
}

.cat-card:hover :deep(.toy-art) {
  transform: scale(1.06);
}

.cat-icon {
  width: 78px;
  height: 78px;
  border-radius: 24px;
  background: radial-gradient(circle at 30% 22%, rgba(255, 232, 200, 0.28), rgba(255, 255, 255, 0.06) 62%);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 12px 24px -16px rgba(0, 0, 0, 0.6);
  display: grid;
  place-items: center;
}

.cat-card h3 {
  font-size: 0.94rem;
  transition: color 0.22s var(--ease-out);
}

.cat-card:hover h3 {
  color: var(--primary-dark);
}

.cat-card p {
  font-size: 0.77rem;
  color: var(--ink-muted);
  line-height: 1.45;
  flex: 1;
}

.cat-count {
  font-size: 0.69rem;
  font-weight: 600;
  color: var(--ink-soft);
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  padding: 2px 10px;
  border-radius: 999px;
  margin-top: 2px;
}

.best-card {
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: transform 0.24s var(--ease-out), box-shadow 0.24s var(--ease-out), border-color 0.24s var(--ease-out);
}

.best-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md), 0 0 40px -16px rgba(244, 160, 86, 0.5);
  border-color: rgba(255, 255, 255, 0.32);
}

.best-card:hover :deep(.toy-art) {
  transform: scale(1.06);
}

.best-art {
  position: relative;
  height: 184px;
  background: linear-gradient(165deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.03) 100%);
  display: grid;
  place-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
  overflow: hidden;
}

.best-art::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 35%, rgba(255, 255, 255, 0.45), transparent 65%);
  transform: translateX(-120%);
  transition: transform 0.8s var(--ease-out);
  pointer-events: none;
}

.best-card:hover .best-art::after {
  transform: translateX(120%);
}

.best-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.25s var(--ease-out);
}

.best-card:hover .best-img {
  transform: scale(1.06);
}

.best-badge {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 2;
  background: rgba(16, 11, 9, 0.58);
  -webkit-backdrop-filter: blur(12px) saturate(150%);
  backdrop-filter: blur(12px) saturate(150%);
  color: #fff4e6;
  border-color: rgba(255, 255, 255, 0.22);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
}

.best-disc {
  position: absolute;
  top: 12px;
  right: 12px;
}

.best-body {
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  flex: 1;
}

.best-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.74rem;
  color: var(--ink-muted);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.rating-chip {
  color: #ffd08e;
}

.best-body h3 {
  font-size: 0.98rem;
  line-height: 1.38;
}

.best-age {
  font-size: 0.78rem;
  color: var(--ink-muted);
}

.best-footer {
  margin-top: auto;
  padding-top: 13px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.best-price {
  display: flex;
  flex-direction: column;
}

.best-price strong {
  color: var(--ink);
  font-size: 1.04rem;
  font-weight: 700;
  line-height: 1.15;
}

.strike-sm {
  text-decoration: line-through;
  color: var(--ink-muted);
  font-size: 0.74rem;
}

.steps-card {
  padding: 50px 42px;
  background: linear-gradient(
    150deg,
    rgba(255, 255, 255, 0.15) 0%,
    rgba(255, 255, 255, 0.055) 38%,
    rgba(255, 255, 255, 0.03) 66%,
    rgba(255, 255, 255, 0.08) 100%
  );
  -webkit-backdrop-filter: blur(30px) saturate(175%);
  backdrop-filter: blur(30px) saturate(175%);
  border-radius: 34px;
}

.steps-head {
  text-align: center;
  margin-bottom: 36px;
}

.steps-head h2 {
  font-size: clamp(1.8rem, 2.9vw, 2.4rem);
  margin-top: 14px;
}

.step-item {
  background: rgba(14, 10, 8, 0.26);
  border: 1px solid rgba(255, 255, 255, 0.11);
  border-radius: 22px;
  padding: 24px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), inset 0 -12px 24px rgba(0, 0, 0, 0.14);
  transition: transform 0.22s var(--ease-out), box-shadow 0.22s var(--ease-out), border-color 0.22s ease, background 0.22s ease;
}

.step-item:hover {
  transform: translateY(-3px);
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.24);
  box-shadow: var(--shadow-md);
}

.step-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 16px;
}

.step-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 25%, rgba(255, 226, 186, 0.3), rgba(255, 255, 255, 0.07) 62%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #ffd7a5;
}

.step-tag {
  font-size: 0.67rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--primary-dark);
}

.step-item h3 {
  font-size: 1.02rem;
  margin-bottom: 8px;
}

.step-item p {
  font-size: 0.86rem;
  color: var(--ink-muted);
  line-height: 1.62;
}

.steps-cta {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 34px;
}

.reveal {
  opacity: 0;
}

.reveal.is-visible {
  opacity: 1;
  animation: revealUp 0.65s var(--ease-out) backwards;
  animation-delay: var(--reveal-delay, 0ms);
}

@keyframes revealUp {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-ambient,
  .eyebrow-dot {
    animation: none;
  }
  .reveal,
  .reveal.is-visible {
    opacity: 1;
    animation: none;
    transform: none;
  }
  .hero-stage,
  .trust-card,
  .cat-card,
  .best-card,
  .step-item,
  .switch-thumb,
  .stat-pill,
  .editorial-accent {
    transition: none;
  }
}

@media (max-width: 1040px) {
  .cat-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .trust-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 880px) {
  .hero-grid {
    grid-template-columns: 1fr;
  }
  .stat-divider {
    display: none;
  }
  .hero-stats {
    width: 100%;
    justify-content: space-between;
  }
}

@media (max-width: 560px) {
  .cat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .trust-strip {
    grid-template-columns: 1fr;
  }
  .steps-card {
    padding: 28px 20px;
  }
}

/* ===== Interactive additions ===== */
.hero-spotlight {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(
    460px circle at var(--glow-x, 74%) var(--glow-y, 16%),
    rgba(255, 178, 104, 0.16),
    transparent 66%
  );
}

.stage-visual {
  cursor: zoom-in;
}

.stage-hint {
  position: absolute;
  bottom: 10px;
  left: 50%;
  transform: translate(-50%, 6px);
  padding: 4px 12px;
  border-radius: var(--radius-pill);
  background: rgba(14, 10, 8, 0.72);
  -webkit-backdrop-filter: blur(12px) saturate(150%);
  backdrop-filter: blur(12px) saturate(150%);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #fff4e6;
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s var(--ease-out), transform 0.2s var(--ease-out);
}

.stage-visual:hover .stage-hint,
.stage-visual:focus-visible .stage-hint {
  opacity: 1;
  transform: translate(-50%, 0);
}

.stage-progress {
  height: 3px;
  margin-top: -8px;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.14);
  overflow: hidden;
}

.stage-progress-fill {
  display: block;
  height: 100%;
  width: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #ffd596, #f08a4b);
  transform-origin: left center;
  animation: heroProgress 4.5s linear forwards;
}

.stage-progress-fill.paused {
  animation-play-state: paused;
}

@keyframes heroProgress {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

.stage-add {
  gap: 6px;
}

.stage-add:active svg {
  animation: cartBump 0.32s var(--ease-out);
}

@keyframes cartBump {
  0%,
  100% {
    transform: translateX(0);
  }
  35% {
    transform: translateX(-2px) rotate(-8deg);
  }
  70% {
    transform: translateX(2px) rotate(8deg);
  }
}


.head-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.sort-lens {
  max-width: 100%;
}

.best-art {
  cursor: zoom-in;
}

.best-hint {
  position: absolute;
  bottom: 10px;
  left: 50%;
  z-index: 2;
  transform: translate(-50%, 6px);
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  background: rgba(14, 10, 8, 0.72);
  -webkit-backdrop-filter: blur(12px) saturate(150%);
  backdrop-filter: blur(12px) saturate(150%);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #fff4e6;
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s var(--ease-out), transform 0.2s var(--ease-out);
}

.best-art:hover .best-hint,
.best-art:focus-visible .best-hint {
  opacity: 1;
  transform: translate(-50%, 0);
}

.best-title {
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  color: inherit;
  text-align: left;
  transition: color 0.2s var(--ease-out);
}

.best-title:hover {
  color: var(--primary);
}

.grid-fade-enter-active,
.grid-fade-leave-active {
  transition: opacity 0.22s var(--ease-out), transform 0.22s var(--ease-out);
}

.grid-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.grid-fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.testimonial-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  align-items: center;
  gap: 48px;
}

.testimonial-copy h2 {
  font-size: clamp(1.7rem, 2.8vw, 2.25rem);
  margin: 10px 0 12px;
}

.testimonial-copy p {
  max-width: 390px;
  font-size: 0.92rem;
  color: var(--ink-muted);
  line-height: 1.72;
}

.testimonial-nav {
  display: flex;
  gap: 8px;
  margin-top: 22px;
}

.testimonial-dot {
  width: 9px;
  height: 9px;
  padding: 0;
  border: none;
  border-radius: var(--radius-pill);
  background: var(--border-strong);
  transition: width 0.25s var(--ease-out), background 0.25s var(--ease-out);
}

.testimonial-dot:hover {
  background: var(--ink-muted);
}

.testimonial-dot.active {
  width: 30px;
  background: var(--primary);
}

.testimonial-card {
  position: relative;
  overflow: hidden;
  padding: 36px 38px;
  border-radius: 30px;
  background: linear-gradient(
    150deg,
    rgba(255, 255, 255, 0.16) 0%,
    rgba(255, 255, 255, 0.06) 42%,
    rgba(255, 255, 255, 0.035) 70%,
    rgba(255, 255, 255, 0.085) 100%
  );
  -webkit-backdrop-filter: blur(30px) saturate(175%);
  backdrop-filter: blur(30px) saturate(175%);
}

.testimonial-card::before {
  content: '';
  position: absolute;
  top: -70px;
  right: -60px;
  width: 200px;
  height: 200px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(244, 170, 96, 0.28), transparent 70%);
  pointer-events: none;
}

.testimonial-quote {
  position: relative;
  margin: 0;
}

.quote-mark {
  display: block;
  margin-bottom: 10px;
  font-family: var(--font-display);
  font-size: 4rem;
  font-weight: 800;
  line-height: 0.6;
  color: rgba(244, 178, 101, 0.55);
}

.testimonial-quote p {
  font-family: var(--font-display);
  font-style: normal;
  font-weight: 500;
  font-size: clamp(1.05rem, 1.7vw, 1.28rem);
  line-height: 1.6;
  color: #fff8ee;
}

.testimonial-quote footer {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px solid var(--border);
}

.quote-avatar {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-weight: 800;
  color: #24170d;
  background: linear-gradient(135deg, #ffd596 0%, #e8913f 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 8px 18px -10px rgba(0, 0, 0, 0.55);
}

.testimonial-quote footer strong {
  display: block;
  font-size: 0.86rem;
}

.testimonial-quote footer small {
  display: block;
  font-size: 0.73rem;
  color: var(--ink-muted);
}

.quote-stars {
  margin-left: auto;
  font-size: 0.8rem;
  letter-spacing: 0.1em;
  color: #ffd08e;
}

.quote-fade-enter-active,
.quote-fade-leave-active {
  transition: opacity 0.25s var(--ease-out), transform 0.25s var(--ease-out);
}

.quote-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.quote-fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.quick-backdrop {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(6, 4, 3, 0.6);
  -webkit-backdrop-filter: blur(20px) saturate(130%);
  backdrop-filter: blur(20px) saturate(130%);
}

.quick-modal {
  position: relative;
  width: min(880px, 100%);
  max-height: 90vh;
  overflow-y: auto;
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  border-radius: 32px;
  border: 1px solid rgba(255, 255, 255, 0.19);
  background: var(--glass-fill-strong);
  -webkit-backdrop-filter: var(--glass-filter-strong);
  backdrop-filter: var(--glass-filter-strong);
  box-shadow:
    0 60px 120px -36px rgba(0, 0, 0, 0.82),
    0 24px 48px -22px rgba(0, 0, 0, 0.6),
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    inset 0 -1px 0 rgba(255, 255, 255, 0.05);
  animation: popIn 0.28s var(--ease-out);
}

.quick-close {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 2;
  width: 36px;
  height: 36px;
  padding: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.1);
  color: var(--ink);
  font-size: 1.2rem;
  line-height: 1;
  transition: background 0.18s var(--ease-out), color 0.18s var(--ease-out);
}

.quick-close:hover {
  background: linear-gradient(180deg, #ffffff 0%, #f1e7da 100%);
  color: #24170d;
}

.quick-visual {
  position: relative;
  min-height: 320px;
  display: grid;
  place-items: center;
  padding: 26px;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.03) 100%);
  border-radius: 32px 0 0 32px;
}

.quick-visual img {
  width: 100%;
  height: 100%;
  max-height: 420px;
  object-fit: cover;
  border-radius: 20px;
  box-shadow: 0 24px 48px -24px rgba(0, 0, 0, 0.7);
}

.quick-badge {
  position: absolute;
  top: 16px;
  left: 16px;
  background: rgba(16, 11, 9, 0.6);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  color: #fff4e6;
  border-color: rgba(255, 255, 255, 0.22);
}

.quick-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 36px 32px 30px;
}

.quick-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-right: 34px;
  font-size: 0.69rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ink-muted);
}

.quick-content h2 {
  font-size: clamp(1.4rem, 2.2vw, 1.8rem);
}

.quick-desc {
  font-size: 0.88rem;
  color: var(--ink-muted);
  line-height: 1.72;
}

.quick-facts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  padding: 14px 0;
  border-top: 1px dashed var(--border-strong);
  border-bottom: 1px dashed var(--border-strong);
}

.quick-facts small {
  display: block;
  font-size: 0.67rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ink-muted);
}

.quick-facts strong {
  display: block;
  margin-top: 2px;
  font-size: 0.85rem;
}

.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 4px;
}

.quick-note {
  font-size: 0.73rem;
  color: var(--ink-muted);
}

.quick-fade-enter-active,
.quick-fade-leave-active {
  transition: opacity 0.22s var(--ease-out);
}

.quick-fade-enter-from,
.quick-fade-leave-to {
  opacity: 0;
}

@media (max-width: 900px) {
  .testimonial-grid {
    grid-template-columns: 1fr;
    gap: 26px;
  }
  .quick-modal {
    grid-template-columns: 1fr;
  }
  .quick-visual {
    min-height: 220px;
    max-height: 280px;
  }
}

@media (max-width: 620px) {
  .testimonial-card {
    padding: 26px 22px;
  }
  .head-actions {
    width: 100%;
  }
  .sort-lens {
    width: 100%;
  }
  .sort-lens :deep(.lens-tabs__track) {
    width: 100%;
  }
  .sort-lens :deep(.lens-tabs__icon) {
    display: none;
  }
  .sort-lens :deep(.lens-tabs__tab) {
    flex: 1 1 0;
    min-width: 0;
    padding-left: 8px;
    padding-right: 8px;
    font-size: 0.71rem;
  }
  .quick-content {
    padding: 26px 22px 24px;
  }
  .quick-facts {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 420px) {
  .sort-lens :deep(.lens-tabs__tab) {
    padding-left: 3px;
    padding-right: 3px;
    font-size: 0.62rem;
    letter-spacing: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .stage-progress-fill {
    animation: none;
  }
  .sort-tab,
  .testimonial-dot,
  .best-art,
  .best-hint,
  .stage-hint,
  .grid-fade-enter-active,
  .grid-fade-leave-active,
  .quote-fade-enter-active,
  .quote-fade-leave-active,
  .quick-fade-enter-active,
  .quick-fade-leave-active {
    transition: none;
  }
  .quick-modal {
    animation: none;
  }
}

/* ===== Scroll progress & hero entrance ===== */
.scroll-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  z-index: 50;
  pointer-events: none;
}

.scroll-progress span {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #ffd596, #f08a4b);
  box-shadow: 0 0 14px rgba(244, 178, 101, 0.7);
  opacity: 0.95;
  transition: width 0.12s linear;
}

.hero-copy > * {
  animation: heroRise 0.65s var(--ease-out) backwards;
}

.hero-copy > *:nth-child(2) {
  animation-delay: 0.06s;
}

.hero-copy > *:nth-child(3) {
  animation-delay: 0.12s;
}

.hero-copy > *:nth-child(4) {
  animation-delay: 0.18s;
}

.hero-copy > *:nth-child(5) {
  animation-delay: 0.24s;
}

.hero-copy > *:nth-child(6) {
  animation-delay: 0.3s;
}

@keyframes heroRise {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.section-head h2,
.steps-head h2,
.testimonial-copy h2 {
  position: relative;
  padding-bottom: 14px;
}

.section-head h2::after,
.steps-head h2::after,
.testimonial-copy h2::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: 0;
  width: 64px;
  height: 4px;
  border-radius: var(--radius-pill);
  background: linear-gradient(90deg, var(--primary), rgba(255, 138, 92, 0.1));
}

.steps-head h2::after {
  left: 50%;
  transform: translateX(-50%);
}

.stage-visual:focus-visible,
.best-art:focus-visible {
  outline: 2px solid rgba(244, 178, 101, 0.75);
  outline-offset: -3px;
}

@media (max-width: 620px) {
  .hero-stats {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px 10px;
    padding: 16px 18px;
  }
  .stat-pill:last-child {
    grid-column: 1 / -1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-copy > * {
    animation: none;
  }
  .scroll-progress span {
    transition: none;
  }
}
</style>
