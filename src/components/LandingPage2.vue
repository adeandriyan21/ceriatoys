<script setup>
import { ref, computed } from 'vue'
import { useStore, formatRupiah } from '../composables/useStore.js'
import ToyArt from './ToyArt.vue'

const { state, currentUser, getEffectivePrice, navigate } = useStore()

const ageGuides = [
  {
    range: '1-3 Tahun',
    title: 'Sensorik & Motorik Dasar',
    focus: 'Melatih genggaman tangan, pengenalan warna natural, tekstur lembut, serta koordinasi mata-tangan.',
    color: '#f4bd7a',
    tips: 'Pilih ukuran komponen besar agar aman dan gunakan material kayu halus atau kain alami.',
  },
  {
    range: '4-7 Tahun',
    title: 'Imajinasi & Bermain Peran',
    focus: 'Mengembangkan kosakata, empati sosial, konstruksi awal, serta rasa ingin tahu tentang lingkungan.',
    color: '#9be8c7',
    tips: 'Mainan rakit, rumah boneka kayu, puzzle peta, dan set peran sangat efektif membangun kreativitas.',
  },
  {
    range: '8-12 Tahun',
    title: 'Logika STEM & Strategi',
    focus: 'Mengasah pemecahan masalah, logika pemrograman dasar, ketangkasan mekanik, dan sportivitas.',
    color: '#a6dcef',
    tips: 'Robot edukatif, board game strategi keluarga, serta kendaraan kendali melatih fokus dan kolaborasi.',
  },
  {
    range: '12+ Tahun',
    title: 'Hobi, Teknik & Koleksi',
    focus: 'Menyalurkan minat teknologi dirgantara, presisi kontrol, dan hobi kreatif jangka panjang.',
    color: '#d0bcff',
    tips: 'Perangkat kendali presisi dan kit mekanik menantang membantu remaja menyalurkan minat positif.',
  },
]

const selectedAge = ref('4-7 Tahun')

const activeGuide = computed(
  () => ageGuides.find((g) => g.range === selectedAge.value) || ageGuides[0]
)

const matchingToys = computed(() =>
  state.products.filter((p) => p.ageRange === selectedAge.value)
)

const pillars = [
  {
    tag: 'Motorik',
    color: '#9E7334',
    bg: '#F7F1E5',
    art: 'blocks',
    title: 'Motorik Halus & Kasar',
    desc: 'Balok susun, rel kereta kayu, dan puzzle melatih kelenturan jari serta keseimbangan gerakan.',
  },
  {
    tag: 'Sains STEM',
    color: '#435D75',
    bg: '#EEF2F5',
    art: 'robot',
    title: 'Logika & Sains STEM',
    desc: 'Pengenalan sebab-akibat, sensor, dan pemrograman dasar lewat permainan interaktif.',
  },
  {
    tag: 'Bahasa',
    color: '#BD3F4D',
    bg: '#F7ECE8',
    art: 'dollhouse',
    title: 'Kreativitas & Bahasa',
    desc: 'Permainan peran mendorong anak bercerita, berdialog, dan mengekspresikan ide secara terstruktur.',
  },
  {
    tag: 'Sosial',
    color: '#3E6B59',
    bg: '#EDF3F0',
    art: 'boardgame',
    title: 'Sosial & Emosional',
    desc: 'Belajar bergiliran, menyusun strategi bersama keluarga, dan membangun sportivitas.',
  },
]

const heroTiles = [
  { art: 'puzzle', label: 'Puzzle Logika', bg: '#F3F1EC', color: '#3E6B59' },
  { art: 'robot', label: 'Robot STEM', bg: '#EFF1F3', color: '#435D75' },
  { art: 'train', label: 'Motorik Kayu', bg: '#F7F3EB', color: '#9E7334' },
  { art: 'rocket', label: 'Eksplorasi', bg: '#FFF4EB', color: '#BD3F4D' },
]

function countForAge(range) {
  return state.products.filter((p) => p.ageRange === range).length
}

function goShop() {
  navigate(currentUser.value ? 'products' : 'login')
}
</script>

