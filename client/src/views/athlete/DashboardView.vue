<script setup>
import { ref, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Calendar, ClipboardCheck, TrendingUp, Flame, Sparkles, ArrowRight, HeartPulse, IdCard } from 'lucide-vue-next'
import StatCard from '../../components/StatCard.vue'
import api from '../../api/index.js'
import { useAuthStore } from '../../stores/auth.js'

const auth = useAuthStore()
const dashboard = ref({ totalSessions: 0, recentSessions: 0, streak: 0, latestProgress: [] })
const subscription = ref(null)
const upcomingBookings = ref([])
const aiRecovery = ref(null)
const loading = ref(true)

const daysLeft = computed(() => {
  if (!subscription.value?.endDate) return 0
  return Math.max(0, Math.ceil((new Date(subscription.value.endDate) - new Date()) / 86400000))
})

onMounted(async () => {
  try {
    const userId = auth.user?._id
    const [dashRes, subRes, bookRes, aiRes] = await Promise.allSettled([
      api.get(`/progress/dashboard/${userId}`),
      api.get(`/membership/subscriptions/status/${userId}`),
      api.get('/bookings/my', { params: { status: 'confirmed', limit: 3 } }),
      api.post('/ai/recovery-advisor', {}),
    ])

    if (dashRes.status === 'fulfilled') dashboard.value = dashRes.value.data
    if (subRes.status === 'fulfilled') subscription.value = subRes.value.data.subscription
    if (bookRes.status === 'fulfilled') upcomingBookings.value = bookRes.value.data.bookings
    if (aiRes.status === 'fulfilled') aiRecovery.value = aiRes.value.data?.data
  } finally {
    loading.value = false
  }
})

