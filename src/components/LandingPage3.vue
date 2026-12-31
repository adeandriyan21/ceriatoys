<script setup>
import { useStore, formatRupiah } from '../composables/useStore.js'
import ToyArt from './ToyArt.vue'

const { currentUser, navigate, openLogin } = useStore()

const giftSteps = [
  {
    step: '01',
    title: 'Pilih Mainan',
    desc: 'Tentukan mainan favorit dari katalog yang sudah dikurasi tim kami.',
  },
  {
    step: '02',
    title: 'Kami Bungkus',
    desc: 'Kertas kado minimalis, pita satin, dan kartu ucapan ditulis rapi.',
  },
  {
    step: '03',
    title: 'Kirim ke Penerima',
    desc: 'Paket dikirim langsung ke alamat penerima tanpa label harga.',
  },
]

const giftServices = [
  {
    title: 'Gratis Bungkus Kado',
    desc: 'Setiap paket kado dibungkus kertas kado minimalis dengan pita satin.',
    icon: 'gift',
  },
  {
    title: 'Kartu Ucapan Custom',
    desc: 'Tulis pesan ulang tahun, apresiasi, atau ucapan keluarga saat checkout.',
    icon: 'card',
  },
  {
    title: 'Pelindung Ganda',
    desc: 'Mainan dilapisi bubble wrap dan kardus tebal agar aman sampai tujuan.',
    icon: 'shield',
  },
  {
    title: 'Kirim Langsung',
    desc: 'Alamat penerima bisa berbeda dari pembeli, tanpa harga di dalam paket.',
    icon: 'truck',
  },
]

const bundles = [
  {
    name: 'Paket Kado Balita Ceria',
    badge: 'Gratis Bungkus Kado',
    arts: ['blocks', 'bear'],
    items: 'Balok Kayu Pelangi 60 Pcs + Boneka Beruang Lembut',
    normalPrice: 310000,
    bundlePrice: 255000,
  },
  {
    name: 'Paket Engineer Muda STEM',
    badge: 'Termasuk Kartu Ucapan',
    arts: ['robot', 'rocket'],
    items: 'RoboBuddy Pintar + Set Roket Antariksa & Astronot',
    normalPrice: 574000,
    bundlePrice: 500000,
  },
  {
    name: 'Paket Malam Keluarga Seru',
    badge: 'Pelindung Ganda',
    arts: ['boardgame', 'puzzle'],
    items: 'Petualangan Kota Board Game + Puzzle Peta Dunia 3D',
    normalPrice: 294000,
    bundlePrice: 250000,
  },
]

const testimonials = [
  {
    initial: 'N',
    color: '#BD3F4D',
    parent: 'Ibu Nadia — Jakarta',
    toy: 'Balok Kayu Pelangi 60 Pcs',
    quote:
      'Kayunya halus sekali, warnanya natural dan tidak berbau cat. Anak saya umur 2,5 tahun betah bermain tanpa gawai.',
  },
  {
    initial: 'H',
    color: '#435D75',
    parent: 'Pak Hendra — Bandung',
    toy: 'RoboBuddy Pintar Interaktif',
    quote:
      'Pengemasan rapi dengan pelindung tebal, kado ulang tahun keponakan langsung dibungkus elegan tanpa biaya tambahan.',
  },
  {
    initial: 'R',
    color: '#3E6B59',
    parent: 'Ibu Ratna — Surabaya',
    toy: 'Petualangan Kota Board Game',
    quote:
      'Paket kadonya rapi banget—kertas kado tebal, pita satin, dan kartu ucapannya ditulis tangan. Keponakan saya senang sekali.',
  },
]

function goShop() {
  if (currentUser.value?.role === 'user') {
    navigate('products')
    return
  }
  openLogin('user')
}
</script>

