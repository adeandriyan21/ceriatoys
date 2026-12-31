<script setup>
import { ref, computed } from 'vue'
import { useStore, formatRupiah } from '../composables/useStore.js'
import { ROLE_META } from '../data/initialData.js'
import ToyArt from './ToyArt.vue'

const { state, currentUser, navigate, openLogin, getEffectivePrice, showToast } = useStore()

const landingTabs = [
  { id: 'landing-1', label: 'Beranda' },
  { id: 'landing-2', label: 'Koleksi Mainan' },
  { id: 'landing-3', label: 'Promo & Terlaris' },
  { id: 'landing-4', label: 'Tentang & Kontak' },
]

const selectedAgeGuide = ref('Semua')
const contactForm = ref({
  name: '',
  email: '',
  topic: 'Pertanyaan Produk',
  message: '',
})

const categoryCards = [
  {
    name: 'Edukatif',
    svgKey: 'robot',
    color: '#EFF6FF',
    border: '#BFDBFE',
    desc: 'Melatih logika, coding dini, sains, dan kreativitas anak.',
  },
  {
    name: 'Konstruksi',
    svgKey: 'blocks',
    color: '#FFF1F2',
    border: '#FECDD3',
    desc: 'Balok kayu, rel kereta, dan rakitan motorik halus.',
  },
  {
    name: 'Boneka & Plush',
    svgKey: 'bear',
    color: '#FEF3C7',
    border: '#FDE68A',
    desc: 'Bahan lembut anti-alergi & rumah boneka klasik.',
  },
  {
    name: 'Action Figure',
    svgKey: 'rocket',
    color: '#F3E8FF',
    border: '#E9D5FF',
    desc: 'Astronaut, dinosaurus mekanik, dan figur koleksi.',
  },
  {
    name: 'Kendaraan & RC',
    svgKey: 'rccar',
    color: '#ECFDF5',
    border: '#A7F3D0',
    desc: 'Mobil remote control 4WD, drone mini, dan kendaraan aksi.',
  },
  {
    name: 'Board Game',
    svgKey: 'boardgame',
    color: '#FFF7ED',
    border: '#FED7AA',
    desc: 'Permainan papan strategi & edukasi untuk kebersamaan keluarga.',
  },
]

const featuredProducts = computed(() => state.products.slice(0, 4))
const promoProducts = computed(() =>
  state.products.filter((p) => p.originalPrice > p.price).slice(0, 6)
)
const previewFiltered = computed(() => {
  if (selectedAgeGuide.value === 'Semua') return state.products.slice(0, 6)
  return state.products.filter((p) => p.ageRange === selectedAgeGuide.value)
})

function openCustomerLogin(msg) {
  if (currentUser.value?.role === 'user') {
    navigate('products')
    return
  }
  if (msg) showToast(msg, 'info')
  openLogin('user')
}

function submitContact() {
  if (!contactForm.value.name.trim() || !contactForm.value.message.trim()) {
    showToast('Mohon isi nama dan pesan Anda.', 'error')
    return
  }
  showToast('Terima kasih! Pesan Anda telah dikirim ke tim CeriaToys.', 'success')
  contactForm.value = { name: '', email: '', topic: 'Pertanyaan Produk', message: '' }
}
</script>