const formatDate = (d) => d ? new Date(d).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '—'
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="flex items-center gap-3.5">
        <div class="w-12 h-12 rounded-2xl bg-blue-600/30 border border-blue-500/40 overflow-hidden flex items-center justify-center text-white font-bold shrink-0 shadow-sm">
          <img v-if="auth.user?.profilePicture" :src="auth.user.profilePicture" class="w-full h-full object-cover" />
          <span v-else class="text-base text-blue-300">{{ auth.user?.name?.[0]?.toUpperCase() || 'A' }}</span>
        </div>
        <div>
          <h2 class="text-white text-xl font-semibold">Welcome, {{ auth.user?.name }}</h2>
          <p class="text-gray-400 text-sm mt-0.5">{{ new Date().toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) }}</p>
        </div>
      </div>

      <RouterLink
        to="/athlete/passport"
        class="px-3.5 py-2 bg-[#1c1c22] hover:bg-[#26262e] border border-[#2e2e38] text-gray-200 hover:text-white text-xs font-medium rounded-xl transition-colors flex items-center gap-2 self-start sm:self-auto shadow-sm"
      >
        <IdCard :size="15" class="text-blue-400" />
        <span>My Athlete Passport</span>
      </RouterLink>
    </div>

    <!-- AI Recovery & Readiness Highlight Card -->
    <div
      v-if="aiRecovery"
      class="bg-gradient-to-r from-purple-950/40 via-[#18181b] to-blue-950/40 border border-purple-500/30 rounded-2xl p-5 shadow-lg relative overflow-hidden"
    >
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <div class="w-14 h-14 rounded-2xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center shrink-0">
            <Sparkles class="text-purple-400" :size="24" />
          </div>
          <div>
            <div class="flex items-center gap-2 mb-0.5">
              <span class="text-white font-semibold text-base">Combat Recovery & Readiness</span>
              <span class="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-medium">
                Gemini AI
              </span>
            </div>
            <p class="text-gray-400 text-xs line-clamp-1 max-w-xl">
              {{ aiRecovery.weeklyLoadSummary }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-4 self-end sm:self-auto shrink-0">
          <div class="text-right">
            <span class="text-2xl font-bold font-mono text-purple-300">{{ aiRecovery.recoveryScore }}%</span>
            <p class="text-[10px] text-gray-400 font-medium">{{ aiRecovery.readinessStatus }}</p>
          </div>
          <RouterLink
            to="/athlete/ai-advisor"
            class="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <span>View Full Plan</span>
            <ArrowRight :size="13" />
          </RouterLink>
        </div>
      </div>
    </div>

    <!-- Membership status -->
    <div v-if="!loading" class="rounded-xl p-5 border"
      :class="subscription ? 'bg-blue-600/10 border-blue-500/30' : 'bg-red-500/10 border-red-500/30'">
      <div class="flex items-center justify-between">
        <div>
          <p class="font-semibold" :class="subscription ? 'text-blue-300' : 'text-red-300'">
            {{ subscription ? subscription.plan?.name ?? 'Active Membership' : 'No Active Membership' }}
          </p>
          <p class="text-sm mt-0.5" :class="subscription ? 'text-blue-400' : 'text-red-400'">
            {{ subscription ? `${daysLeft} days remaining · expires ${formatDate(subscription.endDate)}` : 'Contact an admin to get a membership' }}
          </p>
        </div>
        <div v-if="subscription" class="text-right">
          <p class="text-blue-300 text-2xl font-bold">{{ daysLeft }}</p>
          <p class="text-blue-500 text-xs">days left</p>
        </div>
      </div>
    </div>

    <!-- Stat cards -->
    <div class="grid grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard label="Total Sessions" :value="dashboard.totalSessions" :icon="ClipboardCheck" color="blue" />
      <StatCard label="This Month" :value="dashboard.recentSessions" :icon="Calendar" color="green" />
      <StatCard label="Current Streak" :value="dashboard.streak" :icon="Flame" color="yellow" />
      <StatCard label="Progress Records" :value="dashboard.latestProgress?.length" :icon="TrendingUp" color="purple" />
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5">
        <h3 class="text-white font-semibold mb-4">Upcoming Classes</h3>
        <div v-if="loading" class="text-gray-500 text-sm py-4 text-center">Loading…</div>
        <div v-else class="space-y-3">
          <div v-for="b in upcomingBookings" :key="b._id" class="flex items-center justify-between p-3 bg-[#222] rounded-lg">
            <div>
              <p class="text-white text-sm font-medium">{{ b.class?.name }}</p>
              <p class="text-gray-400 text-xs">{{ b.class?.sport }}</p>
            </div>
            <div class="text-right">
              <p class="text-blue-400 text-sm">{{ formatDate(b.classDate) }}</p>
              <span class="text-xs text-green-400">Confirmed</span>
            </div>
          </div>
          <div v-if="!upcomingBookings.length" class="text-gray-500 text-sm py-4 text-center">No upcoming bookings</div>
        </div>
      </div>

      <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5">
        <h3 class="text-white font-semibold mb-4">Recent Progress</h3>
        <div v-if="loading" class="text-gray-500 text-sm py-4 text-center">Loading…</div>
        <div v-else class="space-y-3">
          <div v-for="r in dashboard.latestProgress" :key="r._id" class="flex items-start gap-3 p-3 bg-[#222] rounded-lg">
            <div class="w-8 h-8 rounded-lg bg-blue-600/20 flex items-center justify-center shrink-0">
              <TrendingUp class="text-blue-400" :size="16" />
            </div>
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-0.5">
                <span class="text-white text-sm font-medium">{{ r.sport }}</span>
                <span class="text-xs px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 capitalize">{{ r.level }}</span>
              </div>
              <p v-if="r.notes" class="text-gray-400 text-xs truncate">{{ r.notes }}</p>
              <p class="text-gray-600 text-xs mt-0.5">{{ formatDate(r.date) }}</p>
            </div>
          </div>
          <div v-if="!dashboard.latestProgress?.length" class="text-gray-500 text-sm py-4 text-center">No progress records yet</div>
        </div>
      </div>
    </div>
  </div>
</template>
