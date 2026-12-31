<script setup>
import { ref, computed, watch } from 'vue'
import { useStore, formatRupiah } from '../composables/useStore.js'
import { TOY_CATEGORIES, AGE_RANGES } from '../data/initialData.js'
import ToyArt from './ToyArt.vue'
import ProductModal from './ProductModal.vue'
import GlassLensTabs from './GlassLensTabs.vue'
import CategoryDock from './CategoryDock.vue'

const CATEGORY_META = {
  Semua: { icon: 'sparkle' },
  Edukatif: { icon: 'edu' },
  Konstruksi: { icon: 'blocks' },
  'Boneka & Plush': { icon: 'heart' },
  'Action Figure': { icon: 'rocket' },
  'Kendaraan & RC': { icon: 'car' },
  'Board Game': { icon: 'dice' },
}
const categoryItems = TOY_CATEGORIES.map((cat) => ({
  value: cat,
  label: cat,
  icon: CATEGORY_META[cat]?.icon || 'tag',
}))

const {
  state,
  currentUser,
  canManageCatalog,
  getEffectivePrice,
  addToCart,
  addProduct,
  updateProduct,
  deleteProduct,
  navigate,
  catalogCategoryRequest,
} = useStore()

const isCashierMode = computed(() => currentUser.value?.role === 'admin')

const searchQuery = ref('')
const selectedCategory = ref('Semua')
const selectedAge = ref('Semua Usia')
const sortBy = ref('featured')

watch(
  catalogCategoryRequest,
  (cat) => {
    if (!cat) return
    selectedCategory.value = cat
    catalogCategoryRequest.value = ''
  },
  { immediate: true }
)

const detailProduct = ref(null)
const detailQty = ref(1)

const showCrudModal = ref(false)
const editingProduct = ref(null)

const filteredProducts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  let list = state.products.filter((p) => {
    const matchCat = selectedCategory.value === 'Semua' || p.category === selectedCategory.value
    const matchAge = selectedAge.value === 'Semua Usia' || p.ageRange === selectedAge.value
    const matchQ =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    return matchCat && matchAge && matchQ
  })

  if (sortBy.value === 'price-asc') {
    list = [...list].sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b))
  } else if (sortBy.value === 'price-desc') {
    list = [...list].sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a))
  } else if (sortBy.value === 'popular') {
    list = [...list].sort((a, b) => (b.sold || 0) - (a.sold || 0))
  }
  return list
})

function openDetail(product) {
  detailProduct.value = product
  detailQty.value = 1
}

function addFromDetail() {
  if (!detailProduct.value) return
  addToCart(detailProduct.value.id, detailQty.value)
  detailProduct.value = null
}

function openCreateModal() {
  editingProduct.value = null
  showCrudModal.value = true
}

function openEditModal(product) {
  editingProduct.value = product
  showCrudModal.value = true
}

function handleSaveProduct(payload) {
  if (editingProduct.value) {
    updateProduct(editingProduct.value.id, payload)
  } else {
    addProduct(payload)
  }
  showCrudModal.value = false
}
</script>

