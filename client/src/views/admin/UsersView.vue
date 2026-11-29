<script setup>
import { ref, onMounted, computed } from 'vue'
import { Search, UserX, UserCheck, RefreshCw } from 'lucide-vue-next'
import api from '../../api/index.js'
import { useAuthStore } from '../../stores/auth.js'

const auth = useAuthStore()
const isSelf = (u) => String(u._id) === String(auth.user?._id)

const users = ref([])
const total = ref(0)
const loading = ref(true)
const search = ref('')
const roleFilter = ref('')
const page = ref(1)

const filtered = computed(() =>
  users.value.filter(u =>
    (!search.value || u.name.toLowerCase().includes(search.value.toLowerCase()) || u.email.toLowerCase().includes(search.value.toLowerCase())) &&
    (!roleFilter.value || u.role === roleFilter.value)
  )
)

async function load() {
  loading.value = true
  try {
    const { data } = await api.get('/users', { params: { page: page.value, limit: 50 } })
    users.value = data.users
    total.value = data.total
  } finally {
    loading.value = false
  }
}

async function toggleActive(user) {
  if (isSelf(user) && user.isActive) return
  try {
    if (user.isActive) {
      await api.delete(`/users/${user._id}`)
      user.isActive = false
    } else {
      const { data } = await api.put(`/users/${user._id}`, { isActive: true })
      Object.assign(user, data.user)
    }
  } catch (e) {
    alert(e.response?.data?.message ?? 'Action failed')
  }
}

onMounted(load)

const roleColor = (role) => ({
  admin: 'bg-purple-500/15 text-purple-400',
  coach: 'bg-green-500/15 text-green-400',
  athlete: 'bg-blue-500/15 text-blue-400',
}[role] ?? '')

const formatDate = (d) => new Date(d).toLocaleDateString()
</script>

<template>
  <div class="space-y-5">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-white text-xl font-semibold">Users</h2>
        <p class="text-gray-400 text-sm mt-0.5">{{ total }} members registered</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="flex flex-wrap gap-3">
      <div class="relative flex-1 min-w-48 max-w-sm">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" :size="15" />
        <input
          v-model="search"
          placeholder="Search name or email…"
          class="w-full bg-[#1a1a1a] border border-[#2a2a2a] text-white text-sm rounded-lg pl-9 pr-4 py-2.5
                 placeholder-gray-600 focus:outline-none focus:border-blue-500 transition"
        />
      </div>
      <select
        v-model="roleFilter"
        class="bg-[#1a1a1a] border border-[#2a2a2a] text-gray-300 text-sm rounded-lg px-3 py-2.5 focus:outline-none focus:border-blue-500"
      >
        <option value="">All Roles</option>
        <option value="admin">Admin</option>
        <option value="coach">Coach</option>
        <option value="athlete">Athlete</option>
      </select>
      <button @click="load" class="p-2.5 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-gray-400 hover:text-white hover:border-blue-500 transition">
        <RefreshCw :size="16" />
      </button>
    </div>

    <!-- Table -->
    <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-x-auto">
      <div v-if="loading" class="text-center py-12 text-gray-500">Loading users…</div>
      <table v-else class="w-full min-w-[640px]">
        <thead>
          <tr class="border-b border-[#2a2a2a]">
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Name</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Email</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Role</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Status</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Joined</th>
            <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#222]">
          <tr v-for="u in filtered" :key="u._id" class="hover:bg-[#1f1f1f] transition-colors">
            <td class="px-5 py-3.5">
              <div class="flex items-center gap-2.5">
                <div class="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {{ u.name[0]?.toUpperCase() }}
                </div>
                <span class="text-white text-sm font-medium">{{ u.name }}</span>
                <span v-if="isSelf(u)" class="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-medium">You</span>
              </div>
            </td>
            <td class="px-5 py-3.5 text-gray-400 text-sm">{{ u.email }}</td>
            <td class="px-5 py-3.5">
              <span class="text-xs px-2 py-0.5 rounded-full capitalize" :class="roleColor(u.role)">{{ u.role }}</span>
            </td>
            <td class="px-5 py-3.5">
              <span
                class="text-xs px-2 py-0.5 rounded-full"
                :class="u.isActive ? 'bg-green-500/15 text-green-400' : 'bg-red-500/15 text-red-400'"
              >{{ u.isActive ? 'Active' : 'Inactive' }}</span>
            </td>
            <td class="px-5 py-3.5 text-gray-500 text-sm">{{ formatDate(u.createdAt) }}</td>
            <td class="px-5 py-3.5">
              <span v-if="isSelf(u)" class="text-xs text-gray-500 italic px-2.5 py-1.5">Current account</span>
              <button
                v-else
                @click="toggleActive(u)"
                class="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg transition-colors"
                :class="u.isActive
                  ? 'text-red-400 hover:bg-red-500/10'
                  : 'text-green-400 hover:bg-green-500/10'"
              >
                <component :is="u.isActive ? UserX : UserCheck" :size="13" />
                {{ u.isActive ? 'Deactivate' : 'Activate' }}
              </button>
            </td>
          </tr>
          <tr v-if="!filtered.length">
            <td colspan="6" class="text-center py-10 text-gray-500">No users found</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
