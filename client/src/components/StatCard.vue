<script setup>
defineProps({
  label: String,
  value: [String, Number],
  icon: Object,
  color: { type: String, default: 'blue' },
})
</script>

<template>
  <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5 flex items-center gap-4">
    <div
      class="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
      :class="{
        'bg-blue-500/15 text-blue-400': color === 'blue',
        'bg-green-500/15 text-green-400': color === 'green',
        'bg-yellow-500/15 text-yellow-400': color === 'yellow',
        'bg-purple-500/15 text-purple-400': color === 'purple',
      }"
    >
      <component :is="icon" :size="20" />
    </div>
    <div>
      <p class="text-gray-400 text-xs mb-0.5">{{ label }}</p>
      <p class="text-white text-2xl font-bold leading-none">{{ value ?? '—' }}</p>
    </div>
  </div>
</template>
