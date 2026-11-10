<script setup>
import { ref, onMounted, computed } from 'vue'
import { Calendar, Users, ClipboardCheck, TrendingUp } from 'lucide-vue-next'
import StatCard from '../../components/StatCard.vue'
import api from '../../api/index.js'
import { useAuthStore } from '../../stores/auth.js'

const auth = useAuthStore()
const myClasses = ref([])
const recentCheckins = ref([])
const loading = ref(true)

const todayDay = new Date().getDay()

const todayClasses = computed(() =>
  myClasses.value.filter(c => c.schedule.some(s => s.dayOfWeek === todayDay))
)

const formatTime = (d) => d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'

onMounted(async () => {
  try {
    const [classRes, attendRes] = await Promise.all([
      api.get('/classes', { params: { coachId: auth.user?._id } }),
      api.get('/attendance/history', { params: { limit: 8 } }),
    ])
    myClasses.value = classRes.data.classes
    recentCheckins.value = attendRes.data.records
  } finally { loading.value = false }
})
</script>

<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-white text-xl font-semibold">Welcome, {{ auth.user?.name }}</h2>
      <p class="text-gray-400 text-sm mt-0.5">{{ new Date().toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) }}</p>
    </div>

    <div class="grid grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard label="My Classes" :value="myClasses.length" :icon="Calendar" color="blue" />
      <StatCard label="Today's Classes" :value="todayClasses.length" :icon="TrendingUp" color="green" />
      <StatCard label="Recent Check-ins" :value="recentCheckins.length" :icon="ClipboardCheck" color="yellow" />
      <StatCard label="Students" :value="'—'" :icon="Users" color="purple" />
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5">
        <h3 class="text-white font-semibold mb-4">Today's Classes</h3>
        <div v-if="loading" class="text-gray-500 text-sm py-4 text-center">Loading…</div>
        <div v-else class="space-y-3">
          <div v-for="cls in todayClasses" :key="cls._id" class="flex items-center justify-between p-3 bg-[#222] rounded-lg">
            <div>
              <p class="text-white text-sm font-medium">{{ cls.name }}</p>
              <p class="text-gray-400 text-xs">{{ cls.sport }} · {{ cls.level }}</p>
            </div>
            <div class="text-right">
              <p class="text-blue-400 text-sm font-medium">
                {{ cls.schedule.find(s => s.dayOfWeek === todayDay)?.startTime }}
              </p>
              <p class="text-gray-500 text-xs">{{ cls.location }}</p>
            </div>
          </div>
          <div v-if="!todayClasses.length" class="text-gray-500 text-sm py-4 text-center">No classes scheduled today</div>
        </div>
      </div>

      <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5">
        <h3 class="text-white font-semibold mb-4">Recent Check-ins</h3>
        <div v-if="loading" class="text-gray-500 text-sm py-4 text-center">Loading…</div>
        <div v-else class="space-y-3">
          <div v-for="r in recentCheckins" :key="r._id" class="flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <div class="w-7 h-7 rounded-full bg-blue-600/30 flex items-center justify-center text-blue-400 text-xs font-bold shrink-0">
                {{ r.user?.name?.[0]?.toUpperCase() }}
              </div>
              <div>
                <p class="text-white text-sm font-medium">{{ r.user?.name }}</p>
                <p class="text-gray-500 text-xs">{{ r.class?.name ?? 'General' }}</p>
              </div>
            </div>
            <p class="text-gray-500 text-xs">{{ formatTime(r.checkInTime) }}</p>
          </div>
          <div v-if="!recentCheckins.length" class="text-gray-500 text-sm py-4 text-center">No check-ins yet</div>
        </div>
      </div>
    </div>
  </div>
</template>
