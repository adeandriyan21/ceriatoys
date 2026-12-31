<script setup>
import { ref } from 'vue'
import { useStore, fileToProfileImage } from '../composables/useStore.js'
import ToyArt from './ToyArt.vue'

const { navigate, register, openLogin } = useStore()

const form = ref({
  name: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
  avatarImage: '',
})

const showPassword = ref(false)
const errorMessage = ref('')
const avatarInput = ref(null)

async function handleProfilePicture(event) {
  const file = event.target.files?.[0]
  if (!file) return

  errorMessage.value = ''
  try {
    form.value.avatarImage = await fileToProfileImage(file)
  } catch (error) {
    form.value.avatarImage = ''
    errorMessage.value = error.message || 'Foto profil tidak bisa diproses.'
    event.target.value = ''
  }
}

function clearProfilePicture() {
  form.value.avatarImage = ''
  if (avatarInput.value) avatarInput.value.value = ''
}

async function handleRegister() {
  errorMessage.value = ''

  if (!form.value.name.trim() || !form.value.username.trim() || !form.value.email.trim() || !form.value.password || !form.value.confirmPassword) {
    errorMessage.value = 'Semua field wajib diisi.'
    return
  }
  if (form.value.password.length < 6) {
    errorMessage.value = 'Password minimal 6 karakter.'
    return
  }
  if (form.value.password !== form.value.confirmPassword) {
    errorMessage.value = 'Konfirmasi password tidak sama.'
    return
  }

  const result = register(form.value)
  if (!result.ok) {
    errorMessage.value = result.message
  }
}
</script>

<template>
  <div class="register-page">
    <div class="register-grid-bg" />
    <div class="register-ambient register-ambient-1" />
    <div class="register-ambient register-ambient-2" />
    <div class="register-ambient register-ambient-3" />

    <main class="container register-wrap">
      <section class="card register-card">
        <button type="button" class="back-login" @click="openLogin('user')">
          <span aria-hidden="true">&larr;</span>
          Kembali Masuk
        </button>

        <div class="register-header">
          <div class="brand-mark">
            <ToyArt type="blocks" :size="42" />
          </div>
          <span class="brand-eyebrow">CeriaToys Portal</span>
          <h1>Buat Akun</h1>
          <p class="muted">Daftar cepat untuk belanja mainan, simpan keranjang, dan memantau pesanan.</p>
        </div>

        <form class="register-form" @submit.prevent="handleRegister">
          <div class="field profile-picture-field">
            <label for="register-avatar-image">Foto Profil</label>
            <div class="profile-upload">
              <div class="avatar-preview">
                <img v-if="form.avatarImage" :src="form.avatarImage" alt="Preview foto profil" />
                <span v-else aria-hidden="true">+</span>
              </div>
              <div class="profile-upload-copy">
                <input
                  id="register-avatar-image"
                  ref="avatarInput"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  @change="handleProfilePicture"
                />
                <small>Opsional. JPG, PNG, atau WebP. Maks. 5 MB.</small>
                <button
                  v-if="form.avatarImage"
                  type="button"
                  class="remove-picture"
                  @click="clearProfilePicture"
                >
                  Hapus foto
                </button>
              </div>
            </div>
          </div>

          <div class="form-grid">
            <div class="field">
              <label for="register-name">Nama Lengkap</label>
              <div class="input-icon-wrap">
                <svg class="field-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                <input id="register-name" v-model="form.name" type="text" class="input with-icon" placeholder="Nama lengkap" autocomplete="name" required />
              </div>
            </div>

            <div class="field">
              <label for="register-username">Username</label>
              <div class="input-icon-wrap">
                <svg class="field-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.93 7.94" />
                </svg>
                <input id="register-username" v-model="form.username" type="text" class="input with-icon" placeholder="username" autocomplete="username" required />
              </div>
            </div>
          </div>

          <div class="field">
            <label for="register-email">Email</label>
            <div class="input-icon-wrap">
              <svg class="field-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
              <input id="register-email" v-model="form.email" type="email" class="input with-icon" placeholder="email@ceriatoys.id" autocomplete="email" required />
            </div>
          </div>

          <div class="form-grid">
            <div class="field">
              <label for="register-password">Password</label>
              <div class="input-icon-wrap">
                <svg class="field-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input
                  id="register-password"
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  class="input with-icon with-toggle"
                  placeholder="Minimal 6 karakter"
                  autocomplete="new-password"
                  minlength="6"
                  required
                />
                <button type="button" class="toggle-pw" :aria-label="showPassword ? 'Sembunyikan password' : 'Lihat password'" @click="showPassword = !showPassword">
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

            <div class="field">
              <label for="register-confirm-password">Konfirmasi Password</label>
              <div class="input-icon-wrap">
                <svg class="field-icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <polyline points="9 12 11 14 15 10" />
                </svg>
                <input
                  id="register-confirm-password"
                  v-model="form.confirmPassword"
                  :type="showPassword ? 'text' : 'password'"
                  class="input with-icon"
                  placeholder="Ulangi password"
                  autocomplete="new-password"
                  minlength="6"
                  required
                />
              </div>
            </div>
          </div>

          <div v-if="errorMessage" class="register-error" role="alert">
            {{ errorMessage }}
          </div>

          <button type="submit" class="btn btn-primary btn-lg register-submit">
            <span>Buat Akun Saya</span>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <line x1="19" y1="8" x2="19" y2="14" />
              <line x1="22" y1="11" x2="16" y2="11" />
            </svg>
          </button>
        </form>

        <div class="register-switch">
          <span>Sudah punya akun?</span>
          <button type="button" class="login-link" @click="openLogin('user')">Masuk</button>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.register-page {
  position: relative;
  overflow: hidden;
  min-height: 100vh;
  padding: 40px 0;
  display: flex;
  align-items: center;
  background:
    radial-gradient(ellipse 560px 360px at 10% 8%, rgba(244, 168, 96, 0.18), transparent 60%),
    radial-gradient(ellipse 520px 340px at 88% 92%, rgba(190, 96, 50, 0.2), transparent 60%),
    radial-gradient(ellipse 430px 280px at 82% 12%, rgba(255, 214, 160, 0.1), transparent 58%),
    radial-gradient(ellipse 430px 300px at 18% 88%, rgba(150, 140, 60, 0.1), transparent 58%),
    transparent;
}

