<script setup>
defineProps({
  type: { type: String, default: 'other' },
  size: { type: [Number, String], default: 20 },
})
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="type === 'cash'">
      <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6.2 9.5v.01" />
      <path d="M17.8 14.5v.01" />
    </template>

    <template v-else-if="type === 'qris'">
      <rect x="3" y="3" width="7" height="7" rx="1.6" />
      <rect x="14" y="3" width="7" height="7" rx="1.6" />
      <rect x="3" y="14" width="7" height="7" rx="1.6" />
      <rect x="14.5" y="14.5" width="3" height="3" rx="0.6" />
      <path d="M20.5 14v3.2" />
      <path d="M14.5 20.5h3.2" />
      <path d="M20.5 20.5h.01" />
    </template>

    <template v-else-if="type === 'transfer'">
      <path d="M3 9.8 12 4l9 5.8" />
      <path d="M5.2 10v7.6" />
      <path d="M9.7 10v7.6" />
      <path d="M14.3 10v7.6" />
      <path d="M18.8 10v7.6" />
      <path d="M3 20h18" />
    </template>

    <template v-else-if="type === 'card'">
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M2.5 10h19" />
      <path d="M6.2 15h4" />
    </template>

    <template v-else-if="type === 'ewallet'">
      <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H18a2 2 0 0 1 2 2v1" />
      <path d="M3 7.5V17a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5.5a2 2 0 0 0-2-2H5a2 2 0 0 1-2-2Z" />
      <circle cx="16.6" cy="13.5" r="1.15" fill="currentColor" stroke="none" />
    </template>

    <template v-else>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12h.01" />
      <path d="M12 12h.01" />
      <path d="M16 12h.01" />
    </template>
  </svg>
</template>