<template>
  <div class="container page-wrap">
    <div class="catalog-layout">
      <div class="catalog-rail">
        <CategoryDock
          class="catalog-dock"
          :items="categoryItems"
          v-model="selectedCategory"
          aria-label="Kategori mainan"
        />
      </div>

      <div class="catalog-main">
    <div class="catalog-banner">
      <div>
        <span class="badge" :class="isCashierMode ? 'badge-amber' : 'badge-coral'">{{ isCashierMode ? 'Mode Kasir' : 'Katalog Mainan' }}</span>
        <h1>{{ isCashierMode ? 'Kasir - Pilih & Proses Pesanan' : 'Temukan Mainan Favoritmu' }}</h1>
        <p>
          <template v-if="isCashierMode">
            Pilih produk, tambahkan ke keranjang, lalu checkout untuk mencatat transaksi pelanggan.
          </template>
          <template v-else>
            {{ state.settings.bannerText }}
          </template>
          <strong v-if="state.settings.globalDiscountPercent > 0" class="global-disc-pill">
            Diskon Global Toko {{ state.settings.globalDiscountPercent }}% Aktif!
          </strong>
        </p>
      </div>

      <div class="banner-actions">
        <button
          v-if="canManageCatalog"
          class="btn btn-amber"
          @click="openCreateModal"
        >
          + Tambah Mainan
        </button>
        <button class="btn btn-primary" @click="navigate('cart')">
          Lihat Keranjang
        </button>
      </div>
    </div>

    <div class="card filter-bar">
      <div class="search-row">
        <div class="search-field">
          <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            v-model="searchQuery"
            class="input search-input"
            placeholder="Cari nama mainan, kategori, atau deskripsi..."
          />
        </div>
        <select v-model="selectedAge" class="select filter-select">
          <option v-for="age in AGE_RANGES" :key="age" :value="age">{{ age }}</option>
        </select>
        <select v-model="sortBy" class="select filter-select">
          <option value="featured">Urutan: Unggulan</option>
          <option value="popular">Paling Laris</option>
          <option value="price-asc">Harga Termurah</option>
          <option value="price-desc">Harga Termahal</option>
        </select>
      </div>

      <div class="cat-inline">
        <GlassLensTabs
          class="cat-lens"
          :items="categoryItems"
          v-model="selectedCategory"
          aria-label="Kategori mainan"
          variant="compact"
          lens="frosted"
          scrollable
        />
      </div>
    </div>

    <div v-if="filteredProducts.length === 0" class="card empty-box">
      <h3>Mainan tidak ditemukan</h3>
      <p>Coba ubah kata kunci pencarian atau pilih kategori lain.</p>
      <button
        class="btn btn-outline btn-sm"
        @click="searchQuery = ''; selectedCategory = 'Semua'; selectedAge = 'Semua Usia'"
      >
        Reset Filter
      </button>
    </div>

    <div v-else class="grid-4 product-grid">
      <article v-for="item in filteredProducts" :key="item.id" class="card product-card">
        <button
          class="art-stage"
          :style="{ background: `linear-gradient(180deg, ${item.accentColor}14 0%, ${item.accentColor}06 100%)` }"
          @click="openDetail(item)"
        >
          <span class="badge badge-coral card-badge">{{ item.badge }}</span>
          <span
            class="badge card-stock tabular-nums"
            :class="item.stock > 5 ? 'badge-mint' : 'badge-coral'"
          >
            {{ item.stock > 0 ? `Stok ${item.stock}` : 'Habis' }}
          </span>
          <img
            v-if="item.image"
            :src="item.image"
            :alt="item.name"
            class="product-img"
          />
          <ToyArt v-else :type="item.svgKey" :size="112" />
        </button>

        <div class="product-body">
          <div class="meta-line">
            <span>{{ item.category }}</span>
            <span>{{ item.ageRange }}</span>
          </div>

          <h3 class="product-title" @click="openDetail(item)">{{ item.name }}</h3>

          <div class="rating-line">
            <span class="star">&#9733; {{ item.rating }}</span>
            <span class="muted tabular-nums">Terjual {{ item.sold }}</span>
          </div>

          <div class="price-block tabular-nums">
            <strong>{{ formatRupiah(getEffectivePrice(item)) }}</strong>
            <span
              v-if="item.originalPrice > getEffectivePrice(item)"
              class="strike"
            >
              {{ formatRupiah(item.originalPrice) }}
            </span>
          </div>

          <div class="card-actions">
            <button
              class="btn btn-primary btn-sm flex-1"
              :disabled="item.stock <= 0"
              @click="addToCart(item.id, 1)"
            >
              {{ item.stock > 0 ? '+ Keranjang' : 'Stok Habis' }}
            </button>
            <button class="btn btn-outline btn-sm" @click="openDetail(item)">
              Detail
            </button>
          </div>

          <div v-if="canManageCatalog" class="admin-row">
            <button class="btn btn-outline btn-sm flex-1" @click="openEditModal(item)">
              Edit
            </button>
            <button class="btn btn-danger btn-sm" @click="deleteProduct(item.id)">
              Hapus
            </button>
          </div>
        </div>
      </article>
    </div>
      </div>
    </div>

    <div v-if="detailProduct" class="modal-backdrop" @click.self="detailProduct = null">
      <div class="modal-box detail-modal">
        <div class="detail-hero" :style="{ background: detailProduct.accentColor + '14' }">
          <img
            v-if="detailProduct.image"
            :src="detailProduct.image"
            :alt="detailProduct.name"
            class="detail-img"
          />
          <ToyArt v-else :type="detailProduct.svgKey" :size="148" />
        </div>
        <div class="detail-info">
          <div class="detail-top">
            <span class="badge badge-user">{{ detailProduct.category }}</span>
            <span class="badge badge-slate">{{ detailProduct.ageRange }}</span>
            <span class="badge badge-mint tabular-nums">Stok: {{ detailProduct.stock }}</span>
          </div>

          <h2>{{ detailProduct.name }}</h2>
          <p class="detail-desc">{{ detailProduct.description }}</p>

          <div class="detail-price tabular-nums">
            <strong>{{ formatRupiah(getEffectivePrice(detailProduct)) }}</strong>
            <span
              v-if="detailProduct.originalPrice > getEffectivePrice(detailProduct)"
              class="strike"
            >
              {{ formatRupiah(detailProduct.originalPrice) }}
            </span>
          </div>

          <div class="qty-row">
            <label>Jumlah:</label>
            <div class="qty-stepper">
              <button
                type="button"
                @click="detailQty = Math.max(1, detailQty - 1)"
              >
                &minus;
              </button>
              <span class="tabular-nums">{{ detailQty }}</span>
              <button
                type="button"
                @click="detailQty = Math.min(detailProduct.stock || 1, detailQty + 1)"
              >
                +
              </button>
            </div>
          </div>

          <div class="detail-actions">
            <button class="btn btn-outline" @click="detailProduct = null">Tutup</button>
            <button
              class="btn btn-primary"
              :disabled="detailProduct.stock <= 0"
              @click="addFromDetail"
            >
              Masukkan Keranjang
            </button>
          </div>
        </div>
      </div>
    </div>

    <ProductModal
      :open="showCrudModal"
      :product="editingProduct"
      @close="showCrudModal = false"
      @save="handleSaveProduct"
    />
  </div>
