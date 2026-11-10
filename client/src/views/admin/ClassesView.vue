<script setup>
import { ref, onMounted } from 'vue'
import { Plus, Pencil, Trash2, X } from 'lucide-vue-next'
import api from '../../api/index.js'

const classes = ref([])
const coaches = ref([])
const loading = ref(true)
const showModal = ref(false)
const editing = ref(null)
const saving = ref(false)
const error = ref('')

const SPORTS = ['BJJ', 'Muay Thai', 'Boxing', 'MMA', 'Wrestling', 'Kickboxing', 'Judo', 'Other']
const LEVELS = ['beginner', 'intermediate', 'advanced', 'all']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const emptyForm = () => ({
  name: '', sport: 'BJJ', description: '', coach: '', location: 'Main Gym Floor',
  level: 'all', maxCapacity: 20,
  schedule: [{ dayOfWeek: 1, startTime: '09:00', endTime: '10:00' }]
})
const form = ref(emptyForm())

async function load() {
  loading.value = true
  try {
    const [classRes, coachRes] = await Promise.all([
      api.get('/classes'),
      api.get('/users?role=coach&limit=50'),
    ])
    classes.value = classRes.data.classes
    coaches.value = coachRes.data.users
  } finally { loading.value = false }
}

function openCreate() {
  editing.value = null
  form.value = emptyForm()
  error.value = ''
  showModal.value = true
}

function openEdit(cls) {
  editing.value = cls
  form.value = {
    name: cls.name,
    sport: cls.sport,
    description: cls.description ?? '',
    coach: cls.coach?._id ?? cls.coach,
    location: cls.location,
    level: cls.level,
    maxCapacity: cls.maxCapacity,
    schedule: cls.schedule.length ? cls.schedule.map(s => ({ ...s })) : [{ dayOfWeek: 1, startTime: '09:00', endTime: '10:00' }],
  }
  error.value = ''
  showModal.value = true
}

function addSlot() { form.value.schedule.push({ dayOfWeek: 1, startTime: '09:00', endTime: '10:00' }) }
function removeSlot(i) { form.value.schedule.splice(i, 1) }

async function save() {
  error.value = ''
  saving.value = true
  try {
    const payload = { ...form.value }
    if (editing.value) {
      await api.put(`/classes/${editing.value._id}`, payload)
    } else {
      await api.post('/classes', payload)
    }
    showModal.value = false
    load()
  } catch (e) {
    error.value = e.response?.data?.message ?? 'Save failed'
  } finally { saving.value = false }
}

async function deleteClass(cls) {
  if (!confirm(`Deactivate "${cls.name}"?`)) return
  await api.delete(`/classes/${cls._id}`)
  load()
}

onMounted(load)

