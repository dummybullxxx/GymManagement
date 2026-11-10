import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.js'

const routes = [
  { path: '/login', component: () => import('../views/LoginView.vue'), meta: { guest: true } },
  { path: '/register', component: () => import('../views/RegisterView.vue'), meta: { guest: true } },

  { path: '/admin', redirect: '/admin/dashboard' },
  { path: '/admin/dashboard', component: () => import('../views/admin/DashboardView.vue'), meta: { role: 'admin' } },
  { path: '/admin/users', component: () => import('../views/admin/UsersView.vue'), meta: { role: 'admin' } },
  { path: '/admin/memberships', component: () => import('../views/admin/MembershipsView.vue'), meta: { role: 'admin' } },
  { path: '/admin/classes', component: () => import('../views/admin/ClassesView.vue'), meta: { role: 'admin' } },
  { path: '/admin/attendance', component: () => import('../views/admin/AttendanceView.vue'), meta: { role: 'admin' } },

  { path: '/coach', redirect: '/coach/dashboard' },
  { path: '/coach/dashboard', component: () => import('../views/coach/DashboardView.vue'), meta: { role: 'coach' } },
  { path: '/coach/classes', component: () => import('../views/coach/ClassesView.vue'), meta: { role: 'coach' } },
  { path: '/coach/checkin', component: () => import('../views/coach/CheckInView.vue'), meta: { role: 'coach' } },
  { path: '/coach/progress', component: () => import('../views/coach/ProgressView.vue'), meta: { role: 'coach' } },

  { path: '/athlete', redirect: '/athlete/dashboard' },
  { path: '/athlete/dashboard', component: () => import('../views/athlete/DashboardView.vue'), meta: { role: 'athlete' } },
  { path: '/athlete/passport', component: () => import('../views/athlete/PassportView.vue'), meta: { role: 'athlete' } },
  { path: '/athlete/schedule', component: () => import('../views/athlete/ScheduleView.vue'), meta: { role: 'athlete' } },
  { path: '/athlete/attendance', component: () => import('../views/athlete/AttendanceView.vue'), meta: { role: 'athlete' } },
  { path: '/athlete/progress', component: () => import('../views/athlete/ProgressView.vue'), meta: { role: 'athlete' } },
  { path: '/athlete/ai-advisor', component: () => import('../views/athlete/AiRecoveryView.vue'), meta: { role: 'athlete' } },
  { path: '/athlete/qrcode', component: () => import('../views/athlete/QrCodeView.vue'), meta: { role: 'athlete' } },

  // Universal Gemini AI Assistant for all authenticated roles
  { path: '/assistant', component: () => import('../views/AiAssistantView.vue') },

  { path: '/:pathMatch(.*)*', redirect: '/login' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

const VALID_ROLES = ['admin', 'coach', 'athlete']

router.beforeEach((to) => {
  const auth = useAuthStore()
  const hasValidSession = auth.isAuthenticated && VALID_ROLES.includes(auth.role)

  // Clean up corrupted session if token exists without a valid role
  if (auth.isAuthenticated && !VALID_ROLES.includes(auth.role)) {
    auth.user = null
    auth.token = null
    localStorage.clear()
  }

  if (to.meta.guest) {
    if (hasValidSession) return `/${auth.role}/dashboard`
    return true
  }

  if (!hasValidSession) return '/login'

  if (to.meta.role && to.meta.role !== auth.role) {
    return `/${auth.role}/dashboard`
  }

  return true
})

export default router
