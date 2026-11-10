<script setup>
import { ref, onMounted } from 'vue'
import { Plus, Pencil, Trash2, X } from 'lucide-vue-next'
import api from '../../api/index.js'

const plans = ref([])
const subscriptions = ref([])
const loadingPlans = ref(true)
const loadingSubs = ref(true)

// Plan modal
const showPlanModal = ref(false)
const editingPlan = ref(null)
const planForm = ref({ name: '', price: '', durationDays: '', description: '', features: '' })
const planError = ref('')
const planSaving = ref(false)

// Subscription modal
const showSubModal = ref(false)
const subForm = ref({ userId: '', planId: '', startDate: '', paymentStatus: 'paid' })
const subError = ref('')
const subSaving = ref(false)
const users = ref([])

async function loadPlans() {
  loadingPlans.value = true
  try {
    const { data } = await api.get('/membership/plans')
    plans.value = data.plans
  } finally { loadingPlans.value = false }
}

async function loadSubs() {
  loadingSubs.value = true
  try {
    const { data } = await api.get('/membership/subscriptions?limit=30')
    subscriptions.value = data.subscriptions
  } finally { loadingSubs.value = false }
}

async function loadUsers() {
  const { data } = await api.get('/users?role=athlete&limit=100')
  users.value = data.users
}

function openCreatePlan() {
  editingPlan.value = null
  planForm.value = { name: '', price: '', durationDays: '', description: '', features: '' }
  planError.value = ''
  showPlanModal.value = true
}

function openEditPlan(plan) {
  editingPlan.value = plan
  planForm.value = {
    name: plan.name,
    price: plan.price,
    durationDays: plan.durationDays,
    description: plan.description ?? '',
    features: (plan.features ?? []).join(', '),
  }
  planError.value = ''
  showPlanModal.value = true
}

async function savePlan() {
  planError.value = ''
  planSaving.value = true
  try {
    const payload = {
      name: planForm.value.name,
      price: Number(planForm.value.price),
      durationDays: Number(planForm.value.durationDays),
      description: planForm.value.description,
      features: planForm.value.features.split(',').map(f => f.trim()).filter(Boolean),
    }
    if (editingPlan.value) {
      await api.put(`/membership/plans/${editingPlan.value._id}`, payload)
    } else {
      await api.post('/membership/plans', payload)
    }
    showPlanModal.value = false
    loadPlans()
  } catch (e) {
    planError.value = e.response?.data?.message ?? 'Save failed'
  } finally {
    planSaving.value = false
  }
}

async function deletePlan(plan) {
  if (!confirm(`Deactivate plan "${plan.name}"?`)) return
  await api.delete(`/membership/plans/${plan._id}`)
  loadPlans()
}

async function cancelSub(sub) {
  if (!confirm('Cancel this subscription?')) return
  await api.delete(`/membership/subscriptions/${sub._id}`)
  loadSubs()
}

function openSubModal() {
  subForm.value = { userId: '', planId: '', startDate: '', paymentStatus: 'paid' }
  subError.value = ''
  showSubModal.value = true
}

async function saveSub() {
  subError.value = ''
  subSaving.value = true
  try {
    await api.post('/membership/subscriptions', {
      userId: subForm.value.userId,
      planId: subForm.value.planId,
      startDate: subForm.value.startDate || undefined,
      paymentStatus: subForm.value.paymentStatus,
    })
    showSubModal.value = false
    loadSubs()
  } catch (e) {
    subError.value = e.response?.data?.message ?? 'Save failed'
  } finally {
    subSaving.value = false
  }
}

const formatDate = (d) => d ? new Date(d).toLocaleDateString() : '—'

onMounted(() => { loadPlans(); loadSubs(); loadUsers() })
</script>

