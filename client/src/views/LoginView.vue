<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'
import { Dumbbell } from 'lucide-vue-next'

const auth = useAuthStore()
const router = useRouter()

const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  loading.value = true
  try {
    await auth.login(email.value, password.value)
    router.push(`/${auth.role}/dashboard`)
  } catch (e) {
    error.value = e.response?.data?.message ?? 'Login failed. Check your credentials.'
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

      <h1 class="text-white text-2xl font-semibold mb-1">Welcome back</h1>
      <p class="text-gray-400 text-sm mb-7">Sign in to manage your gym</p>

      <form @submit.prevent="submit" class="space-y-4">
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
          <label class="block text-gray-400 text-xs font-medium mb-1.5 uppercase tracking-wide">Password</label>
          <input
            v-model="password"
            type="password"
            required
            placeholder="••••••••"
            class="w-full bg-[#222222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm
                   placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition"
          />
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
          {{ loading ? 'Signing in…' : 'Sign In' }}
        </button>
      </form>
    </div>

    <p class="text-center text-gray-500 text-sm mt-6">
      Don't have an account?
      <RouterLink to="/register" class="text-blue-400 hover:text-blue-300 font-medium transition-colors">Sign up</RouterLink>
    </p>
  </div>
</template>
