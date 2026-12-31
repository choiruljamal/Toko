<script setup>
import { reactive, ref, watch } from 'vue'
import { auth, updateProfile } from '../store/auth'
import { updateOrdersEmail } from '../store/orders'
import { toast } from '../store/toasts'
import { initials } from '../utils/format'

const props = defineProps({
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['update:open'])

const form = reactive({ name: '', email: '', phone: '', password: '', confirmPassword: '', avatar: '' })
const error = ref('')
const fileInput = ref(null)

function fillForm() {
  form.name = auth.name || ''
  form.email = auth.email || ''
  form.phone = auth.phone || ''
  form.password = ''
  form.confirmPassword = ''
  form.avatar = auth.avatar || ''
  error.value = ''
}

function pickAvatar() {
  fileInput.value?.click()
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('read-error'))
    reader.readAsDataURL(file)
  })
}

function cropSquareAvatar(dataURL, size = 256) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const side = Math.min(img.width, img.height)
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('canvas-error'))
        return
      }
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, size, size)
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
      resolve(canvas.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => reject(new Error('image-error'))
    img.src = dataURL
  })
}

async function onAvatarChange(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  if (!String(file.type || '').startsWith('image/')) {
    error.value = 'File harus berupa gambar.'
    return
  }
  try {
    const dataUrl = await readFileAsDataURL(file)
    form.avatar = await cropSquareAvatar(dataUrl)
    error.value = ''
  } catch {
    error.value = 'Gagal memuat gambar. Coba gambar lain.'
  }
}

watch(
  () => props.open,
  (open) => {
    if (open) fillForm()
  },
)

function roleLabel(role) {
  if (role === 'operator') return 'Operator (Bos)'
  if (role === 'admin') return 'Admin (Kasir)'
  return 'User (Pelanggan)'
}

function close() {
  emit('update:open', false)
}

function save() {
  error.value = ''
  if (!form.name.trim()) {
    error.value = 'Nama lengkap wajib diisi.'
    return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    error.value = 'Format email tidak valid.'
    return
  }
  if (form.password && form.password.length < 6) {
    error.value = 'Password baru minimal 6 karakter.'
    return
  }
  if (form.password && form.password !== form.confirmPassword) {
    error.value = 'Konfirmasi password tidak sama.'
    return
  }
  const oldEmail = auth.email || ''
  const res = updateProfile({
    name: form.name,
    email: form.email,
    phone: form.phone,
    password: form.password || undefined,
    avatar: form.avatar,
  })
  if (!res.ok) {
    error.value = res.msg
    toast.error(res.msg)
    return
  }
  updateOrdersEmail(oldEmail, res.user.email)
  toast.success('Profil berhasil diperbarui.')
  close()
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="profile-modal-backdrop" @click.self="close">
      <div class="profile-modal card card-pad animate-in" role="dialog" aria-modal="true" aria-label="Edit Profil">
        <div class="flex-between mb-2" style="gap: 10px">
          <h3 style="margin: 0">Edit Profil</h3>
          <button type="button" class="btn btn-ghost btn-sm" aria-label="Tutup" @click="close">✕</button>
        </div>

        <div class="profile-photo-row">
          <span class="profile-avatar">
            <img v-if="form.avatar" :src="form.avatar" alt="Foto profil" />
            <template v-else>{{ initials(form.name || auth.name || 'U') }}</template>
          </span>
          <div style="min-width: 0">
            <b style="color: var(--ink); display: block; margin-bottom: 6px">{{ form.name || auth.name || 'Pengguna' }}</b>
            <div class="flex flex-wrap" style="gap: 8px; align-items: center">
              <button type="button" class="btn btn-sm" @click="pickAvatar">{{ form.avatar ? 'Ganti Foto' : 'Pilih Foto' }}</button>
              <button v-if="form.avatar" type="button" class="btn btn-sm" style="color: var(--danger)" @click="form.avatar = ''">Hapus Foto</button>
              <input ref="fileInput" type="file" accept="image/*" style="display: none" @change="onAvatarChange" />
              <span class="badge badge-primary">{{ roleLabel(auth.role) }}</span>
            </div>
            <div class="small muted" style="margin-top: 5px">JPG, PNG, atau WebP. Foto otomatis dipotong persegi.</div>
          </div>
        </div>

        <div v-if="error" class="login-alert" style="background: var(--danger-light); color: #b91c1c; border: 1px solid #fecaca; border-radius: var(--radius-sm); padding: 9px 11px; font-size: 12.5px; font-weight: 600; margin-bottom: 12px">
          {{ error }}
        </div>

        <form @submit.prevent="save" novalidate>
          <div class="field">
            <label class="label" for="profile-name">Nama Lengkap <span class="req">*</span></label>
            <input id="profile-name" v-model="form.name" class="input" placeholder="Nama lengkap" autocomplete="name" />
          </div>
          <div class="field">
            <label class="label" for="profile-email">Email <span class="req">*</span></label>
            <input id="profile-email" v-model="form.email" type="email" class="input" placeholder="nama@email.com" autocomplete="email" />
          </div>
          <div class="field">
            <label class="label" for="profile-phone">No. HP / WhatsApp</label>
            <input id="profile-phone" v-model="form.phone" class="input" placeholder="08xxxxxxxxxx" autocomplete="tel" />
          </div>
          <div class="field">
            <label class="label" for="profile-password">Password Baru <span class="muted" style="font-weight: 500">(kosongkan jika tidak diubah)</span></label>
            <input id="profile-password" v-model="form.password" type="password" class="input" placeholder="Minimal 6 karakter" autocomplete="new-password" />
          </div>
          <div v-if="form.password" class="field">
            <label class="label" for="profile-confirm">Konfirmasi Password Baru</label>
            <input id="profile-confirm" v-model="form.confirmPassword" type="password" class="input" placeholder="Ulangi password baru" autocomplete="new-password" />
          </div>

          <div class="flex" style="gap: 8px; margin-top: 12px">
            <button type="submit" class="btn btn-primary">Simpan Perubahan</button>
            <button type="button" class="btn" @click="close">Batal</button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.profile-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(15, 23, 42, 0.55);
  display: grid;
  place-items: center;
  padding: 18px;
  overflow-y: auto;
}

.profile-modal {
  width: 100%;
  max-width: 460px;
  margin: auto;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25);
}

.profile-photo-row {
  display: flex;
  gap: 14px;
  align-items: center;
  margin-bottom: 16px;
}

.profile-avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--primary);
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 18px;
  font-weight: 800;
  flex: none;
  overflow: hidden;
  border: 2px solid var(--border);
}

.profile-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
</style>
