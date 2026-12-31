<script setup>
defineProps({
  kicker: { type: String, default: '' },
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  link: { type: [String, Object], default: null },
  linkLabel: { type: String, default: 'Lihat Semua' },
})
</script>

<template>
  <div class="section-head">
    <div>
      <span v-if="kicker" class="kicker">{{ kicker }}</span>
      <h2>{{ title }}</h2>
      <p v-if="subtitle" class="sub">{{ subtitle }}</p>
    </div>
    <RouterLink v-if="link" class="btn btn-ghost btn-sm" :to="link">{{ linkLabel }} →</RouterLink>
  </div>
</template>