<template>
  <div class="landing-three">
    <section class="gift-hero">
      <div class="gift-glow" />
      <div class="container gift-grid">
        <div>
          <span class="badge badge-amber">Layanan Hadiah</span>
          <h1>Paket Kado Siap Kirim untuk <em>Momen Berharga</em></h1>
          <p class="gift-sub">
            Pilih mainan favorit si kecil, lalu biarkan kami yang membungkusnya. Setiap paket
            kado dilengkapi kertas kado minimalis, pita satin, dan kartu ucapan yang bisa kamu
            tulis sendiri.
          </p>

          <div class="gift-steps">
            <div v-for="item in giftSteps" :key="item.step" class="step-card card">
              <span class="step-num tabular-nums">{{ item.step }}</span>
              <strong>{{ item.title }}</strong>
              <small>{{ item.desc }}</small>
            </div>
          </div>

          <div class="gift-actions">
            <button class="btn btn-primary btn-lg" @click="goShop">
              {{ currentUser ? 'Pesan Paket Kado' : 'Masuk & Pesan Kado' }}
            </button>
            <button class="btn btn-outline btn-lg" @click="navigate('landing-4')">
              Info Cabang &amp; Garansi &rarr;
            </button>
          </div>
        </div>

        <div class="gift-highlight card">
          <span class="badge badge-coral">Layanan Hadiah</span>
          <div class="highlight-arts">
            <div class="art-orb"><ToyArt type="rccar" :size="84" /></div>
            <div class="art-orb"><ToyArt type="drone" :size="84" /></div>
          </div>
          <h3>Gratis Bungkus Kado &amp; Kartu Ucapan</h3>
          <p>
            Dirancang khusus untuk momen ulang tahun, apresiasi prestasi, hingga bingkisan
            keluarga.
          </p>
          <div class="gift-perks">
            <span>Kertas Kado Minimalis</span>
            <span>Kartu Ucapan</span>
            <span>Pelindung Ganda</span>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="sec-head">
          <div>
            <span class="badge badge-coral">Layanan Kado</span>
            <h2>Semua yang Kamu Butuhkan untuk Memberi Hadiah</h2>
          </div>
        </div>

        <div class="grid-4">
          <article v-for="service in giftServices" :key="service.title" class="card service-card">
            <span class="service-icon">
              <svg v-if="service.icon === 'gift'" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 12 20 22 4 22 4 12" />
                <rect x="2" y="7" width="20" height="5" />
                <line x1="12" y1="22" x2="12" y2="7" />
                <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
              </svg>
              <svg v-else-if="service.icon === 'card'" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M7 10h10" />
                <path d="M7 14h6" />
              </svg>
              <svg v-else-if="service.icon === 'shield'" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z" />
                <polyline points="9 12 11.5 14.5 15.5 10.5" />
              </svg>
              <svg v-else width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <rect x="1" y="6" width="14" height="11" rx="1.5" />
                <path d="M15 10h4l3 3.5V17h-7z" />
                <circle cx="6" cy="19" r="1.8" />
                <circle cx="18" cy="19" r="1.8" />
              </svg>
            </span>
            <h3>{{ service.title }}</h3>
            <p>{{ service.desc }}</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section bundle-band">
      <div class="container">
        <div class="sec-head">
          <div>
            <span class="badge badge-slate">Kurasi Bundling</span>
            <h2>Paket Kado Pilihan Keluarga</h2>
          </div>
        </div>

        <div class="grid-3">
          <div
            v-for="b in bundles"
            :key="b.name"
            class="card bundle-card"
          >
            <span class="badge badge-mint">{{ b.badge }}</span>
            <div class="bundle-arts">
              <ToyArt :type="b.arts[0]" :size="72" />
              <span class="plus">+</span>
              <ToyArt :type="b.arts[1]" :size="72" />
            </div>
            <h3>{{ b.name }}</h3>
            <p class="bundle-items">{{ b.items }}</p>
            <div class="bundle-prices tabular-nums">
              <strong>{{ formatRupiah(b.bundlePrice) }}</strong>
              <span class="strike">{{ formatRupiah(b.normalPrice) }}</span>
            </div>
            <button class="btn btn-dark full-btn" @click="goShop">
              Pesan Paket Kado
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="sec-head">
          <div>
            <span class="badge badge-slate">Ulasan Terverifikasi</span>
            <h2>Dipercaya Keluarga Indonesia</h2>
          </div>
        </div>

        <div class="grid-3">
          <blockquote v-for="t in testimonials" :key="t.parent" class="card testi-card">
            <div class="testi-top">
              <div class="stars">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
              <span class="badge badge-mint">Terverifikasi</span>
            </div>
            <p>"{{ t.quote }}"</p>
            <footer>
              <div class="testi-avatar" :style="{ background: t.color }">{{ t.initial }}</div>
              <div>
                <strong>{{ t.parent }}</strong>
                <small>{{ t.toy }}</small>
              </div>
            </footer>
          </blockquote>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.gift-hero {
  position: relative;
  overflow: hidden;
  background: transparent;
  padding: 76px 0 54px;
  border-bottom: none;
}

.gift-glow {
  position: absolute;
  width: 780px;
  height: 780px;
  top: -320px;
  right: -160px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 190, 136, 0.24) 0%, rgba(200, 118, 104, 0.12) 40%, transparent 70%);
  filter: blur(42px);
  pointer-events: none;
}

.gift-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 44px;
  align-items: center;
}

.gift-hero h1 {
  font-size: clamp(2.5rem, 4.4vw, 3.7rem);
  letter-spacing: -0.04em;
  line-height: 1.05;
  color: #fffaf4;
  margin: 18px 0 16px;
  text-wrap: balance;
}

.gift-hero h1 em {
  font-style: normal;
  font-weight: 800;
  background: linear-gradient(104deg, #ffeacb 0%, #f9c48c 46%, #f39f7c 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.gift-sub {
  color: rgba(252, 242, 232, 0.84);
  font-size: 1rem;
  max-width: 540px;
  line-height: 1.74;
}

.gift-steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 26px 0;
}

.step-card {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  border-radius: 20px;
  box-shadow: 0 18px 38px -24px rgba(0, 0, 0, 0.66), inset 0 1px 0 rgba(255, 255, 255, 0.22);
}