<template>
  <div class="landing-shell">
    <div class="promo-ribbon">
      <span>{{ state.settings.bannerText }}</span>
      <span v-if="!state.settings.isStoreOpen" class="ribbon-closed">
        (Status Toko: Sedang Maintenance)
      </span>
    </div>

    <header class="landing-header">
      <div class="container header-inner">
        <button class="brand" @click="navigate('landing-1')">
          <span class="brand-icon">
            <ToyArt type="blocks" :size="30" />
          </span>
          <span>
            <strong>{{ state.settings.storeName }}</strong>
            <small>Toko Mainan Pilihan</small>
          </span>
        </button>

        <nav class="landing-nav" aria-label="Navigasi Utama">
          <button
            v-for="tab in landingTabs"
            :key="tab.id"
            class="nav-pill"
            :class="{ active: state.currentView === tab.id }"
            @click="navigate(tab.id)"
          >
            {{ tab.label }}
          </button>
        </nav>

        <div class="header-actions">
          <button class="btn btn-primary" @click="openCustomerLogin()">
            {{ currentUser?.role === 'user' ? 'Masuk ke Toko' : 'Masuk / Login' }}
          </button>
        </div>
      </div>
    </header>

    <!-- LANDING PAGE 1: BERANDA -->
    <main v-if="state.currentView === 'landing-1'" class="landing-main">
      <section class="hero-section">
        <div class="container hero-grid">
          <div class="hero-copy">
            <span class="badge badge-coral">Beranda Utama</span>
            <h1>
              Teman Bermain Terbaik untuk Tumbuh Kembang Penuh Imajinasi
            </h1>
            <p class="hero-lead">
              {{ state.settings.tagline }}. Temukan ratusan mainan berstandar SNI,
              bebas BPA, dan dirancang untuk mengasah motorik serta kreativitas anak
              dari usia balita hingga remaja.
            </p>
            <div class="hero-cta">
              <button class="btn btn-primary btn-lg" @click="openCustomerLogin()">
                {{ currentUser?.role === 'user' ? 'Mulai Belanja' : 'Mulai Belanja &amp; Login' }}
              </button>
              <button class="btn btn-outline btn-lg" @click="navigate('landing-2')">
                Jelajahi Koleksi Mainan
              </button>
            </div>
            <div class="hero-stats">
              <div class="stat-pill">
                <strong>{{ state.products.length }}+</strong>
                <span>Koleksi Mainan</span>
              </div>
              <div class="stat-pill">
                <strong>100% SNI</strong>
                <span>Aman &amp; Non-Toksik</span>
              </div>
              <div class="stat-pill">
                <strong>3 Role</strong>
                <span>User, Admin, Owner</span>
              </div>
            </div>
          </div>

          <div class="hero-visual">
            <div class="hero-showcase-card">
              <div class="showcase-grid">
                <div class="toy-bubble" style="background: #fff0f0">
                  <ToyArt type="rocket" :size="96" />
                  <span>Roket Antariksa</span>
                </div>
                <div class="toy-bubble" style="background: #eff6ff">
                  <ToyArt type="robot" :size="96" />
                  <span>RoboCoder AI</span>
                </div>
                <div class="toy-bubble" style="background: #fef3c7">
                  <ToyArt type="bear" :size="96" />
                  <span>Plush Bear</span>
                </div>
                <div class="toy-bubble" style="background: #ecfdf5">
                  <ToyArt type="boardgame" :size="96" />
                  <span>Board Game</span>
                </div>
              </div>
              <div class="showcase-footer">
                <div>
                  <strong>Gratis Ongkir</strong>
                  <p>Belanja min. {{ formatRupiah(state.settings.freeShippingMin) }}</p>
                </div>
                <button class="btn btn-amber btn-sm" @click="navigate('landing-3')">
                  Lihat Promo
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="badge badge-user">Kenapa CeriaToys?</span>
              <h2>Dirancang untuk Kebahagiaan Anak &amp; Ketenangan Orang Tua</h2>
            </div>
            <button class="btn btn-outline" @click="navigate('landing-4')">
              Tentang Kami &rarr;
            </button>
          </div>
          <div class="grid-3">
            <div class="card feature-card">
              <div class="feature-icon" style="background: #fff0f0; color: #ff5a5f">★</div>
              <h3>Material Aman &amp; SNI</h3>
              <p>
                Setiap mainan kayu, plastik ABS, dan boneka melewati seleksi ketat
                bebas bahan beracun dan sudut tajam.
              </p>
            </div>
            <div class="card feature-card">
              <div class="feature-icon" style="background: #eff6ff; color: #2563eb">⚡</div>
              <h3>Pengiriman Kilat &amp; Rapi</h3>
              <p>
                Gratis bungkus kado &amp; kartu ucapan, dikirim dengan pelindung
                bubble wrap tebal ke seluruh Indonesia.
              </p>
            </div>
            <div class="card feature-card">
              <div class="feature-icon" style="background: #f3e8ff; color: #7c3aed">⚙</div>
              <h3>Sistem Multi-Role Terpadu</h3>
              <p>
                Mendukung akses <strong>User</strong> untuk berbelanja,
                <strong>Admin</strong> untuk kelola toko, dan <strong>Owner</strong>
                sebagai pengendali penuh sistem.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section class="section section-tint">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="badge badge-mint">Pilihan Editor</span>
              <h2>Mainan Paling Dicari Minggu Ini</h2>
            </div>
            <button class="btn btn-primary" @click="openCustomerLogin()">
              {{ currentUser?.role === 'user' ? 'Lanjut Belanja' : 'Login untuk Membeli' }}
            </button>
          </div>
          <div class="grid-4">
            <div v-for="item in featuredProducts" :key="item.id" class="card toy-preview-card">
              <div class="toy-art-box" :style="{ background: item.accentColor + '15' }">
                <span class="badge badge-coral toy-badge">{{ item.badge }}</span>
                <ToyArt :type="item.svgKey" :size="108" />
              </div>
              <div class="toy-preview-body">
                <small>{{ item.category }} &bull; {{ item.ageRange }}</small>
                <h3>{{ item.name }}</h3>
                <div class="price-row">
                  <strong>{{ formatRupiah(getEffectivePrice(item)) }}</strong>
                  <span v-if="item.originalPrice > item.price" class="strike">
                    {{ formatRupiah(item.originalPrice) }}
                  </span>
                </div>
                <button
                  class="btn btn-outline btn-sm full-btn"
                  @click="openCustomerLogin('Silakan login sebagai pelanggan untuk menambahkan produk ke keranjang.')"
                >
                  {{ currentUser?.role === 'user' ? 'Lihat & Beli' : 'Login & Beli' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- LANDING PAGE 2: KOLEKSI & KATEGORI -->
    <main v-else-if="state.currentView === 'landing-2'" class="landing-main">
      <section class="sub-hero">
        <div class="container">
          <span class="badge badge-user">Koleksi &amp; Kategori</span>
          <h1>Eksplorasi Mainan Berdasarkan Minat &amp; Tahap Usia</h1>
          <p>
            Dari balok kayu balita hingga robot coding dan board game keluarga, pilih
            kategori yang paling pas untuk si kecil.
          </p>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="grid-3">
            <div
              v-for="cat in categoryCards"
              :key="cat.name"
              class="card cat-card"
              :style="{ background: cat.color, borderColor: cat.border }"
            >
              <div class="cat-top">
                <ToyArt :type="cat.svgKey" :size="76" />
                <div>
                  <h3>{{ cat.name }}</h3>
                  <span class="badge badge-slate">
                    {{ state.products.filter((p) => p.category === cat.name).length }} Produk
                  </span>
                </div>
              </div>
              <p>{{ cat.desc }}</p>
              <button
                class="btn btn-outline btn-sm"
                @click="openCustomerLogin(`Login sebagai pelanggan untuk melihat seluruh kategori ${cat.name}.`)"
              >
                Lihat di Katalog &rarr;
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="section section-tint">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Filter Pratinjau Berdasarkan Usia Anak</h2>
              <p class="muted">Klik usia untuk melihat rekomendasi mainan kami.</p>
            </div>
            <div class="age-pills">
              <button
                v-for="age in ['Semua', '1-3 Tahun', '4-7 Tahun', '8-12 Tahun', '12+ Tahun']"
                :key="age"
                class="nav-pill"
                :class="{ active: selectedAgeGuide === age }"
                @click="selectedAgeGuide = age"
              >
                {{ age }}
              </button>
            </div>
          </div>

          <div class="grid-3">
            <div v-for="item in previewFiltered" :key="item.id" class="card toy-preview-card">
              <div class="toy-art-box" :style="{ background: item.accentColor + '15' }">
                <span class="badge badge-user toy-badge">{{ item.ageRange }}</span>
                <ToyArt :type="item.svgKey" :size="104" />
              </div>
              <div class="toy-preview-body">
                <small>{{ item.category }}</small>
                <h3>{{ item.name }}</h3>
                <p class="muted small-desc">{{ item.description }}</p>
                <div class="price-row">
                  <strong>{{ formatRupiah(getEffectivePrice(item)) }}</strong>
                  <span class="badge badge-mint">Stok {{ item.stock }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="center-cta">
            <button class="btn btn-primary btn-lg" @click="openCustomerLogin()">
              {{ currentUser?.role === 'user' ? 'Buka Halaman Produk Lengkap' : 'Masuk ke Halaman Produk Lengkap' }}
            </button>
          </div>
        </div>
      </section>
    </main>

    <!-- LANDING PAGE 3: PROMO & UNGGULAN -->
    <main v-else-if="state.currentView === 'landing-3'" class="landing-main">
      <section class="sub-hero sub-hero-promo">
        <div class="container">
          <span class="badge badge-amber">Promo &amp; Produk Unggulan</span>
          <h1>Penawaran Spesial &amp; Mainan Terlaris Pilihan Keluarga</h1>
          <p>
            Gunakan kode kupon <strong class="promo-code-chip">{{ state.settings.promoCode }}</strong>
            saat checkout di keranjang untuk mendapatkan potongan ekstra
            <strong>{{ state.settings.promoCodePercent }}%</strong>!
          </p>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="grid-3">
            <div v-for="item in promoProducts" :key="item.id" class="card toy-preview-card">
              <div class="toy-art-box" :style="{ background: item.accentColor + '18' }">
                <span class="badge badge-coral toy-badge">
                  Hemat {{ Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100) }}%
                </span>
                <ToyArt :type="item.svgKey" :size="106" />
              </div>
              <div class="toy-preview-body">
                <small>{{ item.category }} &bull; Terjual {{ item.sold }}x</small>
                <h3>{{ item.name }}</h3>
                <div class="price-row">
                  <strong>{{ formatRupiah(getEffectivePrice(item)) }}</strong>
                  <span class="strike">{{ formatRupiah(item.originalPrice) }}</span>
                </div>
                <button
                  class="btn btn-primary btn-sm full-btn"
                  @click="openCustomerLogin('Login sebagai pelanggan untuk klaim promo dan masukkan ke keranjang!')"
                >
                  {{ currentUser?.role === 'user' ? 'Klaim Promo' : 'Klaim Promo via Login' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section section-tint">
        <div class="container">
          <div class="section-head">
            <div>
              <span class="badge badge-mint">Testimoni Pelanggan</span>
              <h2>Cerita Bahagia dari Orang Tua &amp; Kolektor</h2>
            </div>
          </div>
          <div class="grid-3">
            <div class="card review-card">
              <div class="stars">★★★★★</div>
              <p>
                "Balok kayunya halus sekali, tidak berbau cat tajam. Anak saya betah
                menyusun menara berjam-jam."
              </p>
              <strong>— Ibu Sari, Bandung</strong>
            </div>
            <div class="card review-card">
              <div class="stars">★★★★★</div>
              <p>
                "RoboCoder jadi hadiah ulang tahun terbaik! Mudah dipahami anak kelas
                4 SD tanpa harus menatap layar HP terus."
              </p>
              <strong>— Pak Hendra, Jakarta</strong>
            </div>
            <div class="card review-card">
              <div class="stars">★★★★★</div>
              <p>
                "Pengiriman super cepat dan kode promo CERIA10 langsung memotong harga
                di keranjang. Recommended!"
              </p>
              <strong>— Kak Maya, Surabaya</strong>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- LANDING PAGE 4: TENTANG & KONTAK -->
    <main v-else class="landing-main">
      <section class="sub-hero sub-hero-about">
        <div class="container">
          <span class="badge badge-operator">Tentang Kami, Role &amp; Kontak</span>
          <h1>Mengenal {{ state.settings.storeName }} &amp; Pembagian Tugas Sistem</h1>
          <p>
            Kami percaya bermain adalah cara terbaik bagi anak untuk belajar. Platform
            kami dirancang dengan 3 peran yang jelas agar operasional toko tertata rapi.
          </p>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Pembagian Tugas 3 Role di Halaman Login</h2>
              <p class="muted">
                Pilih role sesuai tugas Anda saat masuk melalui halaman Login.
              </p>
            </div>
            <button class="btn btn-primary" @click="openCustomerLogin()">
              {{ currentUser?.role === 'user' ? 'Masuk ke Area Toko' : 'Menuju Halaman Login Pelanggan &rarr;' }}
            </button>
          </div>

          <div class="grid-3">
            <div
              v-for="(meta, roleKey) in ROLE_META"
              :key="roleKey"
              class="card role-info-card"
            >
              <span class="badge" :class="meta.badgeClass">{{ meta.label }}</span>
              <p class="role-summary">{{ meta.summary }}</p>
              <ul class="perm-list">
                <li v-for="perm in meta.permissions" :key="perm">✓ {{ perm }}</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section class="section section-tint">
        <div class="container grid-2">
          <div class="card contact-info-card">
            <span class="badge badge-user">Hubungi Kami</span>
            <h2>Lokasi Galeri &amp; Layanan Pelanggan</h2>
            <p class="muted">
              Butuh rekomendasi kado usia tertentu atau ingin menanyakan pesanan? Tim
              kami siap membantu setiap hari pukul 08.00 – 20.00 WIB.
            </p>
            <div class="contact-details">
              <div><strong>Alamat Galeri:</strong> Jl. Taman Bermain Ceria No. 88, Jakarta Selatan</div>
              <div><strong>WhatsApp:</strong> +62 811-2233-4455</div>
              <div><strong>Email:</strong> halo@ceriatoys.id</div>
              <div><strong>Jam Operasional:</strong> Senin – Minggu, 08:00 – 20:00 WIB</div>
            </div>
          </div>

          <form class="card contact-form-card" @submit.prevent="submitContact">
            <h3>Kirim Pesan Cepat</h3>
            <div class="field">
              <label>Nama Anda</label>
              <input v-model="contactForm.name" class="input" placeholder="Masukkan nama lengkap" />
            </div>
            <div class="field">
              <label>Email</label>
              <input v-model="contactForm.email" type="email" class="input" placeholder="nama@email.com" />
            </div>
            <div class="field">
              <label>Topik</label>
              <select v-model="contactForm.topic" class="select">
                <option>Pertanyaan Produk</option>
                <option>Rekomendasi Kado Anak</option>
                <option>Kerja Sama / Grosir</option>
                <option>Bantuan Pesanan</option>
              </select>
            </div>
            <div class="field">
              <label>Pesan</label>
              <textarea
                v-model="contactForm.message"
                rows="3"
                class="textarea"
                placeholder="Tulis pertanyaan atau pesan Anda di sini..."
              />
            </div>
            <button type="submit" class="btn btn-primary">Kirim Pesan</button>
          </form>
        </div>
      </section>
    </main>

    <footer class="landing-footer">
      <div class="container footer-inner">
        <div>
          <strong>{{ state.settings.storeName }}</strong>
          <p class="muted">Toko Mainan Edukatif &amp; Koleksi &bull; Portal Multi-Role</p>
        </div>
        <div class="footer-links">
          <button
            v-for="tab in landingTabs"
            :key="tab.id"
            class="footer-link"
            @click="navigate(tab.id)"
          >
            {{ tab.label }}
          </button>
          <button class="footer-link login-accent" @click="openCustomerLogin()">
            {{ currentUser?.role === 'user' ? 'Area Toko' : 'Login Pelanggan' }} &rarr;
          </button>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.promo-ribbon {
  background: linear-gradient(90deg, #ff5a5f, #f59e0b);
  color: #fff;
  text-align: center;
  padding: 8px 16px;
  font-size: 0.85rem;
  font-weight: 700;
}

.ribbon-closed {
  margin-left: 8px;
  background: rgba(15, 23, 42, 0.28);
  padding: 2px 8px;
  border-radius: 999px;
}

.landing-header {
  position: sticky;
  top: 0;
  z-index: 30;
  background: rgba(255, 251, 245, 0.92);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border-warm);
}

.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-top: 12px;
  padding-bottom: 12px;
  flex-wrap: wrap;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  background: none;
  border: none;
  padding: 0;
  text-align: left;
}

.brand-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: #fff0f0;
  display: grid;
  place-items: center;
  border: 1px solid #fecdd3;
}

.brand strong {
  display: block;
  font-family: var(--font-display);
  font-size: 1.25rem;
  color: var(--ink);
}

.brand small {
  display: block;
  font-size: 0.74rem;
  color: var(--ink-muted);
}

.landing-nav {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.nav-pill {
  padding: 8px 14px;
  border-radius: var(--radius-pill);
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink-muted);
  font-weight: 700;
  font-size: 0.86rem;
  transition: all 0.16s ease;
}

.nav-pill:hover {
  background: var(--surface-alt);
  color: var(--ink);
}

.nav-pill.active {
  background: var(--ink);
  color: #fff;
}

.hero-section {
  padding: 46px 0 56px;
  background: radial-gradient(circle at top right, #fff0f0 0%, #fffbf5 55%);
}

.hero-grid {
  display: grid;
  grid-template-columns: 1.12fr 0.88fr;
  gap: 36px;
  align-items: center;
}

.hero-copy h1 {
  font-size: clamp(2rem, 3.8vw, 3rem);
  margin: 14px 0 16px;
}

.hero-lead {
  color: var(--ink-muted);
  font-size: 1.04rem;
  max-width: 560px;
}

.hero-cta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 24px;
}

.hero-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 28px;
}

.stat-pill {
  background: var(--surface);
  border: 1px solid var(--border-warm);
  border-radius: var(--radius-md);
  padding: 10px 16px;
  box-shadow: var(--shadow-sm);
}

.stat-pill strong {
  display: block;
  font-family: var(--font-display);
  font-size: 1.15rem;
  color: var(--primary);
}

.stat-pill span {
  font-size: 0.78rem;
  color: var(--ink-muted);
  font-weight: 600;
}

.hero-showcase-card {
  background: var(--surface);
  border: 2px solid var(--border-warm);
  border-radius: 28px;
  padding: 20px;
  box-shadow: var(--shadow-lg);
}

.showcase-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
}

