<script setup>
import { ref, onMounted, computed } from 'vue'
import { RefreshCw, Search } from 'lucide-vue-next'
import api from '../../api/index.js'

const records = ref([])
const total = ref(0)
const loading = ref(true)
const from = ref('')
const to = ref('')
const search = ref('')

async function load() {
  loading.value = true
  try {
    const params = { limit: 50 }
    if (from.value) params.from = from.value
    if (to.value) params.to = to.value
    const { data } = await api.get('/attendance/history', { params })
    records.value = data.records
    total.value = data.total
  } finally { loading.value = false }
}

const filtered = computed(() =>
  records.value.filter(r =>
    !search.value ||
    r.user?.name.toLowerCase().includes(search.value.toLowerCase()) ||
    r.class?.name?.toLowerCase().includes(search.value.toLowerCase())
  )
)

const formatDT = (d) => d ? new Date(d).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '—'

onMounted(load)
</script>

<template>
  <div class="space-y-5">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-white text-xl font-semibold">Attendance History</h2>
        <p class="text-gray-400 text-sm mt-0.5">{{ total }} total check-ins</p>
      </div>
    </div>

    <div class="flex flex-wrap gap-3">
      <div class="relative flex-1 min-w-48">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" :size="15" />
        <input
          v-model="search"
          placeholder="Search athlete or class…"
          class="w-full bg-[#1a1a1a] border border-[#2a2a2a] text-white text-sm rounded-lg pl-9 pr-4 py-2.5
                 placeholder-gray-600 focus:outline-none focus:border-blue-500 transition"
        />
      </div>
      <input v-model="from" type="date" class="bg-[#1a1a1a] border border-[#2a2a2a] text-white text-sm rounded-lg px-3 py-2.5 focus:outline-none focus:border-blue-500" />
      <input v-model="to" type="date" class="bg-[#1a1a1a] border border-[#2a2a2a] text-white text-sm rounded-lg px-3 py-2.5 focus:outline-none focus:border-blue-500" />
      <button @click="load" class="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition-colors">
        <RefreshCw :size="15" /> Filter
      </button>
    </div>

    <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-x-auto">
      <div v-if="loading" class="text-center py-12 text-gray-500">Loading…</div>
      <table v-else class="w-full min-w-[600px]">
        <thead>
          <tr class="border-b border-[#2a2a2a]">
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Athlete</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Class</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Check-in Time</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Method</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Checked in by</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#222]">
          <tr v-for="r in filtered" :key="r._id" class="hover:bg-[#1f1f1f] transition-colors">
            <td class="px-5 py-3.5">
              <p class="text-white text-sm font-medium">{{ r.user?.name }}</p>
              <p class="text-gray-500 text-xs">{{ r.user?.email }}</p>
            </td>
            <td class="px-5 py-3.5">
              <p class="text-gray-300 text-sm">{{ r.class?.name ?? 'General' }}</p>
              <p class="text-gray-500 text-xs">{{ r.class?.sport ?? '' }}</p>
            </td>
            <td class="px-5 py-3.5 text-gray-400 text-sm">{{ formatDT(r.checkInTime) }}</td>
            <td class="px-5 py-3.5">
              <span class="text-xs px-2 py-0.5 rounded-full capitalize"
                :class="r.checkInMethod === 'qr' ? 'bg-blue-500/15 text-blue-400' : 'bg-gray-500/15 text-gray-400'">
                {{ r.checkInMethod }}
              </span>
            </td>
            <td class="px-5 py-3.5 text-gray-400 text-sm">{{ r.checkedInBy?.name ?? '—' }}</td>
          </tr>
          <tr v-if="!filtered.length">
            <td colspan="5" class="text-center py-10 text-gray-500">No records found</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
