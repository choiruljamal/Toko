<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  category: { type: String, default: 'smartphone' },
  size: { type: String, default: '100%' },
  image: { type: String, default: '' },
  alt: { type: String, default: '' },
})

const failed = ref(false)

watch(() => props.image, () => { failed.value = false })
</script>

<template>
  <img
    v-if="image && !failed"
    :src="image"
    :alt="alt"
    :width="size"
    :height="size"
    loading="lazy"
    style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px; display: block"
    @error="failed = true"
  />
  <svg
    v-else
    :width="size"
    :height="size"
    viewBox="0 0 64 64"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="category === 'smartphone'">
      <rect x="18" y="8" width="28" height="48" rx="4" />
      <line x1="27" y1="12" x2="37" y2="12" />
      <circle cx="32" cy="49.5" r="1.4" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="category === 'laptop'">
      <rect x="12" y="14" width="40" height="28" rx="3" />
      <path d="M4 46h56l-3 5H7z" />
      <line x1="32" y1="14" x2="32" y2="42" opacity="0" />
    </template>

    <template v-else-if="category === 'tablet'">
      <rect x="12" y="6" width="40" height="52" rx="4" />
      <line x1="27" y1="11" x2="37" y2="11" />
      <circle cx="32" cy="51" r="1.4" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="category === 'headphones'">
      <path d="M11 36a21 21 0 0 1 42 0" />
      <rect x="7" y="34" width="10" height="18" rx="3" />
      <rect x="47" y="34" width="10" height="18" rx="3" />
    </template>

    <template v-else-if="category === 'earbuds'">
      <circle cx="23" cy="26" r="5.5" />
      <path d="M23 31.5v8h4" />
      <circle cx="41" cy="26" r="5.5" />
      <path d="M41 31.5v8h-4" />
      <path d="M14 50h12M38 50h12" />
    </template>

    <template v-else-if="category === 'smartwatch'">
      <rect x="18" y="14" width="28" height="36" rx="6" />
      <path d="M23 14v-5h18v5M23 50v5h18v-5" />
      <rect x="22" y="22" width="20" height="14" rx="3" />
      <line x1="32" y1="22" x2="32" y2="36" opacity="0" />
    </template>

    <template v-else-if="category === 'tv'">
      <rect x="6" y="11" width="52" height="32" rx="4" />
      <line x1="32" y1="43" x2="32" y2="51" />
      <line x1="22" y1="53" x2="42" y2="53" />
    </template>

    <template v-else-if="category === 'camera'">
      <rect x="7" y="17" width="50" height="32" rx="5" />
      <circle cx="32" cy="33" r="9" />
      <circle cx="32" cy="33" r="3.5" />
      <rect x="45" y="22" width="6" height="4" rx="1" />
    </template>

    <template v-else-if="category === 'speaker'">
      <rect x="16" y="6" width="32" height="52" rx="5" />
      <circle cx="32" cy="18" r="4" />
      <circle cx="32" cy="39" r="9" />
      <circle cx="32" cy="39" r="3.2" />
    </template>

    <template v-else-if="category === 'console'">
      <rect x="8" y="20" width="48" height="26" rx="12" />
      <line x1="19" y1="29" x2="19" y2="37" />
      <line x1="15" y1="33" x2="23" y2="33" />
      <circle cx="42" cy="32" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="48" cy="29" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="45" cy="36" r="1.8" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="category === 'monitor'">
      <rect x="8" y="9" width="48" height="32" rx="3" />
      <line x1="32" y1="41" x2="32" y2="49" />
      <line x1="22" y1="52" x2="42" y2="52" />
    </template>

    <template v-else-if="category === 'keyboard'">
      <rect x="5" y="17" width="54" height="30" rx="4" />
      <rect x="10" y="22" width="4" height="4" rx="1" />
      <rect x="17" y="22" width="4" height="4" rx="1" />
      <rect x="24" y="22" width="4" height="4" rx="1" />
      <rect x="31" y="22" width="4" height="4" rx="1" />
      <rect x="38" y="22" width="4" height="4" rx="1" />
      <rect x="45" y="22" width="4" height="4" rx="1" />
      <rect x="50" y="22" width="4" height="4" rx="1" />
      <rect x="10" y="30" width="4" height="4" rx="1" />
      <rect x="17" y="30" width="4" height="4" rx="1" />
      <rect x="24" y="30" width="4" height="4" rx="1" />
      <rect x="31" y="30" width="4" height="4" rx="1" />
      <rect x="38" y="30" width="4" height="4" rx="1" />
      <rect x="45" y="30" width="4" height="4" rx="1" />
      <rect x="14" y="38" width="36" height="4" rx="1" />
    </template>

    <template v-else-if="category === 'mouse'">
      <rect x="20" y="7" width="24" height="50" rx="12" />
      <line x1="32" y1="7" x2="32" y2="23" />
      <line x1="20" y1="24" x2="44" y2="24" />
    </template>

    <template v-else-if="category === 'smart-home'">
      <path d="M11 31 32 12l21 19" />
      <rect x="18" y="30" width="28" height="22" rx="3" />
      <circle cx="32" cy="41" r="3" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="category === 'charger'">
      <rect x="17" y="7" width="30" height="50" rx="6" />
      <path d="M35 15 26 29h8l-5 12" />
      <rect x="24" y="49" width="16" height="4" rx="1" opacity="0" />
    </template>

    <template v-else-if="category === 'router'">
      <rect x="9" y="33" width="46" height="19" rx="4" />
      <circle cx="19" cy="42.5" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="27" cy="42.5" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="35" cy="42.5" r="1.7" fill="currentColor" stroke="none" />
      <line x1="24" y1="33" x2="17" y2="14" />
      <line x1="40" y1="33" x2="47" y2="14" />
      <path d="M12 11a9 9 0 0 1 5-4M52 11a9 9 0 0 0-5-4" />
    </template>

    <template v-else-if="category === 'projector'">
      <rect x="8" y="21" width="38" height="23" rx="4" />
      <circle cx="24" cy="32.5" r="7" />
      <circle cx="24" cy="32.5" r="3" />
      <path d="M46 27l8-4M32 44v6M24 52h16" />
    </template>

    <template v-else-if="category === 'printer'">
      <rect x="13" y="25" width="38" height="23" rx="3" />
      <rect x="19" y="7" width="26" height="18" />
      <rect x="19" y="41" width="26" height="15" />
      <circle cx="42" cy="34" r="1.5" fill="currentColor" stroke="none" />
    </template>

    <template v-else-if="category === 'drone'">
      <circle cx="32" cy="32" r="6.5" />
      <path d="M32 32 15 18M32 32l17-14M32 32 15 46M32 32l17 14" />
      <circle cx="14" cy="17" r="4.5" />
      <circle cx="50" cy="17" r="4.5" />
      <circle cx="14" cy="47" r="4.5" />
      <circle cx="50" cy="47" r="4.5" />
    </template>

    <template v-else-if="category === 'vr'">
      <rect x="8" y="19" width="48" height="27" rx="10" />
      <circle cx="22" cy="32.5" r="6" />
      <circle cx="42" cy="32.5" r="6" />
      <path d="M28 32.5h8" />
    </template>

    <template v-else>
      <circle cx="32" cy="32" r="18" />
      <circle cx="32" cy="32" r="5" />
      <path d="M32 8v6M32 50v6M8 32h6M50 32h6" />
    </template>
  </svg>
</template>
