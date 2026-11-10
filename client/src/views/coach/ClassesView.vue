<script setup>
import { ref, onMounted } from 'vue'
import { Users, ChevronDown, ChevronUp } from 'lucide-vue-next'
import api from '../../api/index.js'
import { useAuthStore } from '../../stores/auth.js'

const auth = useAuthStore()
const classes = ref([])
const loading = ref(true)
const expandedId = ref(null)
const bookings = ref({})
const loadingBookings = ref({})

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/classes', { params: { coachId: auth.user?._id } })
    classes.value = data.classes
  } finally { loading.value = false }
}

async function toggleExpand(cls) {
  if (expandedId.value === cls._id) { expandedId.value = null; return }
  expandedId.value = cls._id
  if (!bookings.value[cls._id]) {
    loadingBookings.value[cls._id] = true
    try {
      const today = new Date().toISOString().slice(0, 10)
      const { data } = await api.get(`/bookings/class/${cls._id}`, { params: { date: today } })
      bookings.value[cls._id] = data.bookings
    } finally { loadingBookings.value[cls._id] = false }
  }
}

const scheduleLabel = (schedule) =>
  schedule.map(s => `${DAYS[s.dayOfWeek]} ${s.startTime}–${s.endTime}`).join(' · ')

onMounted(load)
</script>

<template>
  <div class="space-y-5">
    <div>
      <h2 class="text-white text-xl font-semibold">My Classes</h2>
      <p class="text-gray-400 text-sm mt-0.5">{{ classes.length }} classes assigned to you</p>
    </div>

    <div v-if="loading" class="text-center py-12 text-gray-500">Loading…</div>
    <div v-else class="space-y-3">
      <div v-for="cls in classes" :key="cls._id" class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
        <button
          @click="toggleExpand(cls)"
          class="w-full flex items-center justify-between p-5 hover:bg-[#1f1f1f] transition-colors"
        >
          <div class="flex items-center gap-4 text-left">
            <div class="w-10 h-10 bg-blue-600/20 rounded-lg flex items-center justify-center shrink-0">
              <span class="text-blue-400 text-xs font-bold">{{ cls.sport.slice(0, 3).toUpperCase() }}</span>
            </div>
            <div>
              <p class="text-white font-semibold">{{ cls.name }}</p>
              <p class="text-gray-400 text-sm">{{ scheduleLabel(cls.schedule) }}</p>
            </div>
          </div>
          <div class="flex items-center gap-4 shrink-0">
            <div class="text-right hidden sm:block">
              <p class="text-gray-300 text-sm">{{ cls.maxCapacity }} spots</p>
              <p class="text-gray-500 text-xs capitalize">{{ cls.level }} · {{ cls.location }}</p>
            </div>
            <component :is="expandedId === cls._id ? ChevronUp : ChevronDown" class="text-gray-500" :size="18" />
          </div>
        </button>

        <div v-if="expandedId === cls._id" class="border-t border-[#2a2a2a] px-5 py-4">
          <p class="text-gray-400 text-xs uppercase tracking-wide font-medium mb-3">Today's Bookings</p>
          <div v-if="loadingBookings[cls._id]" class="text-gray-500 text-sm py-2">Loading bookings…</div>
          <div v-else class="space-y-2">
            <div v-for="b in (bookings[cls._id] ?? [])" :key="b._id" class="flex items-center gap-3 py-1.5">
              <div class="w-6 h-6 rounded-full bg-blue-600/30 flex items-center justify-center text-blue-400 text-xs font-bold shrink-0">
                {{ b.user?.name?.[0]?.toUpperCase() }}
              </div>
              <div class="flex-1">
                <p class="text-white text-sm">{{ b.user?.name }}</p>
                <p class="text-gray-500 text-xs">{{ b.user?.email }}</p>
              </div>
              <span class="text-xs px-2 py-0.5 rounded-full capitalize"
                :class="{
                  'bg-green-500/15 text-green-400': b.status === 'confirmed',
                  'bg-blue-500/15 text-blue-400': b.status === 'attended',
                  'bg-gray-500/15 text-gray-400': b.status === 'cancelled',
                }">{{ b.status }}</span>
            </div>
            <div v-if="!(bookings[cls._id]?.length)" class="text-gray-500 text-sm py-2 text-center">No bookings today</div>
          </div>
        </div>
      </div>
      <div v-if="!classes.length" class="text-center py-10 text-gray-500">No classes assigned to you</div>
    </div>
  </div>
</template>