.register-grid-bg {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(255, 244, 230, 0.11) 1px, transparent 1px);
  background-size: 24px 24px;
  mask-image: radial-gradient(ellipse at center, black 35%, transparent 82%);
  -webkit-mask-image: radial-gradient(ellipse at center, black 35%, transparent 82%);
  pointer-events: none;
}

.register-ambient {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
  filter: blur(80px);
}

.register-ambient-1 {
  width: 360px;
  height: 360px;
  top: -120px;
  left: -80px;
  background: rgba(244, 160, 84, 0.34);
}

.register-ambient-2 {
  width: 340px;
  height: 340px;
  right: -90px;
  bottom: -110px;
  background: rgba(214, 110, 60, 0.3);
}

.register-ambient-3 {
  width: 280px;
  height: 280px;
  right: 22%;
  top: -110px;
  background: rgba(176, 160, 62, 0.22);
}

.register-wrap {
  position: relative;
  z-index: 1;
  max-width: 580px;
}

.register-card {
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
  animation: registerIn 0.45s var(--ease-out);
}

.back-login {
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

.back-login:hover {
  transform: translateY(-1px);
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(255, 255, 255, 0.42);
  color: #fff;
}

.register-header {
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
  background: radial-gradient(circle at 30% 24%, rgba(255, 228, 190, 0.36), rgba(155, 232, 199, 0.12) 62%);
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

.register-header h1 {
  font-size: 1.95rem;
  line-height: 1.12;
  color: #fffaf3;
}

.muted {
  color: var(--ink-muted);
  font-size: 0.88rem;
  line-height: 1.55;
  max-width: 360px;
}

.register-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.profile-picture-field {
  padding: 14px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 22px;
  background: rgba(12, 8, 7, 0.26);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.profile-upload {
  display: flex;
  align-items: center;
  gap: 14px;
}

.avatar-preview {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.24);
  display: grid;
  place-items: center;
  overflow: hidden;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.08);
  color: var(--ink-muted);
  font-size: 1.5rem;
  font-weight: 700;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.avatar-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.profile-upload-copy {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  flex: 1;
}

.profile-upload-copy input {
  max-width: 100%;
  font-size: 0.78rem;
  color: var(--ink-muted);
  cursor: pointer;
}

.profile-upload-copy input::file-selector-button {
  margin-right: 10px;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: linear-gradient(140deg, rgba(255, 255, 255, 0.17) 0%, rgba(255, 255, 255, 0.06) 100%);
  color: var(--ink);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 8px 18px -12px rgba(0, 0, 0, 0.6);
  transition: background 0.16s ease, border-color 0.16s ease;
}

.profile-upload-copy input::file-selector-button:hover {
  background: linear-gradient(140deg, rgba(255, 255, 255, 0.25) 0%, rgba(255, 255, 255, 0.1) 100%);
  border-color: rgba(255, 255, 255, 0.4);
}

.profile-upload-copy small {
  color: var(--ink-muted);
  font-size: 0.74rem;
  line-height: 1.4;
}

.remove-picture {
  align-self: flex-start;
  border: none;
  background: transparent;
  color: #ffb3aa;
  padding: 0;
  font-size: 0.76rem;
  font-weight: 700;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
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
  left: 15px;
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

.register-error {
  background: rgba(248, 113, 113, 0.14);
  border: 1px solid rgba(248, 113, 113, 0.34);
  color: #ffc0b8;
  padding: 11px 16px;
  border-radius: 16px;
  font-size: 0.85rem;
  font-weight: 600;
}

.register-submit {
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

.register-submit:hover:not(:disabled) {
  background: linear-gradient(180deg, #ffffff 0%, #faf3ea 56%, #efe2d1 100%);
  box-shadow:
    0 22px 42px -14px rgba(0, 0, 0, 0.76),
    0 0 0 4px rgba(255, 255, 255, 0.1),
    inset 0 1px 0 #ffffff,
    inset 0 -1px 0 rgba(122, 86, 46, 0.28);
}

.register-switch {
  padding-top: 18px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--ink-muted);
  font-size: 0.86rem;
}

.login-link {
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
    background 0.18s var(--ease-out);
}

.login-link:hover {
  transform: translateY(-1px);
  background: rgba(244, 178, 101, 0.26);
}

@keyframes registerIn {
  from {
    opacity: 0;
    transform: translateY(12px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (max-width: 560px) {
  .register-page {
    padding: 24px 0;
  }

  .register-card {
    padding: 28px 22px 24px;
    gap: 19px;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .register-header h1 {
    font-size: 1.6rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .register-card {
    animation: none;
  }
}
</style>