.step-num {
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--primary);
}

.step-card strong {
  font-size: 0.9rem;
  color: var(--ink);
}

.step-card small {
  font-size: 0.78rem;
  line-height: 1.55;
  color: var(--ink-muted);
}

.gift-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.gift-highlight {
  padding: 34px 26px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  border-radius: 32px;
  box-shadow:
    0 44px 90px -34px rgba(0, 0, 0, 0.78),
    0 0 70px -28px rgba(244, 160, 86, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    inset 0 -1px 0 rgba(255, 255, 255, 0.05);
  background: var(--glass-fill);
}

.highlight-arts {
  display: flex;
  justify-content: center;
  gap: 14px;
  margin: 6px 0;
}

.art-orb {
  width: 110px;
  height: 110px;
  border-radius: 50%;
  background: radial-gradient(circle at 32% 24%, rgba(255, 232, 200, 0.3), rgba(255, 255, 255, 0.06) 62%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.26), 0 16px 30px -18px rgba(0, 0, 0, 0.6);
  display: grid;
  place-items: center;
  transition: transform 0.25s var(--ease-out);
}

.gift-highlight:hover .art-orb {
  transform: translateY(-2px);
}

.gift-highlight h3 {
  font-size: 1.15rem;
}

.gift-highlight p {
  font-size: 0.89rem;
  color: var(--ink-muted);
  max-width: 340px;
}

.gift-perks {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  margin-top: 2px;
}

.gift-perks span {
  font-size: 0.71rem;
  font-weight: 600;
  color: var(--ink-soft);
  background: var(--surface-soft);
  border: 1px solid var(--border);
  padding: 4px 10px;
  border-radius: 999px;
}

.section {
  padding: 72px 0;
}

.sec-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 32px;
  flex-wrap: wrap;
}

.sec-head h2 {
  font-size: clamp(1.85rem, 3vw, 2.5rem);
  margin-top: 12px;
  color: #fffaf3;
}

.service-card {
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 9px;
  transition: transform 0.24s var(--ease-out), box-shadow 0.24s var(--ease-out), border-color 0.24s var(--ease-out);
}

.service-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
  border-color: var(--border-strong);
}

.service-icon {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at 30% 25%, rgba(255, 226, 186, 0.3), rgba(255, 255, 255, 0.07) 62%);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #ffd7a5;
  margin-bottom: 2px;
}

.service-card h3 {
  font-size: 0.98rem;
}

.service-card p {
  font-size: 0.85rem;
  line-height: 1.6;
  color: var(--ink-muted);
}

.bundle-band {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.024) 0%, rgba(255, 255, 255, 0.006) 50%, rgba(255, 255, 255, 0.02) 100%);
  border-top: 1px solid rgba(255, 255, 255, 0.055);
  border-bottom: 1px solid rgba(255, 255, 255, 0.055);
}

.bundle-card {
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  background: var(--glass-fill);
  transition: transform 0.24s var(--ease-out), box-shadow 0.24s var(--ease-out), border-color 0.24s var(--ease-out);
}

.bundle-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md), 0 0 40px -16px rgba(244, 160, 86, 0.5);
  border-color: rgba(255, 255, 255, 0.32);
}

.bundle-arts {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  background: linear-gradient(165deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.03) 100%);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 20px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 -14px 26px rgba(0, 0, 0, 0.18);
  padding: 18px;
}

.plus {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--surface);
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
  font-weight: 600;
  font-size: 0.85rem;
  color: var(--ink-muted);
}

.bundle-card h3 {
  font-size: 1.04rem;
}

.bundle-items {
  font-size: 0.85rem;
  color: var(--ink-muted);
  flex: 1;
  line-height: 1.58;
}

.bundle-prices {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.bundle-prices strong {
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--ink);
}

.strike {
  text-decoration: line-through;
  color: var(--ink-muted);
  font-size: 0.82rem;
}

.full-btn {
  width: 100%;
  margin-top: 8px;
}

.testi-card {
  margin: 0;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  transition: transform 0.22s var(--ease-out), box-shadow 0.22s var(--ease-out);
}

.testi-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.testi-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stars {
  color: var(--amber);
  font-size: 0.92rem;
  letter-spacing: 0.14em;
}

.testi-card p {
  font-size: 0.91rem;
  color: var(--ink-soft);
  line-height: 1.68;
  flex: 1;
}

.testi-card footer {
  padding-top: 14px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  gap: 11px;
}

.testi-avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  color: #24170d;
  background: linear-gradient(135deg, #ffd596 0%, #e8913f 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 8px 16px -10px rgba(0, 0, 0, 0.55);
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 0.95rem;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.testi-card footer strong {
  display: block;
  font-size: 0.88rem;
}

.testi-card footer small {
  color: var(--ink-muted);
  font-size: 0.76rem;
}

@media (max-width: 880px) {
  .gift-grid {
    grid-template-columns: 1fr;
  }
  .gift-steps {
    grid-template-columns: 1fr;
  }
}
</style>