</template>

<style scoped>
.page-wrap {
  padding-top: 30px;
  padding-bottom: 64px;
}

/* Floating category dock on the left + catalog content on the right. */
.catalog-layout {
  display: grid;
  grid-template-columns: 66px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

/* The dock floats mid-height beside the catalog (like a desktop app sidebar) and
   stays vertically centred while the page scrolls. Height = 7 items, so half is 181px. */
.catalog-rail {
  position: sticky;
  top: max(92px, calc(50vh - 181px));
  z-index: 30;
  width: 66px;
  margin-top: clamp(0px, calc(50vh - 293px), 320px);
}

.catalog-main {
  min-width: 0;
}

.catalog-banner {
  background: linear-gradient(140deg, rgba(244, 178, 101, 0.2) 0%, rgba(255, 255, 255, 0.075) 42%, rgba(166, 220, 239, 0.1) 100%);
  -webkit-backdrop-filter: blur(26px) saturate(170%);
  backdrop-filter: blur(26px) saturate(170%);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 30px;
  padding: 28px 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  flex-wrap: wrap;
  margin-bottom: 22px;
  box-shadow:
    0 26px 60px -28px rgba(0, 0, 0, 0.68),
    0 0 50px -24px rgba(244, 160, 86, 0.45),
    inset 0 1px 0 rgba(255, 255, 255, 0.26);
}

.catalog-banner h1 {
  font-size: clamp(1.65rem, 2.8vw, 2.15rem);
  margin: 10px 0 6px;
}

.catalog-banner p {
  color: var(--ink-muted);
  font-size: 0.93rem;
}

.global-disc-pill {
  display: inline-block;
  margin-left: 8px;
  background: rgba(155, 232, 199, 0.16);
  border: 1px solid rgba(155, 232, 199, 0.32);
  color: #b6f2dd;
  padding: 3px 11px;
  border-radius: 999px;
  font-size: 0.8rem;
}

.banner-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.filter-bar {
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 24px;
}

.search-row {
  display: grid;
  grid-template-columns: 1.85fr 1fr 1fr;
  gap: 12px;
}

.search-field {
  position: relative;
}

.search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--ink-muted);
  pointer-events: none;
}

