<script setup>
import { ref, onMounted } from 'vue'
import api from '../../api/index.js'

const records = ref([])
const total = ref(0)
const loading = ref(true)

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/attendance/my', { params: { limit: 50 } })
    records.value = data.records
    total.value = data.total
  } finally { loading.value = false }
}

const formatDT = (d) => d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—'

onMounted(load)
</script>

<template>
  <div class="space-y-5">
    <div>
      <h2 class="text-white text-xl font-semibold">My Attendance</h2>
      <p class="text-gray-400 text-sm mt-0.5">{{ total }} total check-ins</p>
    </div>

    <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-x-auto">
      <div v-if="loading" class="text-center py-12 text-gray-500">Loading…</div>
      <table v-else class="w-full min-w-[520px]">
        <thead>
          <tr class="border-b border-[#2a2a2a]">
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">#</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Class</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Sport</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Check-in Time</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Method</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#222]">
          <tr v-for="(r, i) in records" :key="r._id" class="hover:bg-[#1f1f1f] transition-colors">
            <td class="px-5 py-3.5 text-gray-600 text-sm">{{ i + 1 }}</td>
            <td class="px-5 py-3.5 text-white text-sm font-medium">{{ r.class?.name ?? 'General' }}</td>
            <td class="px-5 py-3.5">
              <span v-if="r.class?.sport" class="text-xs px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400">{{ r.class.sport }}</span>
              <span v-else class="text-gray-500 text-xs">—</span>
            </td>
            <td class="px-5 py-3.5 text-gray-300 text-sm">{{ formatDT(r.checkInTime) }}</td>
            <td class="px-5 py-3.5">
              <span class="text-xs px-2 py-0.5 rounded-full capitalize"
                :class="r.checkInMethod === 'qr' ? 'bg-blue-500/15 text-blue-400' : 'bg-gray-500/15 text-gray-400'">
                {{ r.checkInMethod }}
              </span>
            </td>
          </tr>
          <tr v-if="!records.length">
            <td colspan="5" class="text-center py-12 text-gray-500">No attendance records yet</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
