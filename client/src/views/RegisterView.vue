<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { Dumbbell } from 'lucide-vue-next'
import api from '../api/index.js'

const auth = useAuthStore()
const router = useRouter()

const name = ref('')
const email = ref('')
const password = ref('')
const confirm = ref('')
const role = ref('athlete')
const phone = ref('')
const dateOfBirth = ref('')
const error = ref('')
const loading = ref(false)

const maxDobDate = computed(() => {
  const d = new Date()
  d.setFullYear(d.getFullYear() - 4)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
})

function getAgeFromDob(dobStr) {
  if (!dobStr) return null
  const today = new Date()
  const birthDate = new Date(dobStr)
  if (Number.isNaN(birthDate.getTime())) return null
  let age = today.getFullYear() - birthDate.getFullYear()
  const m = today.getMonth() - birthDate.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--
  return age
}

const SPORTS = ['BJJ', 'Muay Thai', 'Boxing', 'MMA', 'Wrestling', 'Kickboxing', 'Judo']
const selectedSports = ref([])

function toggleSport(sport) {
  const idx = selectedSports.value.indexOf(sport)
  if (idx === -1) selectedSports.value.push(sport)
  else selectedSports.value.splice(idx, 1)
}

async function submit() {
  error.value = ''
  if (phone.value && !/^\d+$/.test(phone.value.trim())) {
    error.value = 'Phone number must contain numbers only'
    return
  }
  if (dateOfBirth.value) {
    const age = getAgeFromDob(dateOfBirth.value)
    if (age === null || age <= 3) {
      error.value = 'User must be older than 3 years old'
      return
    }
  }
  if (password.value !== confirm.value) {
    error.value = 'Passwords do not match'
    return
  }
  if (password.value.length < 8) {
    error.value = 'Password must be at least 8 characters'
    return
  }
  loading.value = true
  try {
    const { data } = await api.post('/auth/register', {
      name: name.value,
      email: email.value,
      password: password.value,
      role: role.value,
      phone: phone.value || undefined,
      dateOfBirth: dateOfBirth.value || undefined,
      sports: selectedSports.value,
    })
    auth.user = data.user
    auth.token = data.token
    localStorage.setItem('token', data.token)
    localStorage.setItem('refreshToken', data.refreshToken)
    localStorage.setItem('user', JSON.stringify(data.user))
    router.push(`/${data.user.role}/dashboard`)
  } catch (e) {
    error.value = e.response?.data?.message ?? 'Registration failed'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="w-full max-w-md">
    <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-8 shadow-2xl">
      <div class="flex items-center justify-center gap-2.5 mb-8">
        <div class="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
          <Dumbbell class="text-white" :size="20" />
        </div>
        <span class="text-white font-bold text-xl tracking-tight">FightHub</span>
      </div>

      <h1 class="text-white text-2xl font-semibold mb-1">Create account</h1>
      <p class="text-gray-400 text-sm mb-7">Join your combat sports gym</p>

      <form @submit.prevent="submit" class="space-y-4">
        <div>
          <label class="block text-gray-400 text-xs font-medium mb-1.5 uppercase tracking-wide">Full Name</label>
          <input
            v-model="name"
            type="text"
            required
            placeholder="John Doe"
            class="w-full bg-[#222222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm
                   placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition"
          />
        </div>

        <div>
          <label class="block text-gray-400 text-xs font-medium mb-1.5 uppercase tracking-wide">Email</label>
          <input
            v-model="email"
            type="email"
            required
            placeholder="you@gym.com"
            class="w-full bg-[#222222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm
                   placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition"
          />
        </div>

        <div>
          <label class="block text-gray-400 text-xs font-medium mb-1.5 uppercase tracking-wide">Phone (optional)</label>
          <input
            v-model="phone"
            type="tel"
            inputmode="numeric"
            pattern="[0-9]*"
            @input="phone = phone.replace(/\D/g, '')"
            placeholder="0901234567"
            class="w-full bg-[#222222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm
                   placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition"
          />
        </div>

        <div>
          <label class="block text-gray-400 text-xs font-medium mb-1.5 uppercase tracking-wide">Date of Birth</label>
          <input
            v-model="dateOfBirth"
            type="date"
            required
            :max="maxDobDate"
            class="w-full bg-[#222222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm
                   placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition"
          />
        </div>

        <div>
          <label class="block text-gray-400 text-xs font-medium mb-1.5 uppercase tracking-wide">Role</label>
          <div class="grid grid-cols-3 gap-2">
            <button
              v-for="r in ['athlete', 'coach', 'admin']"
              :key="r"
              type="button"
              @click="role = r"
              class="py-2 rounded-lg text-sm font-medium capitalize transition-all border"
              :class="role === r
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-[#222] border-[#333] text-gray-400 hover:text-white hover:border-[#444]'"
            >
              {{ r }}
            </button>
          </div>
        </div>

        <div>
          <label class="block text-gray-400 text-xs font-medium mb-2 uppercase tracking-wide">Sports (optional)</label>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="sport in SPORTS"
              :key="sport"
              type="button"
              @click="toggleSport(sport)"
              class="px-3 py-1 rounded-full text-xs font-medium transition-all border"
              :class="selectedSports.includes(sport)
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-[#222] border-[#333] text-gray-400 hover:text-white hover:border-[#444]'"
            >
              {{ sport }}
            </button>
          </div>
        </div>

        <div>
          <label class="block text-gray-400 text-xs font-medium mb-1.5 uppercase tracking-wide">Password</label>
          <input
            v-model="password"
            type="password"
            required
            placeholder="Min. 8 characters"
            class="w-full bg-[#222222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm
                   placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition"
          />
        </div>

        <div>
          <label class="block text-gray-400 text-xs font-medium mb-1.5 uppercase tracking-wide">Confirm Password</label>
          <input
            v-model="confirm"
            type="password"
            required
            placeholder="••••••••"
            class="w-full bg-[#222222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm
                   placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition"
            :class="confirm && confirm !== password ? 'border-red-500/60' : ''"
          />
          <p v-if="confirm && confirm !== password" class="text-red-400 text-xs mt-1">Passwords do not match</p>
        </div>

        <div v-if="error" class="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-2.5 text-red-400 text-sm">
          {{ error }}
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50
                 text-white font-semibold rounded-lg py-2.5 text-sm transition-colors mt-2"
        >
          {{ loading ? 'Creating account…' : 'Create Account' }}
        </button>
      </form>
    </div>

    <p class="text-center text-gray-500 text-sm mt-6">
      Already have an account?
      <RouterLink to="/login" class="text-blue-400 hover:text-blue-300 font-medium transition-colors">Sign in</RouterLink>
    </p>
  </div>
</template>
