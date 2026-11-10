<script setup>
import { ref, onMounted } from 'vue'
import { Award, Calendar, RefreshCw, Shield } from 'lucide-vue-next'
import api from '../../api/index.js'
import { useAuthStore } from '../../stores/auth.js'

const auth = useAuthStore()
const records = ref([])
const attendanceStats = ref([])
const loading = ref(true)

async function loadProgress() {
  loading.value = true
  try {
    const { data } = await api.get(`/progress/user/${auth.user?._id}`)
    records.value = data.records || []
    attendanceStats.value = data.attendanceStats || []
  } catch (err) {
    console.error('Failed to load progress records:', err)
  } finally {
    loading.value = false
  }
}

onMounted(loadProgress)

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }) : '—'

const levelColor = {
  beginner: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
  intermediate: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
  advanced: 'bg-red-500/15 text-red-400 border border-red-500/30',
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 class="text-white text-xl font-semibold flex items-center gap-2">
          <Award class="text-blue-500" :size="22" />
          My Combat Progress & Assessments
        </h2>
        <p class="text-gray-400 text-sm mt-0.5">
          Verified training milestones, coach evaluations, and technical feedback across your martial arts journey
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          @click="loadProgress"
          :disabled="loading"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#222] hover:bg-[#2a2a2a] text-gray-300 text-xs transition-colors border border-[#333]"
        >
          <RefreshCw :size="13" :class="{ 'animate-spin': loading }" />
          Refresh
        </button>
      </div>
    </div>

    <!-- Attendance stats per sport -->
    <div v-if="attendanceStats.length" class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
      <div
        v-for="stat in attendanceStats"
        :key="stat._id"
        class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 transition-all hover:border-[#3a3a3a]"
      >
        <div class="flex items-center justify-between">
          <p class="text-gray-400 text-xs font-medium uppercase tracking-wider">{{ stat._id ?? 'General Combat' }}</p>
          <Award :size="16" class="text-blue-400" />
        </div>
        <p class="text-white text-2xl font-bold mt-1">{{ stat.totalSessions }}</p>
        <p class="text-gray-500 text-xs mt-0.5">verified training sessions</p>
      </div>
    </div>

    <!-- Progress timeline list -->
    <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-6 shadow-lg">
      <div class="flex items-center justify-between mb-5">
        <div>
          <h3 class="text-white font-semibold text-base flex items-center gap-2">
            <Calendar :size="18" class="text-blue-400" />
            Chronological Coach Assessment Log
          </h3>
          <p class="text-gray-400 text-xs mt-0.5">Detailed notes, stripe recommendations, and technical evaluations</p>
        </div>
        <span class="text-xs text-gray-500 font-mono">{{ records.length }} Total Records</span>
      </div>

      <div v-if="loading" class="text-gray-500 text-sm py-8 text-center flex items-center justify-center gap-2">
        <RefreshCw class="animate-spin text-blue-500" :size="16" />
        Loading assessments…
      </div>

      <div v-else-if="!records.length" class="py-12 text-center text-gray-500 text-sm">
        <Award :size="36" class="mx-auto text-gray-600 mb-2" />
        <p class="text-gray-400 font-medium">No progress records yet</p>
        <p class="text-gray-600 text-xs mt-1">Attend classes and ask your coach to log your skill milestones.</p>
      </div>

      <div v-else class="relative">
        <div class="absolute left-4 top-0 bottom-0 w-px bg-[#2a2a2a]"></div>
        <div class="space-y-5 pl-10">
          <div v-for="r in records" :key="r._id" class="relative">
            <div class="absolute -left-[27px] top-4 w-4 h-4 rounded-full border-2 border-blue-500 bg-[#0a0a0a]"></div>
            <div class="bg-[#222] border border-[#2d2d2d] rounded-xl p-4 transition-colors hover:border-[#3d3d3d]">
              <div class="flex items-start justify-between gap-3 mb-2 flex-wrap">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-white font-semibold text-sm">{{ r.sport }}</span>
                  <span
                    class="text-xs px-2.5 py-0.5 rounded-full capitalize font-medium"
                    :class="levelColor[r.level] || 'bg-gray-500/15 text-gray-400'"
                  >
                    {{ r.level }}
                  </span>
                </div>
                <span class="text-gray-500 text-xs shrink-0 flex items-center gap-1 font-mono">
                  <Calendar :size="12" />
                  {{ formatDate(r.date) }}
                </span>
              </div>
              <p v-if="r.notes" class="text-gray-300 text-sm whitespace-pre-line leading-relaxed">
                {{ r.notes }}
              </p>
              <div class="flex items-center justify-between text-xs text-gray-500 mt-3 pt-2 border-t border-[#2a2a2a]">
                <span>Evaluated by <strong class="text-gray-400">{{ r.recordedBy?.name || 'Coach' }}</strong></span>
                <span class="text-[11px] text-gray-600">{{ new Date(r.createdAt || r.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