<template>
  <div class="landing-two">
    <section class="edu-hero">
      <div class="edu-glow" />
      <div class="container edu-hero-inner">
        <div class="edu-copy">
          <span class="badge badge-mint">Edukasi &amp; Panduan Usia</span>
          <h1>Mainan Tepat Usia untuk Tumbuh Kembang <em>Optimal</em></h1>
          <p>
            Setiap tahap pertumbuhan anak membutuhkan stimulasi bermain yang selaras. Temukan kurasi mainan berbasis Montessori dan STEM yang disusun oleh tim edukasi kami.
          </p>
          <div class="edu-actions">
            <button class="btn btn-primary btn-lg" @click="goShop">
              {{ currentUser ? 'Pilih di Katalog' : 'Jelajahi Katalog' }}
            </button>
            <button class="btn btn-outline btn-lg" @click="navigate('landing-3')">
              Lihat Paket Kado &rarr;
            </button>
          </div>
        </div>

        <div class="edu-art-cluster card">
          <div
            v-for="tile in heroTiles"
            :key="tile.label"
            class="cluster-tile"
          >
            <ToyArt :type="tile.art" :size="80" />
            <span class="tile-label">{{ tile.label }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="center-title">
          <span class="badge badge-slate">Eksplorasi Interaktif</span>
          <h2>Pilih Rentang Usia</h2>
          <p>Pilih kelompok usia untuk meninjau fokus perkembangan serta koleksi yang direkomendasikan.</p>
        </div>

        <div class="age-tabs" role="tablist">
          <button
            v-for="guide in ageGuides"
            :key="guide.range"
            class="age-tab"
            :class="{ active: selectedAge === guide.range }"
            :style="{ '--tab-accent': guide.color }"
            @click="selectedAge = guide.range"
          >
            <div class="age-tab-top">
              <span class="age-dot" />
              <span class="age-count tabular-nums">{{ countForAge(guide.range) }} Produk</span>
            </div>
            <strong>{{ guide.range }}</strong>
            <small>{{ guide.title }}</small>
          </button>
        </div>

        <div class="card guide-banner" :style="{ borderLeftColor: activeGuide.color }">
          <div>
            <span class="badge badge-slate">Rekomendasi Usia {{ activeGuide.range }}</span>
            <h3>{{ activeGuide.title }}</h3>
            <p class="guide-focus">{{ activeGuide.focus }}</p>
            <p class="guide-tip">
              <strong>Catatan Kurator:</strong> {{ activeGuide.tips }}
            </p>
          </div>
          <button class="btn btn-dark" @click="goShop">
            Belanja Kategori Ini &rarr;
          </button>
        </div>

        <div class="grid-3 matching-grid">
          <article v-for="toy in matchingToys" :key="toy.id" class="card match-card">
            <div class="match-visual">
              <span class="badge badge-slate match-stock tabular-nums">Stok {{ toy.stock }}</span>
              <img v-if="toy.image" :src="toy.image" :alt="toy.name" class="match-img" />
              <ToyArt v-else :type="toy.svgKey" :size="102" />
            </div>
            <div class="match-body">
              <div class="match-meta">
                <span class="badge badge-coral">{{ toy.category }}</span>
                <span class="match-rating">&#9733; {{ toy.rating }}</span>
              </div>
              <h4>{{ toy.name }}</h4>
              <p>{{ toy.description }}</p>
              <div class="match-foot">
                <strong class="tabular-nums">{{ formatRupiah(getEffectivePrice(toy)) }}</strong>
                <button class="btn btn-outline btn-sm" @click="goShop">
                  Detail &amp; Pesan
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="section pillars-band">
      <div class="container">
        <div class="center-title">
          <span class="badge badge-amber">Kurikulum Bermain</span>
          <h2>Empat Pilar Perkembangan</h2>
        </div>

        <div class="grid-4">
          <div v-for="p in pillars" :key="p.title" class="card pillar-card">
            <div class="pillar-top">
              <div class="pillar-icon">
                <ToyArt :type="p.art" :size="54" />
              </div>
              <span class="pillar-tag">
                {{ p.tag }}
              </span>
            </div>
            <h3>{{ p.title }}</h3>
            <p>{{ p.desc }}</p>
          </div>
        </div>

        <div class="safety-box card">
          <div>
            <span class="badge badge-mint">Standar Keamanan Anak</span>
            <h3>Aman Dimainkan, Tenang di Hati Orang Tua</h3>
            <p>
              Seluruh koleksi CeriaToys menggunakan cat berbasis air, sudut kayu teramplas halus, serta material plastik ABS bebas BPA sesuai standar SNI dan EN-71.
            </p>
          </div>
          <button class="btn btn-outline" @click="navigate('landing-4')">
            Cek Garansi &amp; Cabang &rarr;
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.edu-hero {
  position: relative;
  overflow: hidden;
  background: transparent;
  padding: 76px 0 54px;
  border-bottom: none;
}

.edu-glow {
  position: absolute;
  width: 760px;
  height: 760px;
  top: -300px;
  right: -160px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(250, 186, 124, 0.24) 0%, rgba(160, 110, 86, 0.1) 38%, transparent 70%);
  filter: blur(42px);
  pointer-events: none;
}

