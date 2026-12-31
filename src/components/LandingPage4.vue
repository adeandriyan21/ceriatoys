<script setup>
import { ref } from 'vue'
import { useStore } from '../composables/useStore.js'
import ToyArt from './ToyArt.vue'
import GlassLensTabs from './GlassLensTabs.vue'

const { state, currentUser, navigate, openLogin, showToast } = useStore()

const branches = [
  {
    city: 'Jakarta Selatan',
    mall: 'CeriaToys Flagship Kemang',
    address: 'Jl. Kemang Raya No. 88, Jakarta Selatan',
    hours: 'Setiap Hari • 09.00 - 21.00 WIB',
    feature: 'Area bermain kayu & demo drone indoor',
  },
  {
    city: 'Bandung',
    mall: 'CeriaToys Dago Kreatif',
    address: 'Jl. Ir. H. Juanda No. 112, Bandung',
    hours: 'Setiap Hari • 09.30 - 20.30 WIB',
    feature: 'Sudut baca anak & workshop rakit akhir pekan',
  },
  {
    city: 'Surabaya',
    mall: 'CeriaToys Tunjungan Hub',
    address: 'Jl. Basuki Rahmat No. 45, Surabaya',
    hours: 'Setiap Hari • 10.00 - 21.30 WIB',
    feature: 'Layanan bungkus kado kilat & pick-up online',
  },
]

const activeCity = ref('Jakarta Selatan')
const branchItems = branches.map((b) => ({ value: b.city, label: b.city, icon: 'pin' }))

const faqs = [
  {
    q: 'Apakah semua mainan di CeriaToys aman untuk balita?',
    a: 'Ya. Setiap produk melalui seleksi ketat bahan non-toxic, bebas BPA, berujung tumpul, dan memiliki standar keamanan SNI.',
  },
  {
    q: 'Bagaimana sistem login User, Admin, dan Owner di website ini?',
    a: 'Pelanggan masuk lewat tombol Masuk di beranda. Untuk Admin dan Owner, gunakan 2 logo kecil akses internal di bagian footer beranda; setiap pintu masuk dikunci sesuai perannya.',
  },
  {
    q: 'Apakah ada garansi apabila mainan elektronik rusak saat diterima?',
    a: 'Kami memberikan garansi tukar unit baru selama 7 hari sejak paket diterima jika terdapat cacat fungsi dengan menyertakan video unboxing.',
  },
  {
    q: 'Apakah bisa memesan sekalian dibungkus kado?',
    a: 'Tentu! Layanan bungkus kado dan kartu ucapan personal tersedia gratis untuk seluruh pesanan melalui toko kami.',
  },
]

const openFaqIdx = ref(0)

const contactForm = ref({
  name: '',
  contact: '',
  message: '',
})

function submitContact() {
  if (!contactForm.value.name.trim() || !contactForm.value.message.trim()) {
    showToast('Mohon lengkapi nama dan pesan pertanyaan Anda.', 'error')
    return
  }
  showToast('Pesan Anda terkirim! Tim CeriaToys akan segera merespons.', 'success')
  contactForm.value = { name: '', contact: '', message: '' }
}
</script>