.search-input {
  padding-left: 40px;
}

.cat-lens {
  width: 100%;
  margin: -4px 0;
}

/* On narrow / touch screens the inline lens bar replaces the floating dock. */
.cat-inline {
  display: none;
}

.empty-box {
  padding: 52px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.product-card {
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: transform 0.25s var(--ease-out), box-shadow 0.25s var(--ease-out);
}

.product-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md);
}

.product-card:hover :deep(.toy-art) {
  transform: scale(1.07);
}

.product-card:hover .product-img {
  transform: scale(1.07);
}

.art-stage {
  position: relative;
  border: none;
  border-bottom: 1px solid var(--border);
  width: 100%;
  height: 174px;
  display: grid;
  place-items: center;
  cursor: pointer;
  overflow: hidden;
}

.product-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.25s var(--ease-out);
}

.card-badge {
  position: absolute;
  top: 11px;
  left: 11px;
}

.card-stock {
  position: absolute;
  top: 11px;
  right: 11px;
}

.product-body {
  padding: 17px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}

.meta-line {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  color: var(--ink-muted);
  font-weight: 600;
}

.product-title {
  font-size: 1rem;
  line-height: 1.35;
  cursor: pointer;
}

.product-title:hover {
  color: var(--primary);
}

.rating-line {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.79rem;
}

.star {
  color: #ffd08e;
  font-weight: 800;
}

.muted {
  color: var(--ink-muted);
}

.price-block {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-top: auto;
  padding-top: 6px;
}

.price-block strong {
  font-size: 1.1rem;
  font-weight: 800;
  color: var(--primary-dark);
}

.strike {
  text-decoration: line-through;
  color: var(--ink-muted);
  font-size: 0.82rem;
}

.card-actions,
.admin-row {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}

.flex-1 {
  flex: 1;
}

.detail-modal {
  max-width: 680px;
  display: grid;
  grid-template-columns: 0.9fr 1.1fr;
  gap: 24px;
  align-items: center;
}

.detail-hero {
  border-radius: 22px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.03) 100%);
  height: 252px;
  display: grid;
  place-items: center;
  overflow: hidden;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18);
}

.detail-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.detail-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-top {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.detail-info h2 {
  font-size: 1.55rem;
}

.detail-desc {
  font-size: 0.9rem;
  color: var(--ink-muted);
  line-height: 1.6;
}

.detail-price {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.detail-price strong {
  font-size: 1.4rem;
  font-weight: 800;
  color: var(--primary-dark);
}

.qty-row {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 700;
  font-size: 0.88rem;
}

.qty-stepper {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-pill);
  background: var(--surface-soft);
  overflow: hidden;
}

.qty-stepper button {
  width: 34px;
  height: 32px;
  border: none;
  background: transparent;
  font-weight: 800;
  color: var(--ink);
}

.qty-stepper button:hover {
  background: rgba(255, 255, 255, 0.12);
}

.qty-stepper span {
  padding: 0 14px;
  font-weight: 700;
}

.detail-actions {
  display: flex;
  gap: 10px;
  margin-top: 6px;
}

@media (max-width: 900px) {
  .catalog-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
  }
  .catalog-rail {
    display: none;
  }
  .cat-inline {
    display: block;
  }
}

@media (max-width: 760px) {
  .search-row {
    grid-template-columns: 1fr;
  }
  .detail-modal {
    grid-template-columns: 1fr;
  }
}
</style>