.toy-bubble {
  border-radius: 20px;
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  font-size: 0.86rem;
}

.showcase-footer {
  margin-top: 16px;
  padding: 14px 16px;
  background: var(--surface-alt);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.showcase-footer p {
  font-size: 0.82rem;
  color: var(--ink-muted);
}

.sub-hero {
  padding: 46px 0 36px;
  background: linear-gradient(135deg, #eff6ff 0%, #fffbf5 100%);
  border-bottom: 1px solid var(--border);
}

.sub-hero-promo {
  background: linear-gradient(135deg, #fef3c7 0%, #fff1f2 100%);
}

.sub-hero-about {
  background: linear-gradient(135deg, #f3e8ff 0%, #fffbf5 100%);
}

.sub-hero h1 {
  font-size: clamp(1.75rem, 3.2vw, 2.45rem);
  margin: 12px 0 10px;
}

.sub-hero p {
  color: var(--ink-muted);
  max-width: 680px;
}

.promo-code-chip {
  background: var(--ink);
  color: #fef08a;
  padding: 2px 9px;
  border-radius: 8px;
  font-family: monospace;
}

.section {
  padding: 50px 0;
}

.section-tint {
  background: #fff6ea;
  border-top: 1px solid var(--border-warm);
  border-bottom: 1px solid var(--border-warm);
}

.section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 26px;
  flex-wrap: wrap;
}

.section-head h2 {
  font-size: 1.7rem;
  margin-top: 8px;
}

.muted {
  color: var(--ink-muted);
}

.feature-card {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.feature-icon {
  width: 44px;
  height: 44px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  font-size: 1.3rem;
  font-weight: 800;
}

.toy-preview-card {
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.toy-art-box {
  position: relative;
  height: 164px;
  display: grid;
  place-items: center;
  padding: 14px;
}

.toy-badge {
  position: absolute;
  top: 12px;
  left: 12px;
}

.toy-preview-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}

.toy-preview-body small {
  color: var(--ink-muted);
  font-weight: 600;
  font-size: 0.78rem;
}

.toy-preview-body h3 {
  font-size: 1.04rem;
}

.small-desc {
  font-size: 0.84rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.price-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding-top: 4px;
}

.price-row strong {
  font-size: 1.05rem;
  color: var(--primary-dark);
}

.strike {
  text-decoration: line-through;
  color: var(--ink-muted);
  font-size: 0.84rem;
}

.full-btn {
  width: 100%;
  margin-top: 6px;
}

.cat-card {
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.cat-top {
  display: flex;
  align-items: center;
  gap: 14px;
}

.cat-top h3 {
  margin-bottom: 6px;
}

.age-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.center-cta {
  text-align: center;
  margin-top: 30px;
}

.review-card {
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stars {
  color: #f59e0b;
  font-size: 1.15rem;
  letter-spacing: 2px;
}

.role-info-card {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.role-summary {
  font-size: 0.92rem;
  color: var(--ink);
  font-weight: 600;
}

.perm-list {
  margin: 0;
  padding-left: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 0.86rem;
  color: var(--ink-muted);
}

.contact-info-card,
.contact-form-card {
  padding: 26px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.contact-details {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 8px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  font-size: 0.92rem;
}

.landing-footer {
  background: var(--surface);
  border-top: 1px solid var(--border);
  padding: 26px 0;
}

.footer-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
}

.footer-link {
  background: none;
  border: none;
  color: var(--ink-muted);
  font-weight: 600;
  font-size: 0.86rem;
  padding: 4px 6px;
}

.footer-link:hover {
  color: var(--primary);
}

.login-accent {
  color: var(--primary);
  font-weight: 800;
}

@media (max-width: 900px) {
  .hero-grid {
    grid-template-columns: 1fr;
  }
}
</style>
