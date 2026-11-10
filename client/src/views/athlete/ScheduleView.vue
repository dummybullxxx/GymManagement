<script setup>
import { ref, onMounted } from 'vue'
import { Calendar, X } from 'lucide-vue-next'
import api from '../../api/index.js'

const classes = ref([])
const myBookings = ref([])
const loading = ref(true)
const booking = ref(null)
const bookingDate = ref('')
const bookingError = ref('')
const bookingSaving = ref(false)
const cancellingId = ref(null)

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const today = new Date().toISOString().slice(0, 10)

onMounted(async () => {
  try {
    const [classRes, bookRes] = await Promise.all([
      api.get('/classes'),
      api.get('/bookings/my?limit=20'),
    ])
    classes.value = classRes.data.classes
    myBookings.value = bookRes.data.bookings
  } finally { loading.value = false }
})

function openBook(cls) {
  booking.value = cls
  bookingDate.value = today
  bookingError.value = ''
}

async function confirmBook() {
  bookingError.value = ''
  bookingSaving.value = true
  try {
    const { data } = await api.post('/bookings', {
      classId: booking.value._id,
      classDate: bookingDate.value,
    })
    myBookings.value.unshift(data.booking)
    booking.value = null
  } catch (e) {
    bookingError.value = e.response?.data?.message ?? 'Booking failed'
  } finally { bookingSaving.value = false }
}

async function cancelBooking(b) {
  if (!confirm('Cancel this booking?')) return
  cancellingId.value = b._id
  try {
    await api.patch(`/bookings/${b._id}/cancel`)
    const idx = myBookings.value.findIndex(x => x._id === b._id)
    if (idx !== -1) myBookings.value[idx].status = 'cancelled'
  } finally { cancellingId.value = null }
}

const scheduleLabel = (schedule) =>
  schedule.map(s => `${DAYS[s.dayOfWeek]} ${s.startTime}`).join(' · ')

const isBooked = (classId, dateStr) =>
  myBookings.value.some(b => b.class?._id === classId && b.classDate?.startsWith(dateStr) && b.status === 'confirmed')

const formatDate = (d) => d ? new Date(d).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '—'

const sportColor = {
  BJJ: 'text-blue-400 bg-blue-500/15',
  'Muay Thai': 'text-orange-400 bg-orange-500/15',
  Boxing: 'text-red-400 bg-red-500/15',
  MMA: 'text-purple-400 bg-purple-500/15',
  Wrestling: 'text-yellow-400 bg-yellow-500/15',
  Kickboxing: 'text-pink-400 bg-pink-500/15',
  Judo: 'text-green-400 bg-green-500/15',
  Other: 'text-gray-400 bg-gray-500/15',
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-white text-xl font-semibold">Class Schedule</h2>
      <p class="text-gray-400 text-sm mt-0.5">Browse and book available classes</p>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <!-- Available Classes -->
      <div class="xl:col-span-2 space-y-4">
        <div v-if="loading" class="text-center py-12 text-gray-500">Loading classes…</div>
        <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div v-for="cls in classes" :key="cls._id" class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5 flex flex-col">
            <div class="flex items-start justify-between mb-3">
              <div>
                <h3 class="text-white font-semibold">{{ cls.name }}</h3>
                <p class="text-gray-500 text-xs mt-0.5">{{ cls.location }}</p>
              </div>
              <span class="text-xs px-2 py-0.5 rounded-full" :class="sportColor[cls.sport] ?? 'text-gray-400 bg-gray-500/15'">{{ cls.sport }}</span>
            </div>
            <p class="text-gray-400 text-xs mb-2">{{ scheduleLabel(cls.schedule) }}</p>
            <div class="flex items-center justify-between mb-4">
              <span class="text-gray-500 text-xs capitalize">{{ cls.level }} · {{ cls.maxCapacity }} max</span>
              <span class="text-gray-400 text-xs">Coach: {{ cls.coach?.name }}</span>
            </div>
            <button
              @click="openBook(cls)"
              class="mt-auto w-full text-sm font-medium py-2 rounded-lg transition-colors"
              :class="'bg-blue-600 hover:bg-blue-700 text-white'"
            >
              Book Class
            </button>
          </div>
          <div v-if="!classes.length" class="col-span-2 text-center py-10 text-gray-500">No classes available</div>
        </div>
      </div>

      <!-- My Bookings -->
      <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5">
        <h3 class="text-white font-semibold mb-4">My Bookings</h3>
        <div class="space-y-3 max-h-[600px] overflow-y-auto">
          <div v-for="b in myBookings" :key="b._id" class="p-3 bg-[#222] rounded-lg">
            <div class="flex items-start justify-between">
              <div class="flex-1 min-w-0 mr-2">
                <p class="text-white text-sm font-medium truncate">{{ b.class?.name }}</p>
                <p class="text-gray-500 text-xs">{{ b.class?.sport }} · {{ formatDate(b.classDate) }}</p>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="text-xs px-1.5 py-0.5 rounded capitalize"
                  :class="{
                    'bg-green-500/15 text-green-400': b.status === 'confirmed',
                    'bg-blue-500/15 text-blue-400': b.status === 'attended',
                    'bg-gray-500/15 text-gray-500': b.status === 'cancelled',
                  }">{{ b.status }}</span>
                <button v-if="b.status === 'confirmed'" @click="cancelBooking(b)" :disabled="cancellingId === b._id" class="text-gray-500 hover:text-red-400 transition-colors">
                  <X :size="14" />
                </button>
              </div>
            </div>
          </div>
          <div v-if="!myBookings.length" class="text-gray-500 text-sm py-4 text-center">No bookings yet</div>
        </div>
      </div>
    </div>

    <!-- Book Modal -->
    <Teleport to="body">
      <div v-if="booking" class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
        <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-6 w-full max-w-md">
          <div class="flex items-center justify-between mb-5">
            <h3 class="text-white font-semibold">Book Class</h3>
            <button @click="booking = null" class="text-gray-500 hover:text-white"><X :size="18" /></button>
          </div>
          <div class="space-y-4">
            <div class="bg-[#222] rounded-lg p-4">
              <p class="text-white font-medium">{{ booking.name }}</p>
              <p class="text-gray-400 text-sm mt-0.5">{{ booking.sport }} · Coach: {{ booking.coach?.name }}</p>
              <p class="text-gray-500 text-xs mt-1">{{ booking.location }}</p>
            </div>
            <div>
              <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Class Date</label>
              <input v-model="bookingDate" type="date" :min="today" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div v-if="bookingError" class="text-red-400 text-sm bg-red-500/10 rounded-lg px-3 py-2">{{ bookingError }}</div>
            <div class="flex gap-3">
              <button @click="booking = null" class="flex-1 bg-[#222] hover:bg-[#2a2a2a] text-gray-300 text-sm font-medium py-2.5 rounded-lg transition-colors">Cancel</button>
              <button @click="confirmBook" :disabled="bookingSaving" class="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-lg transition-colors">
                {{ bookingSaving ? 'Booking…' : 'Confirm' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
