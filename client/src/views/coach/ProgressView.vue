<script setup>
import { ref, onMounted, computed } from 'vue'
import {
  Search, Plus, X, User, Award, Shield, Dumbbell,
  Calendar, CheckCircle, RefreshCw, AlertCircle
} from 'lucide-vue-next'
import api from '../../api/index.js'

const athletes = ref([])
const loadingAthletes = ref(true)
const athleteError = ref('')
const selectedAthlete = ref(null)
const records = ref([])
const attendanceStats = ref([])
const loadingRecords = ref(false)
const showModal = ref(false)
const saving = ref(false)
const error = ref('')
const search = ref('')

const SPORTS = ['BJJ', 'Muay Thai', 'Boxing', 'MMA', 'Wrestling', 'Kickboxing', 'Judo', 'Other']
const LEVELS = ['beginner', 'intermediate', 'advanced']
const form = ref({ sport: 'BJJ', level: 'beginner', notes: '', date: '' })

const quickNotes = [
  'Solid guard retention & defense',
  'Effective hip rotation on roundhouse',
  'Strong top pressure in side control',
  'Improved cardio & pacing in sparring',
  'Demonstrated technical proficiency for stripe promotion',
  'Focus on keeping hands up when exiting combinations',
]

const filteredAthletes = computed(() => {
  if (!search.value) return athletes.value
  const q = search.value.toLowerCase().trim()
  return athletes.value.filter((a) => {
    const nameMatch = a.name?.toLowerCase().includes(q)
    const emailMatch = a.email?.toLowerCase().includes(q)
    const phoneMatch = a.phone?.toLowerCase().includes(q)
    const passportMatch = a.passportId?.toLowerCase().includes(q)
    const sportsMatch = Array.isArray(a.sports) && a.sports.some((s) => s.toLowerCase().includes(q))
    const weightMatch = a.weightClass?.toLowerCase().includes(q)
    return nameMatch || emailMatch || phoneMatch || passportMatch || sportsMatch || weightMatch
  })
})

async function fetchAthletes() {
  loadingAthletes.value = true
  athleteError.value = ''
  try {
    const { data } = await api.get('/users', {
      params: { role: 'athlete', limit: 100 },
    })
    athletes.value = data.users || []
    if (athletes.value.length > 0 && !selectedAthlete.value) {
      selectAthlete(athletes.value[0])
    }
  } catch (err) {
    console.error('Failed to load athletes:', err)
    athleteError.value = err.response?.data?.message || 'Unable to load athletes list'
  } finally {
    loadingAthletes.value = false
  }
}

async function selectAthlete(a) {
  selectedAthlete.value = a
  loadingRecords.value = true
  try {
    const { data } = await api.get(`/progress/user/${a._id}`)
    records.value = data.records || []
    attendanceStats.value = data.attendanceStats || []
  } catch (err) {
    console.error('Failed to load athlete progress:', err)
    records.value = []
  } finally {
    loadingRecords.value = false
  }
}

function openModal() {
  const defaultSport = selectedAthlete.value?.sports?.[0] || 'BJJ'
  form.value = {
    sport: SPORTS.includes(defaultSport) ? defaultSport : 'BJJ',
    level: 'beginner',
    notes: '',
    date: new Date().toISOString().slice(0, 10),
  }
  error.value = ''
  showModal.value = true
}

function appendNote(snippet) {
  if (!form.value.notes) {
    form.value.notes = snippet
  } else {
    form.value.notes += `\n• ${snippet}`
  }
}

async function saveRecord() {
  if (!selectedAthlete.value) return
  error.value = ''
  saving.value = true
  try {
    const { data } = await api.post('/progress', {
      userId: selectedAthlete.value._id,
      ...form.value,
    })
    records.value.unshift(data.record)
    showModal.value = false
  } catch (e) {
    error.value = e.response?.data?.message ?? 'Failed to save progress record'
  } finally {
    saving.value = false
  }
}

const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : '—')