.edu-hero-inner {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 44px;
  align-items: center;
}

.edu-copy h1 {
  font-size: clamp(2.5rem, 4.4vw, 3.7rem);
  letter-spacing: -0.04em;
  line-height: 1.05;
  margin: 18px 0 18px;
  color: #fffaf4;
  text-wrap: balance;
}

.edu-copy h1 em {
  font-style: normal;
  font-weight: 800;
  background: linear-gradient(104deg, #d9f9eb 0%, #9fe8cb 48%, #f8c690 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.edu-copy p {
  color: rgba(252, 242, 232, 0.84);
  font-size: 1rem;
  max-width: 540px;
  line-height: 1.74;
}

.edu-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.edu-art-cluster {
  padding: 20px;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
  border-radius: 32px;
  box-shadow:
    0 44px 90px -34px rgba(0, 0, 0, 0.78),
    0 0 70px -28px rgba(244, 160, 86, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    inset 0 -1px 0 rgba(255, 255, 255, 0.05);
  background: var(--glass-fill);
}

.cluster-tile {
  border-radius: 22px;
  padding: 20px 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.13) 0%, rgba(255, 255, 255, 0.04) 100%);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
  transition: transform 0.24s var(--ease-out), box-shadow 0.24s var(--ease-out), border-color 0.24s ease;
}

.cluster-tile:hover {
  transform: translateY(-3px);
  border-color: rgba(255, 255, 255, 0.34);
  box-shadow: 0 20px 40px -22px rgba(0, 0, 0, 0.7), 0 0 32px -14px rgba(244, 160, 86, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.24);
}

.cluster-tile:hover :deep(.toy-art) {
  transform: scale(1.06);
}

.tile-label {
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.01em;
  color: #ffe3c0;
}

.section {
  padding: 72px 0;
}

.center-title {
  text-align: center;
  max-width: 620px;
  margin: 0 auto 36px;
}

.center-title h2 {
  font-size: clamp(1.85rem, 3vw, 2.5rem);
  margin: 12px 0;
  color: #fffaf3;
}

.center-title p {
  color: var(--ink-muted);
}

.age-tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-bottom: 24px;
}

.age-tab {
  position: relative;
  padding: 17px 19px;
  border-radius: 22px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: linear-gradient(140deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.045) 55%, rgba(255, 255, 255, 0.07) 100%);
  -webkit-backdrop-filter: blur(22px) saturate(170%);
  backdrop-filter: blur(22px) saturate(170%);
  box-shadow: 0 18px 40px -24px rgba(0, 0, 0, 0.66), inset 0 1px 0 rgba(255, 255, 255, 0.22);
  text-align: left;
  transition: all 0.22s var(--ease-out);
  overflow: hidden;
}

.age-tab::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: var(--tab-accent);
  box-shadow: 0 0 18px var(--tab-accent);
  opacity: 0;
  transition: opacity 0.2s ease;
}

.age-tab:hover {
  transform: translateY(-2px);
  border-color: rgba(255, 255, 255, 0.3);
}

.age-tab-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.age-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--tab-accent);
}

.age-count {
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--ink-muted);
  background: var(--surface-soft);
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--border);
}

