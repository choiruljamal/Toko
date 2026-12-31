<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const props = defineProps({ target: { type: [String, Number, Date], required: true }, onDark: { type: Boolean, default: false } })

const now = ref(Date.now())
let timer = null

onMounted(() => {
  timer = setInterval(() => (now.value = Date.now()), 1000)
})
onUnmounted(() => clearInterval(timer))

const remaining = computed(() => Math.max(0, new Date(props.target).getTime() - now.value))
const expired = computed(() => remaining.value <= 0)
const days = computed(() => Math.floor(remaining.value / 86400000))
const hours = computed(() => Math.floor((remaining.value % 86400000) / 3600000))
const mins = computed(() => Math.floor((remaining.value % 3600000) / 60000))
const secs = computed(() => Math.floor((remaining.value % 60000) / 1000))
const pad = (n) => String(n).padStart(2, '0')
</script>

<template>
  <div v-if="!expired" class="countdown" :class="{ 'on-dark': onDark }" aria-label="Waktu tersisa">
    <div class="cd-box">{{ days }}<span>Hari</span></div>
    <div class="cd-box">{{ pad(hours) }}<span>Jam</span></div>
    <div class="cd-box">{{ pad(mins) }}<span>Menit</span></div>
    <div class="cd-box">{{ pad(secs) }}<span>Detik</span></div>
  </div>
  <span v-else class="badge badge-danger">Promo Berakhir</span>
</template>
