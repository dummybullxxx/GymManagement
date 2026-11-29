<script setup>
import { computed, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import {
  LayoutDashboard, Users, CreditCard, Calendar, ClipboardCheck,
  QrCode, TrendingUp, ScanLine, Dumbbell, Sparkles, IdCard, X
} from 'lucide-vue-next'

defineProps({
  open: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close'])

const auth = useAuthStore()
const route = useRoute()

// Auto-close mobile drawer whenever route changes
watch(() => route.path, () => {
  emit('close')
})

const menus = computed(() => {
  if (auth.role === 'admin') return [
    { label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, to: '/admin/dashboard' },
    { label: 'Users', shortLabel: 'Users', icon: Users, to: '/admin/users' },
    { label: 'Memberships', shortLabel: 'Plans', icon: CreditCard, to: '/admin/memberships' },
    { label: 'Classes', shortLabel: 'Classes', icon: Calendar, to: '/admin/classes' },
    { label: 'Attendance', shortLabel: 'Check-ins', icon: ClipboardCheck, to: '/admin/attendance' },
  ]
  if (auth.role === 'coach') return [
    { label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, to: '/coach/dashboard' },
    { label: 'My Classes', shortLabel: 'Classes', icon: Calendar, to: '/coach/classes' },
    { label: 'Check-in', shortLabel: 'Scan QR', icon: ScanLine, to: '/coach/checkin' },
    { label: 'Progress', shortLabel: 'Progress', icon: TrendingUp, to: '/coach/progress' },
  ]
  return [
    { label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, to: '/athlete/dashboard' },
    { label: 'Athlete Passport', shortLabel: 'Passport', icon: IdCard, to: '/athlete/passport' },
    { label: 'Schedule', shortLabel: 'Classes', icon: Calendar, to: '/athlete/schedule' },
    { label: 'Attendance', shortLabel: 'History', icon: ClipboardCheck, to: '/athlete/attendance' },
    { label: 'Progress', shortLabel: 'Progress', icon: TrendingUp, to: '/athlete/progress' },
    { label: 'AI Recovery', shortLabel: 'Recovery', icon: Sparkles, to: '/athlete/ai-advisor' },
    { label: 'My QR Code', shortLabel: 'QR Pass', icon: QrCode, to: '/athlete/qrcode' },
  ]
})

// Top 5 quick-access tabs for the Mobile Bottom Navigation Bar
const mobileBottomTabs = computed(() => {
  if (auth.role === 'athlete') {
    return [
      { label: 'Home', icon: LayoutDashboard, to: '/athlete/dashboard' },
      { label: 'Classes', icon: Calendar, to: '/athlete/schedule' },
      { label: 'QR Pass', icon: QrCode, to: '/athlete/qrcode', highlight: true },
      { label: 'Recovery', icon: Sparkles, to: '/athlete/ai-advisor' },
      { label: 'Passport', icon: IdCard, to: '/athlete/passport' },
    ]
  }
  return menus.value.slice(0, 5).map(m => ({
    label: m.shortLabel || m.label,
    icon: m.icon,
    to: m.to,
    highlight: m.to === '/coach/checkin',
  }))
})

const initials = computed(() => auth.user?.name?.[0]?.toUpperCase() ?? '?')
</script>

<template>
  <!-- 1. Desktop Permanent Sidebar (lg and above) -->
  <aside class="hidden lg:flex w-64 bg-[#111111] border-r border-[#2a2a2a] flex-col shrink-0 print:hidden">
    <div class="h-16 flex items-center px-6 border-b border-[#2a2a2a] gap-2">
      <Dumbbell class="text-blue-500" :size="22" />
      <span class="text-white font-bold text-lg tracking-tight">FightHub</span>
    </div>

    <nav class="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
      <RouterLink
        v-for="item in menus"
        :key="item.to"
        :to="item.to"
        class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all"
        :class="route.path.startsWith(item.to)
          ? 'bg-blue-600 text-white'
          : 'text-gray-400 hover:text-white hover:bg-[#1f1f1f]'"
      >
        <component :is="item.icon" :size="17" />
        {{ item.label }}
      </RouterLink>
    </nav>

    <div class="p-4 border-t border-[#2a2a2a]">
      <RouterLink :to="auth.role === 'athlete' ? '/athlete/passport' : `/${auth.role || 'athlete'}/dashboard`" class="flex items-center gap-3 px-1 hover:opacity-90 transition-opacity">
        <div class="w-8 h-8 rounded-full bg-blue-600 overflow-hidden flex items-center justify-center text-white text-xs font-bold shrink-0">
          <img v-if="auth.user?.profilePicture" :src="auth.user.profilePicture" class="w-full h-full object-cover" />
          <span v-else>{{ initials }}</span>
        </div>
        <div class="min-w-0">
          <p class="text-white text-sm font-medium truncate">{{ auth.user?.name }}</p>
          <p class="text-gray-500 text-xs capitalize">{{ auth.user?.role }}</p>
        </div>
      </RouterLink>
    </div>
  </aside>

  <!-- 2. Mobile Slide-Over Sidebar Drawer (< lg) -->
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 lg:hidden flex print:hidden">
      <!-- Backdrop -->
      <div
        class="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
        @click="emit('close')"
      ></div>

      <!-- Drawer Panel -->
      <aside class="relative w-72 max-w-[82vw] bg-[#111111] border-r border-[#2a2a2a] flex flex-col h-full z-10 shadow-2xl">
        <div class="h-14 flex items-center justify-between px-5 border-b border-[#2a2a2a]">
          <div class="flex items-center gap-2">
            <Dumbbell class="text-blue-500" :size="20" />
            <span class="text-white font-bold text-base tracking-tight">FightHub</span>
          </div>
          <button
            @click="emit('close')"
            class="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-[#1f1f1f]"
            aria-label="Close menu"
          >
            <X :size="18" />
          </button>
        </div>

        <nav class="flex-1 py-3 px-2.5 space-y-1 overflow-y-auto">
          <RouterLink
            v-for="item in menus"
            :key="item.to"
            :to="item.to"
            @click="emit('close')"
            class="flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all"
            :class="route.path.startsWith(item.to)
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-gray-300 hover:text-white hover:bg-[#1f1f1f]'"
          >
            <component :is="item.icon" :size="18" />
            {{ item.label }}
          </RouterLink>
        </nav>

        <div class="p-4 border-t border-[#2a2a2a]">
          <RouterLink
            :to="auth.role === 'athlete' ? '/athlete/passport' : `/${auth.role || 'athlete'}/dashboard`"
            @click="emit('close')"
            class="flex items-center gap-3 px-1 hover:opacity-90 transition-opacity"
          >
            <div class="w-9 h-9 rounded-full bg-blue-600 overflow-hidden flex items-center justify-center text-white text-xs font-bold shrink-0">
              <img v-if="auth.user?.profilePicture" :src="auth.user.profilePicture" class="w-full h-full object-cover" />
              <span v-else>{{ initials }}</span>
            </div>
            <div class="min-w-0">
              <p class="text-white text-sm font-medium truncate">{{ auth.user?.name }}</p>
              <p class="text-gray-500 text-xs capitalize">{{ auth.user?.role }}</p>
            </div>
          </RouterLink>
        </div>
      </aside>
    </div>
  </Teleport>

  <!-- 3. Mobile 1-Thumb Bottom Navigation Bar (< lg) -->
  <nav class="fixed bottom-0 inset-x-0 z-40 h-16 bg-[#111111]/95 backdrop-blur-md border-t border-[#2a2a2a] flex items-center justify-around px-1 lg:hidden print:hidden">
    <RouterLink
      v-for="tab in mobileBottomTabs"
      :key="tab.to"
      :to="tab.to"
      class="flex flex-col items-center justify-center flex-1 py-1.5 rounded-xl transition-colors"
      :class="route.path.startsWith(tab.to)
        ? 'text-blue-400'
        : 'text-gray-400 hover:text-gray-200'"
    >
      <div
        class="p-1.5 rounded-xl transition-all"
        :class="tab.highlight && route.path.startsWith(tab.to)
          ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
          : (route.path.startsWith(tab.to) ? 'bg-blue-500/15' : '')"
      >
        <component :is="tab.icon" :size="18" />
      </div>
      <span class="text-[10px] font-medium mt-0.5 truncate max-w-[68px]">{{ tab.label }}</span>
    </RouterLink>
  </nav>
</template>
