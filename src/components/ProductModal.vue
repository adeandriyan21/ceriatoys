<script setup>
import { ref, watch } from 'vue'
import { TOY_CATEGORIES, AGE_RANGES } from '../data/initialData.js'
import ToyArt from './ToyArt.vue'

const props = defineProps({
  open: Boolean,
  product: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['close', 'save'])

const svgOptions = [
  { key: 'blocks', label: 'Balok Kayu' },
  { key: 'robot', label: 'Robot' },
  { key: 'bear', label: 'Boneka Beruang' },
  { key: 'rccar', label: 'Mobil RC' },
  { key: 'boardgame', label: 'Board Game' },
  { key: 'rocket', label: 'Roket' },
  { key: 'puzzle', label: 'Puzzle' },
  { key: 'dollhouse', label: 'Rumah Boneka' },
  { key: 'dino', label: 'Dinosaurus' },
  { key: 'train', label: 'Kereta Api' },
  { key: 'kitchen', label: 'Dapur Cilik' },
  { key: 'drone', label: 'Drone Mini' },
]

const MAX_IMAGE_SIZE = 5 * 1024 * 1024
const MAX_IMAGE_DIMENSION = 900

const imageInput = ref(null)
const imageLink = ref('')
const imageError = ref('')
const imageUploading = ref(false)

const form = ref({
  name: '',
  category: 'Edukatif',
  ageRange: '4-7 Tahun',
  price: 150000,
  originalPrice: 180000,
  stock: 15,
  badge: 'Baru',
  svgKey: 'blocks',
  accentColor: '#BD3F4D',
  image: '',
  description: '',
})

watch(
  () => [props.open, props.product],
  () => {
    imageError.value = ''
    imageLink.value = ''
    if (props.product) {
      form.value = {
        name: props.product.name,
        category: props.product.category,
        ageRange: props.product.ageRange,
        price: props.product.price,
        originalPrice: props.product.originalPrice,
        stock: props.product.stock,
        badge: props.product.badge || 'Baru',
        svgKey: props.product.svgKey || 'blocks',
        accentColor: props.product.accentColor || '#BD3F4D',
        image: props.product.image || '',
        description: props.product.description || '',
      }
    } else {
      form.value = {
        name: '',
        category: 'Edukatif',
        ageRange: '4-7 Tahun',
        price: 150000,
        originalPrice: 180000,
        stock: 15,
        badge: 'Baru',
        svgKey: 'blocks',
        accentColor: '#BD3F4D',
        image: '',
        description: '',
      }
    }
  },
  { immediate: true }
)

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('read-error'))
    reader.readAsDataURL(file)
  })
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('load-error'))
    img.src = src
  })
}

