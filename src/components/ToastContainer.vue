<script setup>
import { toasts, dismissToast } from '../store/toasts'
</script>

<template>
  <div class="toast-wrap" aria-live="polite">
    <transition-group name="toast">
      <div v-for="t in toasts.list" :key="t.id" class="toast" :class="t.type">
        <span>{{ t.message }}</span>
        <button class="t-close" aria-label="Tutup" @click="dismissToast(t.id)">×</button>
      </div>
    </transition-group>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from,
.toast-leave-to { opacity: 0; transform: translateX(30px); }
</style>
