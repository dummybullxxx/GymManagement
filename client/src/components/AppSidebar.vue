<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import {
  LayoutDashboard, Users, CreditCard, Calendar, ClipboardCheck,
  QrCode, TrendingUp, ScanLine, Dumbbell, Sparkles, IdCard
} from 'lucide-vue-next'

const auth = useAuthStore()
const route = useRoute()

const menus = computed(() => {
  if (auth.role === 'admin') return [
    { label: 'Dashboard', icon: LayoutDashboard, to: '/admin/dashboard' },
    { label: 'Users', icon: Users, to: '/admin/users' },
    { label: 'Memberships', icon: CreditCard, to: '/admin/memberships' },
    { label: 'Classes', icon: Calendar, to: '/admin/classes' },
    { label: 'Attendance', icon: ClipboardCheck, to: '/admin/attendance' },
    { label: 'AI Assistant', icon: Sparkles, to: '/assistant' },
  ]
  if (auth.role === 'coach') return [
    { label: 'Dashboard', icon: LayoutDashboard, to: '/coach/dashboard' },
    { label: 'My Classes', icon: Calendar, to: '/coach/classes' },
    { label: 'Check-in', icon: ScanLine, to: '/coach/checkin' },
    { label: 'Progress', icon: TrendingUp, to: '/coach/progress' },
    { label: 'AI Assistant', icon: Sparkles, to: '/assistant' },
  ]
  return [
    { label: 'Dashboard', icon: LayoutDashboard, to: '/athlete/dashboard' },
    { label: 'Athlete Passport', icon: IdCard, to: '/athlete/passport' },
    { label: 'Schedule', icon: Calendar, to: '/athlete/schedule' },
    { label: 'Attendance', icon: ClipboardCheck, to: '/athlete/attendance' },
    { label: 'Progress', icon: TrendingUp, to: '/athlete/progress' },
    { label: 'AI Recovery', icon: Sparkles, to: '/athlete/ai-advisor' },
    { label: 'AI Assistant', icon: Sparkles, to: '/assistant' },
    { label: 'My QR Code', icon: QrCode, to: '/athlete/qrcode' },
  ]
})

const initials = computed(() => auth.user?.name?.[0]?.toUpperCase() ?? '?')
</script>

<template>
  <aside class="w-64 bg-[#111111] border-r border-[#2a2a2a] flex flex-col shrink-0">
    <div class="h-16 flex items-center px-6 border-b border-[#2a2a2a] gap-2">
      <Dumbbell class="text-blue-500" :size="22" />
      <span class="text-white font-bold text-lg tracking-tight">GymPro</span>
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
</template>
