<script setup>
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { LogOut } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth.js'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const pageTitle = computed(() => {
  const seg = route.path.split('/').filter(Boolean)
  const last = seg[seg.length - 1] ?? ''
  return last.charAt(0).toUpperCase() + last.slice(1).replace(/-/g, ' ')
})

async function handleLogout() {
  await auth.logout()
  router.push('/login')
}
</script>

<template>
  <header class="h-16 bg-[#111111] border-b border-[#2a2a2a] flex items-center justify-between px-6 shrink-0">
    <h1 class="text-white font-semibold text-base">{{ pageTitle }}</h1>
    <button
      @click="handleLogout"
      class="flex items-center gap-2 text-gray-400 hover:text-white transition-colors text-sm px-3 py-1.5 rounded-lg hover:bg-[#1f1f1f]"
    >
      <LogOut :size="16" />
      Logout
    </button>
  </header>
</template>