.age-tab strong {
  display: block;
  font-family: var(--font-display);
  font-size: 1.18rem;
  font-weight: 600;
  color: var(--ink);
}

.age-tab small {
  color: var(--ink-muted);
  font-size: 0.78rem;
  font-weight: 500;
}

.age-tab.active {
  border-color: var(--tab-accent);
  background: linear-gradient(140deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0.07) 100%);
  box-shadow: 0 22px 44px -22px rgba(0, 0, 0, 0.7), 0 0 34px -14px var(--tab-accent), inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

.age-tab.active::before {
  opacity: 1;
}

.guide-banner {
  padding: 30px 32px;
  border-left: 4px solid var(--secondary);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
  margin-bottom: 28px;
  border-radius: 26px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.055) 45%, rgba(255, 255, 255, 0.08) 100%);
}

.guide-banner h3 {
  font-size: 1.24rem;
  margin: 10px 0 6px;
}

.guide-focus {
  color: var(--ink);
  max-width: 680px;
  margin-bottom: 8px;
  font-size: 0.93rem;
}

.guide-tip {
  font-size: 0.85rem;
  color: var(--ink-muted);
  max-width: 680px;
}

.matching-grid {
  margin-top: 8px;
}

.match-card {
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: transform 0.24s var(--ease-out), box-shadow 0.24s var(--ease-out), border-color 0.24s var(--ease-out);
}

.match-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
  border-color: var(--border-strong);
}

.match-card:hover :deep(.toy-art) {
  transform: scale(1.06);
}

.match-visual {
  position: relative;
  height: 176px;
  background: linear-gradient(165deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.03) 100%);
  display: grid;
  place-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.09);
  overflow: hidden;
}

.match-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.match-stock {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 2;
  background: rgba(16, 11, 9, 0.6);
  -webkit-backdrop-filter: blur(12px) saturate(150%);
  backdrop-filter: blur(12px) saturate(150%);
  color: #fff4e6;
  border-color: rgba(255, 255, 255, 0.22);
}

.match-body {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  flex: 1;
}

.match-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.match-rating {
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--amber);
}

.match-body h4 {
  font-size: 1.02rem;
}

.match-body p {
  font-size: 0.85rem;
  color: var(--ink-muted);
  line-height: 1.58;
  flex: 1;
}

.match-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}

.match-foot strong {
  color: var(--ink);
  font-size: 1.06rem;
  font-weight: 700;
}

.pillars-band {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.024) 0%, rgba(255, 255, 255, 0.006) 50%, rgba(255, 255, 255, 0.02) 100%);
  border-top: 1px solid rgba(255, 255, 255, 0.055);
}

.pillar-card {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: transform 0.22s var(--ease-out), box-shadow 0.22s var(--ease-out);
}

.pillar-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
}

.pillar-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  width: 100%;
  margin-bottom: 4px;
}

.pillar-icon {
  width: 68px;
  height: 68px;
  border-radius: 22px;
  background: radial-gradient(circle at 30% 22%, rgba(255, 232, 200, 0.26), rgba(255, 255, 255, 0.06) 62%);
  border: 1px solid rgba(255, 255, 255, 0.16);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
  display: grid;
  place-items: center;
}

.pillar-tag {
  font-size: 0.67rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 5px 11px;
  border-radius: 999px;
  color: #ffe2bd;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
}

.pillar-card h3 {
  font-size: 1.02rem;
}

.pillar-card p {
  font-size: 0.85rem;
  color: var(--ink-muted);
  line-height: 1.62;
}

.safety-box {
  margin-top: 34px;
  padding: 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
  border-radius: 28px;
  background: linear-gradient(140deg, rgba(155, 232, 199, 0.14) 0%, rgba(255, 255, 255, 0.06) 46%, rgba(244, 178, 101, 0.1) 100%);
}

.safety-box h3 {
  font-size: 1.24rem;
  margin: 10px 0 6px;
}

.safety-box p {
  max-width: 680px;
  font-size: 0.9rem;
  color: var(--ink-muted);
}

@media (max-width: 880px) {
  .edu-hero-inner {
    grid-template-columns: 1fr;
  }
  .age-tabs {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 520px) {
  .age-tabs {
    grid-template-columns: 1fr;
  }
}
</style>
