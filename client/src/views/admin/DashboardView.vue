<script setup>
import { ref, onMounted } from 'vue'
import { Users, Calendar, CreditCard, ClipboardCheck } from 'lucide-vue-next'
import StatCard from '../../components/StatCard.vue'
import api from '../../api/index.js'

const stats = ref({ users: 0, classes: 0, subscriptions: 0, checkins: 0 })
const recentUsers = ref([])
const recentAttendance = ref([])
const loading = ref(true)

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const formatDate = (d) => d ? new Date(d).toLocaleDateString() : '—'
const formatTime = (d) => d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'

onMounted(async () => {
  try {
    const [usersRes, classesRes, subsRes, attendRes] = await Promise.all([
      api.get('/users?limit=5'),
      api.get('/classes'),
      api.get('/membership/subscriptions?limit=5&status=active'),
      api.get('/attendance/history?limit=6'),
    ])
    stats.value.users = usersRes.data.total
    stats.value.classes = classesRes.data.classes.length
    stats.value.subscriptions = subsRes.data.total
    stats.value.checkins = attendRes.data.total
    recentUsers.value = usersRes.data.users.slice(0, 5)
    recentAttendance.value = attendRes.data.records.slice(0, 6)
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-white text-xl font-semibold">Overview</h2>
      <p class="text-gray-400 text-sm mt-0.5">Gym statistics at a glance</p>
    </div>

    <div class="grid grid-cols-2 xl:grid-cols-4 gap-4">
      <StatCard label="Total Users" :value="stats.users" :icon="Users" color="blue" />
      <StatCard label="Active Classes" :value="stats.classes" :icon="Calendar" color="green" />
      <StatCard label="Active Subscriptions" :value="stats.subscriptions" :icon="CreditCard" color="yellow" />
      <StatCard label="Total Check-ins" :value="stats.checkins" :icon="ClipboardCheck" color="purple" />
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <!-- Recent Users -->
      <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5">
        <h3 class="text-white font-semibold mb-4">Recent Members</h3>
        <div v-if="loading" class="text-gray-500 text-sm py-4 text-center">Loading…</div>
        <div v-else class="space-y-3">
          <div
            v-for="u in recentUsers"
            :key="u._id"
            class="flex items-center gap-3"
          >
            <div class="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
              {{ u.name[0].toUpperCase() }}
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-white text-sm font-medium truncate">{{ u.name }}</p>
              <p class="text-gray-500 text-xs truncate">{{ u.email }}</p>
            </div>
            <span
              class="text-xs px-2 py-0.5 rounded-full capitalize shrink-0"
              :class="{
                'bg-blue-500/15 text-blue-400': u.role === 'athlete',
                'bg-green-500/15 text-green-400': u.role === 'coach',
                'bg-purple-500/15 text-purple-400': u.role === 'admin',
              }"
            >{{ u.role }}</span>
          </div>
          <div v-if="!recentUsers.length" class="text-gray-500 text-sm py-2 text-center">No users found</div>
        </div>
      </div>

      <!-- Recent Attendance -->
      <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5">
        <h3 class="text-white font-semibold mb-4">Recent Check-ins</h3>
        <div v-if="loading" class="text-gray-500 text-sm py-4 text-center">Loading…</div>
        <div v-else class="space-y-3">
          <div
            v-for="a in recentAttendance"
            :key="a._id"
            class="flex items-center justify-between"
          >
            <div>
              <p class="text-white text-sm font-medium">{{ a.user?.name }}</p>
              <p class="text-gray-500 text-xs">{{ a.class?.name ?? 'General check-in' }}</p>
            </div>
            <div class="text-right">
              <p class="text-gray-300 text-xs">{{ formatDate(a.checkInTime) }}</p>
              <p class="text-gray-500 text-xs">{{ formatTime(a.checkInTime) }}</p>
            </div>
          </div>
          <div v-if="!recentAttendance.length" class="text-gray-500 text-sm py-2 text-center">No check-ins yet</div>
        </div>
      </div>
    </div>
  </div>
</template>