<template>
  <div class="landing-four">
    <section class="story-hero">
      <div class="story-glow" />
      <div class="container story-grid">
        <div>
          <span class="badge badge-purple">Tentang Kami &amp; Cabang</span>
          <h1>Menghadirkan Kualitas di Ruang Bermain <em>Sejak 2019</em></h1>
          <p>
            {{ state.settings.storeName }} lahir dari komitmen orang tua muda untuk menghadirkan mainan berdesain baik, mendidik, serta mudah dijangkau keluarga di seluruh Indonesia.
          </p>
          <div class="story-actions">
            <button class="btn btn-primary btn-lg" @click="openLogin('user')">
              {{ currentUser?.role === 'user' ? 'Masuk ke Area Toko' : 'Login Pelanggan' }}
            </button>
            <button class="btn btn-outline btn-lg" @click="navigate('landing-1')">
              Kembali ke Beranda
            </button>
          </div>
        </div>

        <div class="story-metrics">
          <div class="card metric-box">
            <div class="metric-art"><ToyArt type="dollhouse" :size="50" /></div>
            <strong class="tabular-nums">50.000+</strong>
            <span>Paket Terkirim Aman</span>
          </div>
          <div class="card metric-box">
            <div class="metric-art"><ToyArt type="kitchen" :size="50" /></div>
            <strong>3 Kota</strong>
            <span>Galeri &amp; Showroom</span>
          </div>
          <div class="card metric-box">
            <div class="metric-art"><ToyArt type="dino" :size="50" /></div>
            <strong>7 Hari</strong>
            <span>Garansi Tukar Baru</span>
          </div>
          <div class="card metric-box">
            <div class="metric-art"><ToyArt type="train" :size="50" /></div>
            <strong>Gratis</strong>
            <span>Bungkus Kado Kurasi</span>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="sec-head">
          <span class="badge badge-slate">Kunjungi Galeri Kami</span>
          <h2>Cabang Fisik &amp; Ruang Eksplorasi</h2>
        </div>

        <GlassLensTabs
          class="branch-lens"
          :items="branchItems"
          v-model="activeCity"
          aria-label="Pilih cabang toko"
          variant="compact"
          lens="frosted"
        />

        <div class="grid-3">
          <div
            v-for="b in branches"
            :key="b.city"
            class="card branch-card"
            :class="{ highlighted: activeCity === b.city }"
            @click="activeCity = b.city"
          >
            <div class="branch-top">
              <span class="badge badge-slate">{{ b.city }}</span>
              <span v-if="activeCity === b.city" class="active-indicator">Dipilih</span>
            </div>
            <h3>{{ b.mall }}</h3>
            <p class="branch-line">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>{{ b.address }}</span>
            </p>
            <p class="branch-hours">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span>{{ b.hours }}</span>
            </p>
            <div class="branch-feat">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>{{ b.feature }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section faq-band">
      <div class="container faq-grid">
        <div>
          <span class="badge badge-amber">Pertanyaan Umum</span>
          <h2>Bantuan &amp; Informasi Penting</h2>
          <div class="faq-list">
            <div
              v-for="(item, idx) in faqs"
              :key="item.q"
              class="card faq-item"
              :class="{ open: openFaqIdx === idx }"
            >
              <button
                class="faq-trigger"
                @click="openFaqIdx = openFaqIdx === idx ? -1 : idx"
              >
                <span>{{ item.q }}</span>
                <span class="faq-icon" :class="{ rotated: openFaqIdx === idx }">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </span>
              </button>
              <p v-if="openFaqIdx === idx" class="faq-answer">{{ item.a }}</p>
            </div>
          </div>
        </div>

        <form class="card contact-form" @submit.prevent="submitContact">
          <span class="badge badge-coral self-start">Konsultasi Kado</span>
          <h3>Hubungi Tim {{ state.settings.storeName }}</h3>
          <p class="muted">Butuh saran mainan sesuai usia atau pemesanan kado dalam jumlah besar?</p>

          <div class="field">
            <label>Nama Lengkap</label>
            <input v-model="contactForm.name" class="input" placeholder="Nama Anda" />
          </div>

          <div class="field">
            <label>Email atau Nomor WhatsApp</label>
            <input v-model="contactForm.contact" class="input" placeholder="0812-xxxx / email@anda.com" />
          </div>

          <div class="field">
            <label>Pesan / Pertanyaan</label>
            <textarea
              v-model="contactForm.message"
              rows="3"
              class="textarea"
              placeholder="Contoh: Cari rekomendasi kado untuk anak usia 5 tahun..."
            />
          </div>

          <button type="submit" class="btn btn-primary">
            Kirim Pesan Sekarang
          </button>
        </form>
      </div>
    </section>
  </div>
</template>

<style scoped>
.story-hero {
  position: relative;
  overflow: hidden;
  background: transparent;
  padding: 76px 0 40px;
  border-bottom: none;
}

.story-glow {
  position: absolute;
  width: 760px;
  height: 760px;
  top: -300px;
  right: -160px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(206, 188, 255, 0.24) 0%, rgba(250, 186, 124, 0.12) 40%, transparent 70%);
  filter: blur(42px);
  pointer-events: none;
}

.story-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1.12fr 0.88fr;
  gap: 44px;
  align-items: center;
}

.story-hero h1 {
  font-size: clamp(2.5rem, 4.4vw, 3.7rem);
  letter-spacing: -0.04em;
  line-height: 1.05;
  color: #fffaf4;
  margin: 18px 0 16px;
  text-wrap: balance;
}