const scheduleLabel = (schedule) =>
  schedule.map(s => `${DAYS[s.dayOfWeek]} ${s.startTime}–${s.endTime}`).join(', ')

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
  <div class="space-y-5">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-white text-xl font-semibold">Classes</h2>
        <p class="text-gray-400 text-sm mt-0.5">{{ classes.length }} active classes</p>
      </div>
      <button @click="openCreate" class="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
        <Plus :size="16" /> New Class
      </button>
    </div>

    <div v-if="loading" class="text-center py-12 text-gray-500">Loading…</div>
    <div v-else class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
      <table class="w-full">
        <thead>
          <tr class="border-b border-[#2a2a2a]">
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Name</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Sport</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Coach</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Schedule</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Level</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Capacity</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#222]">
          <tr v-for="cls in classes" :key="cls._id" class="hover:bg-[#1f1f1f] transition-colors">
            <td class="px-5 py-3.5">
              <p class="text-white text-sm font-medium">{{ cls.name }}</p>
              <p class="text-gray-500 text-xs">{{ cls.location }}</p>
            </td>
            <td class="px-5 py-3.5">
              <span class="text-xs px-2 py-0.5 rounded-full" :class="sportColor[cls.sport] ?? 'text-gray-400 bg-gray-500/15'">{{ cls.sport }}</span>
            </td>
            <td class="px-5 py-3.5 text-gray-300 text-sm">{{ cls.coach?.name ?? '—' }}</td>
            <td class="px-5 py-3.5 text-gray-400 text-xs max-w-40 truncate">{{ scheduleLabel(cls.schedule) }}</td>
            <td class="px-5 py-3.5 text-gray-400 text-sm capitalize">{{ cls.level }}</td>
            <td class="px-5 py-3.5 text-gray-400 text-sm">{{ cls.maxCapacity }}</td>
            <td class="px-5 py-3.5">
              <div class="flex gap-1">
                <button @click="openEdit(cls)" class="p-1.5 text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 rounded transition-colors">
                  <Pencil :size="14" />
                </button>
                <button @click="deleteClass(cls)" class="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors">
                  <Trash2 :size="14" />
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="!classes.length">
            <td colspan="7" class="text-center py-10 text-gray-500">No classes found</td>
          </tr>
        </tbody>
      </table>
    </div>

    <Teleport to="body">
      <div v-if="showModal" class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
        <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
          <div class="flex items-center justify-between mb-5">
            <h3 class="text-white font-semibold text-lg">{{ editing ? 'Edit Class' : 'New Class' }}</h3>
            <button @click="showModal = false" class="text-gray-500 hover:text-white"><X :size="18" /></button>
          </div>
          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Class Name</label>
                <input v-model="form.name" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
              </div>
              <div>
                <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Sport</label>
                <select v-model="form.sport" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500">
                  <option v-for="s in SPORTS" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <div>
              <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Coach</label>
              <select v-model="form.coach" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500">
                <option value="">Select coach…</option>
                <option v-for="c in coaches" :key="c._id" :value="c._id">{{ c.name }}</option>
              </select>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Level</label>
                <select v-model="form.level" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500">
                  <option v-for="l in LEVELS" :key="l" :value="l" class="capitalize">{{ l }}</option>
                </select>
              </div>
              <div>
                <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Max Capacity</label>
                <input v-model="form.maxCapacity" type="number" min="1" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
              </div>
            </div>
            <div>
              <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Location</label>
              <input v-model="form.location" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <div class="flex items-center justify-between mb-2">
                <label class="text-gray-400 text-xs uppercase tracking-wide">Schedule</label>
                <button @click="addSlot" class="text-blue-400 text-xs hover:text-blue-300 transition-colors">+ Add slot</button>
              </div>
              <div v-for="(slot, i) in form.schedule" :key="i" class="flex gap-2 mb-2 items-center">
                <select v-model="slot.dayOfWeek" class="bg-[#222] border border-[#333] text-white rounded-lg px-2 py-2 text-sm focus:outline-none focus:border-blue-500 w-24">
                  <option v-for="(d, idx) in DAYS" :key="idx" :value="idx">{{ d }}</option>
                </select>
                <input v-model="slot.startTime" type="time" class="bg-[#222] border border-[#333] text-white rounded-lg px-2 py-2 text-sm focus:outline-none focus:border-blue-500 flex-1" />
                <span class="text-gray-500 text-sm">—</span>
                <input v-model="slot.endTime" type="time" class="bg-[#222] border border-[#333] text-white rounded-lg px-2 py-2 text-sm focus:outline-none focus:border-blue-500 flex-1" />
                <button @click="removeSlot(i)" class="text-gray-500 hover:text-red-400 transition-colors shrink-0"><X :size="14" /></button>
              </div>
            </div>
            <div v-if="error" class="text-red-400 text-sm bg-red-500/10 rounded-lg px-3 py-2">{{ error }}</div>
            <div class="flex gap-3 pt-2">
              <button @click="showModal = false" class="flex-1 bg-[#222] hover:bg-[#2a2a2a] text-gray-300 text-sm font-medium py-2.5 rounded-lg transition-colors">Cancel</button>
              <button @click="save" :disabled="saving" class="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-lg transition-colors">
                {{ saving ? 'Saving…' : 'Save Class' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