const levelColor = {
  beginner: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
  intermediate: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
  advanced: 'text-red-400 bg-red-500/15 border-red-500/30',
}

onMounted(fetchAthletes)
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-white text-lg sm:text-xl font-semibold flex items-center gap-2">
          <Award class="text-blue-500 shrink-0" :size="22" />
          Athlete Progress & Skill Tracking
        </h2>
        <p class="text-gray-400 text-xs sm:text-sm mt-0.5">
          Search athletes, inspect passport & combat credentials, and evaluate development milestones
        </p>
      </div>
      <button
        @click="fetchAthletes"
        :disabled="loadingAthletes"
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#222] hover:bg-[#2a2a2a] text-gray-300 text-xs transition-colors border border-[#333]"
      >
        <RefreshCw :size="13" :class="{ 'animate-spin': loadingAthletes }" />
        Refresh Athletes
      </button>
    </div>

    <!-- Main Grid -->
    <div class="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
      <!-- Left: Athlete Search & Selector List (Compact on mobile, full 700px on desktop) -->
      <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 flex flex-col max-h-72 xl:max-h-none xl:h-[700px]">
        <!-- Search Input -->
        <div class="relative mb-3">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" :size="15" />
          <input
            v-model="search"
            placeholder="Search name, phone, passport ATH-..."
            class="w-full bg-[#222] border border-[#333] text-white text-sm rounded-lg pl-9 pr-3 py-2.5 focus:outline-none focus:border-blue-500 transition-colors placeholder-gray-500"
          />
          <button
            v-if="search"
            @click="search = ''"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
          >
            <X :size="14" />
          </button>
        </div>

        <div class="text-xs text-gray-500 mb-2 px-1 flex justify-between items-center">
          <span>{{ filteredAthletes.length }} Athletes</span>
          <span v-if="search" class="text-blue-400">Filtering</span>
        </div>

        <!-- List -->
        <div class="flex-1 overflow-y-auto space-y-1.5 pr-1">
          <div v-if="loadingAthletes" class="py-12 text-center text-gray-500 text-sm">
            <RefreshCw class="animate-spin mx-auto mb-2 text-blue-500" :size="20" />
            Loading athletes list…
          </div>

          <div v-else-if="athleteError" class="py-8 text-center px-3">
            <AlertCircle class="mx-auto text-red-400 mb-2" :size="22" />
            <p class="text-red-400 text-sm">{{ athleteError }}</p>
            <button
              @click="fetchAthletes"
              class="mt-3 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs"
            >
              Try Again
            </button>
          </div>

          <div
            v-else-if="!filteredAthletes.length"
            class="py-12 text-center text-gray-500 text-sm"
          >
            No athletes found matching "{{ search }}"
          </div>

          <button
            v-for="a in filteredAthletes"
            :key="a._id"
            @click="selectAthlete(a)"
            class="w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-all border"
            :class="
              selectedAthlete?._id === a._id
                ? 'bg-blue-600/15 border-blue-500/50 text-white'
                : 'bg-[#222]/50 border-transparent text-gray-300 hover:bg-[#222] hover:border-[#333]'
            "
          >
            <!-- Avatar or initials -->
            <div
              v-if="a.profilePicture"
              class="w-9 h-9 rounded-full overflow-hidden shrink-0 border border-[#333]"
            >
              <img :src="a.profilePicture" class="w-full h-full object-cover" />
            </div>
            <div
              v-else
              class="w-9 h-9 rounded-full bg-blue-600/30 text-blue-300 border border-blue-500/30 flex items-center justify-center text-xs font-bold shrink-0"
            >
              {{ a.name ? a.name[0].toUpperCase() : 'A' }}
            </div>

            <!-- Details -->
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-1">
                <span class="text-sm font-medium truncate text-white">{{ a.name }}</span>
                <span
                  v-if="a.passportId"
                  class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#111] text-blue-400 border border-[#333] shrink-0"
                >
                  {{ a.passportId }}
                </span>
              </div>
              <div class="flex items-center gap-2 text-xs text-gray-500 truncate mt-0.5">
                <span>{{ a.sports?.join(', ') || 'Combat Athlete' }}</span>
                <span v-if="a.weightClass">· {{ a.weightClass }}</span>
              </div>
            </div>
          </button>
        </div>
      </div>

      <!-- Right: Detailed Progress Dossier & Log -->
      <div class="xl:col-span-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4 sm:p-6 flex flex-col min-h-[450px] xl:h-[700px]">
        <div v-if="!selectedAthlete" class="flex-1 flex flex-col items-center justify-center text-gray-500 text-sm">
          <User :size="40" class="text-gray-600 mb-3" />
          <p class="font-medium text-gray-400">Select an athlete from the left list</p>
          <p class="text-xs text-gray-600 mt-1">Review skill progress history and log new assessments</p>
        </div>

        <div v-else class="flex flex-col h-full">
          <!-- Athlete Overview Dossier Header -->
          <div class="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#2a2a2a]">
            <div class="flex items-center gap-3.5">
              <div
                v-if="selectedAthlete.profilePicture"
                class="w-12 h-12 rounded-xl overflow-hidden border border-[#333] shadow"
              >
                <img :src="selectedAthlete.profilePicture" class="w-full h-full object-cover" />
              </div>
              <div
                v-else
                class="w-12 h-12 rounded-xl bg-blue-600/30 text-blue-300 border border-blue-500/30 flex items-center justify-center text-lg font-bold"
              >
                {{ selectedAthlete.name[0].toUpperCase() }}
              </div>

              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <h3 class="text-white font-semibold text-lg">{{ selectedAthlete.name }}</h3>
                  <span
                    v-if="selectedAthlete.passportId"
                    class="text-xs font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20"
                  >
                    {{ selectedAthlete.passportId }}
                  </span>
                </div>
                <div class="flex items-center gap-3 text-xs text-gray-400 mt-1 flex-wrap">
                  <span>{{ selectedAthlete.email }}</span>
                  <span v-if="selectedAthlete.phone">· {{ selectedAthlete.phone }}</span>
                  <span v-if="selectedAthlete.weight">· {{ selectedAthlete.weight }}kg ({{ selectedAthlete.weightClass || 'General' }})</span>
                  <span v-if="selectedAthlete.gender">· {{ selectedAthlete.gender }}</span>
                </div>
              </div>
            </div>

            <button
              @click="openModal"
              class="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors shadow-lg shadow-blue-600/20 shrink-0"
            >
              <Plus :size="16" /> Add Progress Assessment
            </button>
          </div>

          <!-- Quick Belt Ranks Bar if available -->
          <div
            v-if="selectedAthlete.beltRanks && selectedAthlete.beltRanks.length"
            class="flex items-center gap-2 py-3 border-b border-[#2a2a2a] overflow-x-auto text-xs"
          >
            <span class="text-gray-500 shrink-0 font-medium">Belt Ranks:</span>
            <div
              v-for="b in selectedAthlete.beltRanks"
              :key="b.sport"
              class="px-2.5 py-1 rounded-lg bg-[#222] border border-[#333] text-gray-300 flex items-center gap-1.5 shrink-0"
            >
              <Shield :size="12" class="text-blue-400" />
              <span class="font-semibold text-white">{{ b.sport }}:</span>
              <span>{{ b.rank }}</span>
              <span v-if="b.stripes" class="text-blue-400 font-mono text-[11px]">(+{{ b.stripes }})</span>
            </div>
          </div>

          <!-- Progress Records List -->
          <div class="flex-1 overflow-y-auto mt-4 pr-1">
            <div v-if="loadingRecords" class="py-12 text-center text-gray-500 text-sm">
              <RefreshCw class="animate-spin mx-auto mb-2 text-blue-500" :size="20" />
              Loading progress records…
            </div>

            <div v-else-if="!records.length" class="py-16 text-center">
              <Award :size="36" class="mx-auto text-gray-600 mb-2" />
              <p class="text-gray-400 font-medium">No progress records yet</p>
              <p class="text-gray-600 text-xs mt-1">Click "Add Progress Assessment" to log technical notes and belt evaluations.</p>
            </div>

            <div v-else class="space-y-3">
              <div
                v-for="r in records"
                :key="r._id"
                class="bg-[#222] border border-[#2d2d2d] rounded-xl p-4 transition-colors hover:border-[#3d3d3d]"
              >
                <div class="flex items-center justify-between gap-2 flex-wrap mb-2">
                  <div class="flex items-center gap-2">
                    <span class="text-white text-base font-semibold">{{ r.sport }}</span>
                    <span
                      class="text-xs px-2.5 py-0.5 rounded-full capitalize border font-medium"
                      :class="levelColor[r.level] || 'text-gray-400 bg-gray-500/10 border-gray-500/20'"
                    >
                      {{ r.level }}
                    </span>
                  </div>
                  <span class="text-gray-500 text-xs flex items-center gap-1">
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

    <!-- Modal: Add Progress Assessment -->
    <Teleport to="body">
      <div v-if="showModal" class="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
        <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-6 w-full max-w-lg shadow-2xl">
          <div class="flex items-center justify-between mb-5">
            <div>
              <h3 class="text-white font-semibold text-lg">Add Progress Assessment</h3>
              <p class="text-gray-400 text-xs mt-0.5">Evaluating athlete: <strong class="text-blue-400">{{ selectedAthlete?.name }}</strong></p>
            </div>
            <button @click="showModal = false" class="text-gray-500 hover:text-white p-1 rounded-lg">
              <X :size="18" />
            </button>
          </div>

          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5 font-medium">Discipline / Sport</label>
                <select
                  v-model="form.sport"
                  class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500"
                >
                  <option v-for="s in SPORTS" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
              <div>
                <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5 font-medium">Proficiency Level</label>
                <select
                  v-model="form.level"
                  class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 capitalize"
                >
                  <option v-for="l in LEVELS" :key="l" :value="l" class="capitalize">{{ l }}</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5 font-medium">Evaluation Date</label>
              <input
                v-model="form.date"
                type="date"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-gray-400 text-xs uppercase tracking-wide font-medium">Technical Notes & Observations</label>
                <span class="text-[11px] text-gray-500">Coach Feedback</span>
              </div>
              <textarea
                v-model="form.notes"
                rows="4"
                placeholder="Tactical performance, technique mastery, stamina, belt recommendation…"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500 resize-none placeholder-gray-600 leading-relaxed"
              ></textarea>
            </div>

            <!-- Quick Template Snippets -->
            <div>
              <span class="text-[11px] text-gray-500 block mb-1.5">Quick Evaluation Snippets:</span>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="s in quickNotes"
                  :key="s"
                  type="button"
                  @click="appendNote(s)"
                  class="text-[11px] bg-[#222] hover:bg-[#2a2a2a] text-gray-400 hover:text-gray-200 border border-[#333] px-2.5 py-1 rounded-md transition-colors text-left"
                >
                  + {{ s }}
                </button>
              </div>
            </div>

            <div v-if="error" class="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 flex items-center gap-2">
              <AlertCircle :size="16" class="shrink-0" />
              <span>{{ error }}</span>
            </div>

            <div class="flex gap-3 pt-2">
              <button
                type="button"
                @click="showModal = false"
                class="flex-1 bg-[#222] hover:bg-[#2a2a2a] text-gray-300 text-sm font-medium py-2.5 rounded-xl transition-colors border border-[#333]"
              >
                Cancel
              </button>
              <button
                type="button"
                @click="saveRecord"
                :disabled="saving"
                class="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-xl transition-colors shadow-lg shadow-blue-600/20"
              >
                {{ saving ? 'Saving Record…' : 'Save Assessment' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