.story-hero h1 em {
  font-style: normal;
  font-weight: 800;
  background: linear-gradient(104deg, #ece4ff 0%, #d5c2ff 42%, #f8c690 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.story-hero p {
  color: rgba(252, 242, 232, 0.84);
  font-size: 1rem;
  max-width: 540px;
  line-height: 1.74;
}

.story-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.story-metrics {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
}

.metric-box {
  padding: 24px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
  background: var(--glass-fill);
  transition: transform 0.22s var(--ease-out), box-shadow 0.22s var(--ease-out), border-color 0.22s ease;
}

.metric-box:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md), 0 0 40px -16px rgba(244, 160, 86, 0.5);
  border-color: rgba(255, 255, 255, 0.32);
}

.metric-art {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: radial-gradient(circle at 32% 24%, rgba(255, 232, 200, 0.3), rgba(255, 255, 255, 0.06) 62%);
  border: 1px solid rgba(255, 255, 255, 0.17);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24);
  display: grid;
  place-items: center;
}

.metric-box strong {
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #fff8ee;
}

.metric-box span {
  font-size: 0.78rem;
  color: var(--ink-muted);
  font-weight: 500;
}

.section {
  padding: 72px 0;
}

.sec-head {
  margin-bottom: 24px;
}

.sec-head h2 {
  font-size: clamp(1.85rem, 3vw, 2.5rem);
  margin-top: 12px;
  color: #fffaf3;
}

.branch-lens {
  margin-bottom: 24px;
  max-width: 100%;
}

.self-start {
  align-self: flex-start;
}

.branch-card {
  padding: 24px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: border-color 0.22s var(--ease-out), box-shadow 0.22s var(--ease-out), transform 0.22s var(--ease-out);
}

.branch-card:hover {
  transform: translateY(-2px);
}

.branch-card.highlighted {
  border-color: var(--ink);
  box-shadow: var(--shadow-md);
}

.branch-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.active-indicator {
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--primary);
}

.branch-card h3 {
  font-size: 1.08rem;
}

.branch-line,
.branch-hours {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.branch-line {
  font-size: 0.89rem;
  color: var(--ink-soft);
}

.branch-line svg,
.branch-hours svg {
  flex-shrink: 0;
  margin-top: 3px;
  color: var(--ink-muted);
}

.branch-hours {
  font-size: 0.81rem;
  color: var(--ink-muted);
}

.branch-feat {
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid var(--border);
  font-size: 0.83rem;
  font-weight: 600;
  color: var(--mint);
  display: flex;
  align-items: center;
  gap: 7px;
}

.faq-band {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.024) 0%, rgba(255, 255, 255, 0.006) 50%, rgba(255, 255, 255, 0.02) 100%);
  border-top: 1px solid rgba(255, 255, 255, 0.055);
}

.faq-grid {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 32px;
  align-items: start;
}

.faq-grid h2 {
  font-size: clamp(1.85rem, 2.9vw, 2.4rem);
  margin: 12px 0 22px;
  color: #fffaf3;
}

.faq-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.faq-item {
  overflow: hidden;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.faq-item.open {
  border-color: var(--border-strong);
  box-shadow: var(--shadow-md);
}

.faq-trigger {
  width: 100%;
  padding: 18px 20px;
  background: none;
  border: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  text-align: left;
  font-weight: 600;
  font-size: 0.92rem;
  color: var(--ink);
}

.faq-icon {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--surface-soft);
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  color: var(--ink-soft);
  transition: transform 0.22s var(--ease-out), background 0.22s ease;
}

.faq-icon.rotated {
  transform: rotate(180deg);
  background: var(--ink);
  color: var(--bg);
}

.faq-answer {
  padding: 0 20px 18px;
  font-size: 0.87rem;
  color: var(--ink-muted);
  line-height: 1.65;
}

.contact-form {
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 15px;
  box-shadow: var(--shadow-md);
}

.contact-form h3 {
  font-size: 1.22rem;
}

.muted {
  font-size: 0.85rem;
  color: var(--ink-muted);
}

@media (max-width: 620px) {
  .branch-lens {
    width: 100%;
    margin-bottom: 20px;
  }
  .branch-lens :deep(.lens-tabs__track) {
    width: 100%;
  }
  .branch-lens :deep(.lens-tabs__icon) {
    display: none;
  }
  .branch-lens :deep(.lens-tabs__tab) {
    flex: 1 1 0;
    min-width: 0;
    padding-left: 6px;
    padding-right: 6px;
    font-size: 0.7rem;
  }
}

@media (max-width: 380px) {
  .branch-lens :deep(.lens-tabs__tab) {
    padding-left: 3px;
    padding-right: 3px;
    font-size: 0.62rem;
    letter-spacing: 0;
  }
}

@media (max-width: 880px) {
  .story-grid,
  .faq-grid {
    grid-template-columns: 1fr;
  }
}
</style>