async function compressImage(file, maxDimension = MAX_IMAGE_DIMENSION, quality = 0.85) {
  const original = await readAsDataUrl(file)
  const img = await loadImage(original)
  const naturalWidth = img.naturalWidth || img.width
  const naturalHeight = img.naturalHeight || img.height
  if (!naturalWidth || !naturalHeight) throw new Error('invalid-image')

  let width = naturalWidth
  let height = naturalHeight
  if (width > maxDimension || height > maxDimension) {
    const ratio = Math.min(maxDimension / width, maxDimension / height)
    width = Math.max(1, Math.round(width * ratio))
    height = Math.max(1, Math.round(height * ratio))
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas-error')

  const outputType = file.type === 'image/png' || file.type === 'image/webp' ? 'image/png' : 'image/jpeg'
  if (outputType === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
  }
  ctx.drawImage(img, 0, 0, width, height)
  return canvas.toDataURL(outputType, quality)
}

async function handleImageChange(event) {
  const file = event.target?.files?.[0]
  if (event.target) event.target.value = ''
  if (!file) return

  imageError.value = ''
  if (!file.type || !file.type.startsWith('image/')) {
    imageError.value = 'File harus berupa gambar.'
    return
  }
  if (file.size > MAX_IMAGE_SIZE) {
    imageError.value = 'Ukuran gambar maksimal 5 MB.'
    return
  }

  imageUploading.value = true
  try {
    form.value.image = await compressImage(file)
  } catch {
    imageError.value = 'Gagal memproses gambar. Coba gunakan file lain.'
  } finally {
    imageUploading.value = false
  }
}

function isValidImageUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function applyImageLink() {
  const url = imageLink.value.trim()
  if (!url) return true
  if (imageUploading.value) return false

  imageError.value = ''
  if (!isValidImageUrl(url)) {
    imageError.value = 'Link gambar harus berupa URL http:// atau https://.'
    return false
  }

  form.value.image = url
  imageLink.value = ''
  if (imageInput.value) imageInput.value.value = ''
  return true
}

function removeImage() {
  form.value.image = ''
  imageLink.value = ''
  imageError.value = ''
  if (imageInput.value) imageInput.value.value = ''
}

function handleSubmit() {
  if (!form.value.name.trim()) return
  if (imageUploading.value) return
  if (imageLink.value.trim() && !applyImageLink()) return
  emit('save', { ...form.value })
}
</script>

<template>
  <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
    <form class="modal-box prod-modal" @submit.prevent="handleSubmit">
      <div class="modal-head">
        <h2>{{ product ? 'Edit Produk Mainan' : 'Tambah Produk Mainan Baru' }}</h2>
        <button type="button" class="btn btn-ghost btn-sm" @click="emit('close')">
          Tutup
        </button>
      </div>

      <div class="preview-strip">
        <div class="preview-art" :style="{ background: form.accentColor + '18' }">
          <img v-if="form.image" :src="form.image" alt="Pratinjau gambar produk" />
          <ToyArt v-else :type="form.svgKey" :size="56" />
        </div>
        <div class="preview-meta">
          <span class="badge badge-coral">{{ form.badge || 'Baru' }}</span>
          <strong>{{ form.name || 'Pratinjau Nama Mainan' }}</strong>
          <small>{{ form.category }} &bull; {{ form.ageRange }}</small>
        </div>
      </div>

      <div class="field">
        <label>Nama Mainan</label>
        <input v-model="form.name" class="input" required placeholder="Contoh: Lego City Pemadam" />
      </div>

      <div class="grid-2">
        <div class="field">
          <label>Kategori</label>
          <select v-model="form.category" class="select">
            <option v-for="c in TOY_CATEGORIES.filter((x) => x !== 'Semua')" :key="c" :value="c">
              {{ c }}
            </option>
          </select>
        </div>

        <div class="field">
          <label>Rekomendasi Usia</label>
          <select v-model="form.ageRange" class="select">
            <option v-for="a in AGE_RANGES.filter((x) => x !== 'Semua Usia')" :key="a" :value="a">
              {{ a }}
            </option>
          </select>
        </div>
      </div>

      <div class="grid-3">
        <div class="field">
          <label>Harga Jual (Rp)</label>
          <input v-model.number="form.price" type="number" min="1000" class="input" required />
        </div>
        <div class="field">
          <label>Harga Coret (Rp)</label>
          <input v-model.number="form.originalPrice" type="number" min="1000" class="input" />
        </div>
        <div class="field">
          <label>Stok</label>
          <input v-model.number="form.stock" type="number" min="0" class="input" required />
        </div>
      </div>

      <div class="grid-3">
        <div class="field">
          <label>Ikon Mainan</label>
          <select v-model="form.svgKey" class="select">
            <option v-for="s in svgOptions" :key="s.key" :value="s.key">
              {{ s.label }}
            </option>
          </select>
        </div>
        <div class="field">
          <label>Label Badge</label>
          <input v-model="form.badge" class="input" placeholder="Terlaris / Promo" />
        </div>
        <div class="field">
          <label>Warna Aksen</label>
          <input v-model="form.accentColor" type="color" class="input color-input" />
        </div>
      </div>

      <div class="field">
        <label>Gambar Produk</label>
        <div class="image-upload-row">
          <input
            ref="imageInput"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            class="image-file-input"
            @change="handleImageChange"
          />
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="imageUploading"
            @click="imageInput?.click()"
          >
            {{ imageUploading ? 'Memproses...' : form.image ? 'Ganti Gambar' : 'Upload Gambar' }}
          </button>
          <button
            v-if="form.image"
            type="button"
            class="btn btn-danger btn-sm"
            @click="removeImage"
          >
            Hapus Gambar
          </button>
          <small class="field-hint">
            JPG, PNG, WEBP, atau GIF. Maks. 5 MB. Gambar otomatis dikecilkan.
          </small>
        </div>

        <div class="image-link-row">
          <input
            v-model="imageLink"
            type="url"
            class="input"
            placeholder="https://contoh.com/gambar.jpg"
            @keydown.enter.prevent="applyImageLink"
          />
          <button type="button" class="btn btn-outline btn-sm" @click="applyImageLink">
            Gunakan Link
          </button>
        </div>
        <small class="field-hint">
          Atau tempel link gambar dari internet (http:// atau https://).
        </small>

        <p v-if="imageError" class="image-error">{{ imageError }}</p>
        <p v-if="!form.image" class="field-hint">
          Tanpa gambar, ikon mainan dipakai sebagai tampilan.
        </p>
      </div>

      <div class="field">
        <label>Deskripsi Mainan</label>
        <textarea
          v-model="form.description"
          rows="3"
          class="textarea"
          placeholder="Jelaskan bahan, manfaat edukatif, dan kelengkapan mainan..."
        />
      </div>

      <div class="modal-actions">
        <button type="button" class="btn btn-outline" @click="emit('close')">
          Batal
        </button>
        <button type="submit" class="btn btn-primary" :disabled="imageUploading">
          {{ product ? 'Simpan Perubahan' : 'Tambahkan Mainan' }}
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.prod-modal {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.modal-head h2 {
  font-size: 1.45rem;
}

.preview-strip {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--surface-soft);
  border: 1px solid var(--border);
}

.preview-art {
  width: 68px;
  height: 68px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  overflow: hidden;
}

.preview-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.preview-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
}

.preview-meta strong {
  font-size: 0.96rem;
}

.preview-meta small {
  font-size: 0.78rem;
  color: var(--ink-muted);
}

.color-input {
  height: 44px;
  padding: 4px;
}

.image-upload-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.image-file-input {
  display: none;
}

.image-link-row {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.image-link-row .input {
  flex: 1;
  min-width: 0;
}

.field-hint {
  display: block;
  color: var(--ink-muted);
  font-size: 0.78rem;
  line-height: 1.4;
}

.image-error {
  color: #ffb3a8;
  font-size: 0.82rem;
  font-weight: 600;
  margin-top: 6px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 6px;
}
</style>