<template>
  <div class="space-y-8">
    <!-- Plans -->
    <div>
      <div class="flex items-center justify-between mb-5">
        <div>
          <h2 class="text-white text-xl font-semibold">Membership Plans</h2>
          <p class="text-gray-400 text-sm mt-0.5">{{ plans.length }} active plans</p>
        </div>
        <button @click="openCreatePlan" class="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          <Plus :size="16" /> New Plan
        </button>
      </div>
      <div v-if="loadingPlans" class="text-gray-500 text-sm py-6 text-center">Loading…</div>
      <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <div
          v-for="plan in plans"
          :key="plan._id"
          class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5 flex flex-col"
        >
          <div class="flex items-start justify-between mb-3">
            <div>
              <h3 class="text-white font-semibold text-base">{{ plan.name }}</h3>
              <p class="text-gray-500 text-xs mt-0.5">{{ plan.durationDays }} days</p>
            </div>
            <div class="flex gap-1">
              <button @click="openEditPlan(plan)" class="p-1.5 text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 rounded transition-colors">
                <Pencil :size="14" />
              </button>
              <button @click="deletePlan(plan)" class="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors">
                <Trash2 :size="14" />
              </button>
            </div>
          </div>
          <p class="text-3xl font-bold text-blue-400 mb-3">${{ plan.price }}<span class="text-base text-gray-500 font-normal">/plan</span></p>
          <p class="text-gray-400 text-sm mb-3 flex-1">{{ plan.description }}</p>
          <ul class="space-y-1">
            <li v-for="f in (plan.features ?? [])" :key="f" class="text-gray-400 text-xs flex items-center gap-1.5">
              <span class="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0"></span>{{ f }}
            </li>
          </ul>
        </div>
        <div v-if="!plans.length" class="col-span-3 text-center py-8 text-gray-500">No plans yet</div>
      </div>
    </div>

    <!-- Subscriptions -->
    <div>
      <div class="flex items-center justify-between mb-5">
        <div>
          <h2 class="text-white text-xl font-semibold">Subscriptions</h2>
          <p class="text-gray-400 text-sm mt-0.5">Assigned member subscriptions</p>
        </div>
        <button @click="openSubModal" class="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
          <Plus :size="16" /> Assign
        </button>
      </div>
      <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
        <div v-if="loadingSubs" class="text-center py-10 text-gray-500">Loading…</div>
        <table v-else class="w-full">
          <thead>
            <tr class="border-b border-[#2a2a2a]">
              <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Member</th>
              <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Plan</th>
              <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Start</th>
              <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">End</th>
              <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Status</th>
              <th class="text-left text-gray-400 text-xs font-medium uppercase tracking-wide px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#222]">
            <tr v-for="sub in subscriptions" :key="sub._id" class="hover:bg-[#1f1f1f] transition-colors">
              <td class="px-5 py-3.5">
                <p class="text-white text-sm font-medium">{{ sub.user?.name }}</p>
                <p class="text-gray-500 text-xs">{{ sub.user?.email }}</p>
              </td>
              <td class="px-5 py-3.5 text-gray-300 text-sm">{{ sub.plan?.name }}</td>
              <td class="px-5 py-3.5 text-gray-400 text-sm">{{ formatDate(sub.startDate) }}</td>
              <td class="px-5 py-3.5 text-gray-400 text-sm">{{ formatDate(sub.endDate) }}</td>
              <td class="px-5 py-3.5">
                <span class="text-xs px-2 py-0.5 rounded-full capitalize"
                  :class="{
                    'bg-green-500/15 text-green-400': sub.status === 'active',
                    'bg-gray-500/15 text-gray-400': sub.status === 'cancelled',
                    'bg-red-500/15 text-red-400': sub.status === 'expired',
                  }">{{ sub.status }}</span>
              </td>
              <td class="px-5 py-3.5">
                <button v-if="sub.status === 'active'" @click="cancelSub(sub)" class="text-xs text-red-400 hover:text-red-300 transition-colors">Cancel</button>
              </td>
            </tr>
            <tr v-if="!subscriptions.length">
              <td colspan="6" class="text-center py-10 text-gray-500">No subscriptions found</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Plan Modal -->
    <Teleport to="body">
      <div v-if="showPlanModal" class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
        <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-6 w-full max-w-md">
          <div class="flex items-center justify-between mb-5">
            <h3 class="text-white font-semibold text-lg">{{ editingPlan ? 'Edit Plan' : 'New Plan' }}</h3>
            <button @click="showPlanModal = false" class="text-gray-500 hover:text-white"><X :size="18" /></button>
          </div>
          <div class="space-y-4">
            <div>
              <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Plan Name</label>
              <input v-model="planForm.name" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Price ($)</label>
                <input v-model="planForm.price" type="number" min="0" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
              </div>
              <div>
                <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Duration (days)</label>
                <input v-model="planForm.durationDays" type="number" min="1" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
              </div>
            </div>
            <div>
              <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Description</label>
              <textarea v-model="planForm.description" rows="2" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 resize-none"></textarea>
            </div>
            <div>
              <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Features (comma-separated)</label>
              <input v-model="planForm.features" placeholder="Unlimited classes, Locker access…" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div v-if="planError" class="text-red-400 text-sm bg-red-500/10 rounded-lg px-3 py-2">{{ planError }}</div>
            <div class="flex gap-3 pt-2">
              <button @click="showPlanModal = false" class="flex-1 bg-[#222] hover:bg-[#2a2a2a] text-gray-300 text-sm font-medium py-2.5 rounded-lg transition-colors">Cancel</button>
              <button @click="savePlan" :disabled="planSaving" class="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-lg transition-colors">
                {{ planSaving ? 'Saving…' : 'Save Plan' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Subscription Modal -->
    <Teleport to="body">
      <div v-if="showSubModal" class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
        <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-2xl p-6 w-full max-w-md">
          <div class="flex items-center justify-between mb-5">
            <h3 class="text-white font-semibold text-lg">Assign Subscription</h3>
            <button @click="showSubModal = false" class="text-gray-500 hover:text-white"><X :size="18" /></button>
          </div>
          <div class="space-y-4">
            <div>
              <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Athlete</label>
              <select v-model="subForm.userId" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
                <option value="">Select athlete…</option>
                <option v-for="u in users" :key="u._id" :value="u._id">{{ u.name }} ({{ u.email }})</option>
              </select>
            </div>
            <div>
              <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Plan</label>
              <select v-model="subForm.planId" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
                <option value="">Select plan…</option>
                <option v-for="p in plans" :key="p._id" :value="p._id">{{ p.name }} — ${{ p.price }} / {{ p.durationDays }}d</option>
              </select>
            </div>
            <div>
              <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5">Start Date (optional)</label>
              <input v-model="subForm.startDate" type="date" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div v-if="subError" class="text-red-400 text-sm bg-red-500/10 rounded-lg px-3 py-2">{{ subError }}</div>
            <div class="flex gap-3 pt-2">
              <button @click="showSubModal = false" class="flex-1 bg-[#222] hover:bg-[#2a2a2a] text-gray-300 text-sm font-medium py-2.5 rounded-lg transition-colors">Cancel</button>
              <button @click="saveSub" :disabled="subSaving" class="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium py-2.5 rounded-lg transition-colors">
                {{ subSaving ? 'Assigning…' : 'Assign' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
