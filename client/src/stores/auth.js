import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '../api/index.js'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))
  const token = ref(localStorage.getItem('token') || null)

  const isAuthenticated = computed(() => !!token.value)
  const role = computed(() => user.value?.role)

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password })
    user.value = data.user
    token.value = data.token
    localStorage.setItem('token', data.token)
    localStorage.setItem('refreshToken', data.refreshToken)
    localStorage.setItem('user', JSON.stringify(data.user))
  }

  async function logout() {
    try { await api.post('/auth/logout') } catch {}
    user.value = null
    token.value = null
    localStorage.clear()
  }

  async function fetchMe() {
    const { data } = await api.get('/auth/me')
    user.value = data.user
    localStorage.setItem('user', JSON.stringify(data.user))
    return data.user
  }

  return { user, token, isAuthenticated, role, login, logout, fetchMe }
})
