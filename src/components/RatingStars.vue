<script setup>
import { computed } from 'vue'

const props = defineProps({ rating: { type: Number, default: 0 }, count: { type: Number, default: null } })

const stars = computed(() => {
  const r = Math.max(0, Math.min(5, Number(props.rating) || 0))
  return Array.from({ length: 5 }, (_, i) => {
    if (i + 1 <= Math.floor(r + 0.25)) return 'full'
    return 'empty'
  })
})
</script>

<template>
  <span class="stars" :title="`${(Number(rating) || 0).toFixed(1)} dari 5`">
    <svg v-for="(s, i) in stars" :key="i" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
        :fill="s === 'full' ? 'currentColor' : 'none'"
        stroke="currentColor"
        stroke-width="1.4"
      />
    </svg>
    <small v-if="count !== null" style="color: var(--muted); margin-left: 4px; font-size: 12px">({{ count }})</small>
  </span>
</template>
