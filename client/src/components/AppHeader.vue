<script setup>
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { LogOut, Menu, Dumbbell } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth.js'

const emit = defineEmits(['toggle-menu'])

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
  <header class="h-14 sm:h-16 bg-[#111111] border-b border-[#2a2a2a] flex items-center justify-between px-3.5 sm:px-6 shrink-0 print:hidden">
    <div class="flex items-center gap-2.5 min-w-0">
      <!-- Hamburger button for mobile & tablet -->
      <button
        @click="emit('toggle-menu')"
        class="lg:hidden p-2 -ml-1 text-gray-400 hover:text-white rounded-lg hover:bg-[#1f1f1f] transition-colors shrink-0"
        aria-label="Open menu"
      >
        <Menu :size="20" />
      </button>

      <!-- Mobile Brand Badge -->
      <div class="flex lg:hidden items-center gap-1.5 pr-2 border-r border-[#2a2a2a] shrink-0">
        <Dumbbell class="text-blue-500" :size="18" />
        <span class="text-white font-bold text-sm tracking-tight">FightHub</span>
      </div>

      <h1 class="text-white font-semibold text-sm sm:text-base truncate">{{ pageTitle }}</h1>
    </div>

    <button
      @click="handleLogout"
      class="flex items-center gap-1.5 sm:gap-2 text-gray-400 hover:text-white transition-colors text-xs sm:text-sm px-2.5 sm:px-3 py-1.5 rounded-lg hover:bg-[#1f1f1f] shrink-0"
    >
      <LogOut :size="16" />
      <span class="hidden xs:inline sm:inline">Logout</span>
    </button>
  </header>
</template>
