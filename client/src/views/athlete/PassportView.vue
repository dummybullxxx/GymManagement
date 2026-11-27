<script setup>
import { ref, onMounted, computed } from 'vue'
import {
  IdCard, Camera, Award, User, Phone, Calendar, Heart, Shield,
  Save, Edit3, X, CheckCircle2, AlertCircle, Dumbbell, Clock,
  Printer, Plus, Trash2, Droplets
} from 'lucide-vue-next'
import api from '../../api/index.js'
import { useAuthStore } from '../../stores/auth.js'

const auth = useAuthStore()

const loading = ref(true)
const saving = ref(false)
const error = ref('')
const successMsg = ref('')
const isEditing = ref(false)
const fileInputRef = ref(null)

const passport = ref(null)
const subscription = ref(null)
const stats = ref({ totalSessions: 0, age: null })

// Form model for editing
const form = ref({
  name: '',
  phone: '',
  dateOfBirth: '',
  gender: 'unspecified',
  bloodType: 'unknown',
  height: null,
  weight: null,
  weightClass: '',
  bio: '',
  profilePicture: '',
  sports: [],
  trainingTime: {
    yearsExperience: 0,
    weeklyHours: 0,
    preferredTimeSlot: 'flexible',
  },
  emergencyContact: {
    name: '',
    phone: '',
    relationship: '',
  },
  beltRanks: [],
})

const availableSports = ['BJJ', 'Muay Thai', 'Boxing', 'MMA', 'Wrestling', 'Kickboxing', 'Judo', 'Other']
const genderOptions = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'unspecified', label: 'Prefer not to say' },
]
const bloodTypeOptions = ['unknown', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const timeSlotOptions = [
  { value: 'morning', label: 'Morning (06:00 - 12:00)' },
  { value: 'afternoon', label: 'Afternoon (12:00 - 17:00)' },
  { value: 'evening', label: 'Evening (17:00 - 22:00)' },
  { value: 'flexible', label: 'Flexible / Any' },
]

// Common belt colors for BJJ styling
const bjjBeltColors = {
  white: { bg: 'bg-stone-100 text-stone-900 border-stone-300', bar: 'bg-black' },
  blue: { bg: 'bg-blue-600 text-white border-blue-400', bar: 'bg-black' },
  purple: { bg: 'bg-purple-700 text-white border-purple-500', bar: 'bg-black' },
  brown: { bg: 'bg-amber-900 text-white border-amber-700', bar: 'bg-black' },
  black: { bg: 'bg-black text-rose-500 border-rose-900', bar: 'bg-red-600' },
}

async function loadPassport() {
  loading.value = true
  error.value = ''
  try {
    const { data } = await api.get('/users/me/passport')
    passport.value = data.passport
    subscription.value = data.subscription
    stats.value = data.stats

    // Sync form with loaded data
    form.value = {
      name: data.passport.name || '',
      phone: data.passport.phone || '',
      dateOfBirth: data.passport.dateOfBirth ? data.passport.dateOfBirth.slice(0, 10) : '',
      gender: data.passport.gender || 'unspecified',
      bloodType: data.passport.bloodType || 'unknown',
      height: data.passport.height || null,
      weight: data.passport.weight || null,
      weightClass: data.passport.weightClass || '',
      bio: data.passport.bio || '',
      profilePicture: data.passport.profilePicture || '',
      sports: data.passport.sports ? [...data.passport.sports] : [],
      trainingTime: {
        yearsExperience: data.passport.trainingTime?.yearsExperience || 0,
        weeklyHours: data.passport.trainingTime?.weeklyHours || 0,
        preferredTimeSlot: data.passport.trainingTime?.preferredTimeSlot || 'flexible',
      },
      emergencyContact: {
        name: data.passport.emergencyContact?.name || '',
        phone: data.passport.emergencyContact?.phone || '',
        relationship: data.passport.emergencyContact?.relationship || '',
      },
      beltRanks: data.passport.beltRanks ? JSON.parse(JSON.stringify(data.passport.beltRanks)) : [],
    }
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to load athlete passport'
  } finally {
    loading.value = false
  }
}

// Client-side photo compression via HTML5 Canvas
function handlePhotoUpload(event) {
  const file = event.target.files?.[0]
  if (!file) return

  if (!file.type.startsWith('image/')) {
    alert('Please select a valid image file.')
    return
  }

  const reader = new FileReader()
  reader.onload = (e) => {
    const img = new Image()
    img.onload = () => {
      // Resize to max 400x400 for fast storage and crisp display
      const maxDim = 400
      let w = img.width
      let h = img.height
      if (w > h && w > maxDim) {
        h = Math.round((h * maxDim) / w)
        w = maxDim
      } else if (h > maxDim) {
        w = Math.round((w * maxDim) / h)
        h = maxDim
      }

      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, w, h)

      // Convert to compressed JPEG data URL
      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85)
      form.value.profilePicture = compressedDataUrl
    }
    img.src = e.target.result
  }
  reader.readAsDataURL(file)
}

function triggerPhotoPicker() {
  fileInputRef.value?.click()
}

function addBeltRank() {
  form.value.beltRanks.push({
    sport: 'BJJ',
    rank: 'White Belt',
    stripes: 0,
    certifiedBy: '',
  })
}

function removeBeltRank(index) {
  form.value.beltRanks.splice(index, 1)
}

function calculateWeightClass(weight) {
  if (!weight) return ''
  if (weight < 57) return 'Flyweight (<57kg)'
  if (weight < 61) return 'Bantamweight (57-61kg)'
  if (weight < 66) return 'Featherweight (61-66kg)'
  if (weight < 70) return 'Lightweight (66-70kg)'
  if (weight < 77) return 'Welterweight (70-77kg)'
  if (weight < 84) return 'Middleweight (77-84kg)'
  if (weight < 93) return 'Light Heavyweight (84-93kg)'
  return 'Heavyweight (93kg+)'
}

function onWeightInput() {
  if (!form.value.weightClass || form.value.weightClass.includes('weight')) {
    form.value.weightClass = calculateWeightClass(form.value.weight)
  }
}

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

async function savePassport() {
  error.value = ''
  successMsg.value = ''

  if (form.value.phone && !/^\d+$/.test(form.value.phone.trim())) {
    error.value = 'Phone number must contain numbers only'
    return
  }

  if (form.value.emergencyContact?.phone && !/^\d+$/.test(form.value.emergencyContact.phone.trim())) {
    error.value = 'Emergency phone number must contain numbers only'
    return
  }

  if (form.value.dateOfBirth) {
    const age = getAgeFromDob(form.value.dateOfBirth)
    if (age === null || age <= 3) {
      error.value = 'User must be older than 3 years old'
      return
    }
  }

  saving.value = true

  try {
    const payload = { ...form.value }
    const { data } = await api.put('/users/me/passport', payload)
    passport.value = data.passport
    successMsg.value = 'Athlete Passport updated successfully!'
    isEditing.value = false

    // Update global auth store so header/sidebar refresh
    if (auth.user) {
      auth.user.name = data.passport.name
      auth.user.profilePicture = data.passport.profilePicture
      localStorage.setItem('user', JSON.stringify(auth.user))
    }

    // Recalculate stats
    stats.value.age = data.passport.age
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to update passport'
  } finally {
    saving.value = false
  }
}

function printPassport() {
  window.print()
}

const computedAge = computed(() => {
  if (!passport.value?.dateOfBirth) return '—'
  const today = new Date()
  const birthDate = new Date(passport.value.dateOfBirth)
  let age = today.getFullYear() - birthDate.getFullYear()
  const m = today.getMonth() - birthDate.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--
  return age >= 0 ? `${age} yrs` : '—'
})

onMounted(loadPassport)
</script>

<template>
  <div class="space-y-6 max-w-5xl mx-auto">
    <!-- Top Bar -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
      <div>
        <h2 class="text-white text-xl font-semibold flex items-center gap-2">
          <IdCard class="text-blue-500" :size="22" />
          <span>Combat Athlete's Passport</span>
        </h2>
        <p class="text-gray-400 text-sm mt-0.5">Official athletic identity, bio, training stats & verified belt ranks</p>
      </div>

      <div class="flex items-center gap-2.5">
        <button
          @click="printPassport"
          class="px-3.5 py-2 bg-[#222] hover:bg-[#2a2a2a] border border-[#333] text-gray-200 hover:text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5"
        >
          <Printer :size="14" /> Print / Export ID
        </button>

        <button
          v-if="!isEditing"
          @click="isEditing = true"
          class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 shadow-sm"
        >
          <Edit3 :size="14" /> Edit Passport
        </button>

        <button
          v-else
          @click="isEditing = false"
          class="px-4 py-2 bg-[#2a2a2a] hover:bg-[#333] text-gray-300 hover:text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5"
        >
          <X :size="14" /> Cancel Editing
        </button>
      </div>
    </div>

    <!-- Alert / Toast Messages -->
    <div v-if="successMsg" class="bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs px-4 py-3 rounded-xl flex items-center gap-2">
      <CheckCircle2 :size="16" class="text-emerald-400 shrink-0" />
      <span>{{ successMsg }}</span>
    </div>

    <div v-if="error" class="bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs px-4 py-3 rounded-xl flex items-center gap-2">
      <AlertCircle :size="16" class="text-rose-400 shrink-0" />
      <span>{{ error }}</span>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="bg-[#18181b] border border-[#2a2a2e] rounded-2xl p-16 text-center text-gray-500 text-sm">
      <IdCard :size="32" class="animate-pulse text-blue-500 mx-auto mb-3" />
      <span>Loading official athlete passport dossier…</span>
    </div>

    <!-- VIEW PASSPORT (DIGITAL ID CARD) -->
    <div v-else-if="!isEditing && passport" class="space-y-6">
      <!-- THE OFFICIAL ATHLETE PASSPORT CARD -->
      <div class="relative bg-gradient-to-br from-[#1c1c22] via-[#141418] to-[#0d0d10] border border-[#2e2e36] rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden">
        <!-- Hologram decorative background glow -->
        <div class="absolute -right-20 -top-20 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
        <div class="absolute -left-20 -bottom-20 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <!-- Passport Header Strip -->
        <div class="flex items-center justify-between border-b border-[#2e2e36] pb-4 mb-6">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold">
              <Shield :size="18" />
            </div>
            <div>
              <p class="text-white font-bold text-sm tracking-wide uppercase">Combat Academy Official Passport</p>
              <p class="text-gray-400 text-xs font-mono">ID: {{ passport.passportId || 'ATH-RECORD' }}</p>
            </div>
          </div>

          <div class="text-right">
            <span
              class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
              :class="subscription ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'"
            >
              <span class="w-1.5 h-1.5 rounded-full" :class="subscription ? 'bg-emerald-400' : 'bg-rose-400'"></span>
              {{ subscription ? (subscription.plan?.name || 'Active Member') : 'Unsubscribed' }}
            </span>
          </div>
        </div>

        <!-- Main Body: Avatar + Core Bio Data -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 items-start">
          <!-- Column 1: Portrait & Quick Stats -->
          <div class="flex flex-col items-center text-center">
            <div class="relative w-36 h-36 rounded-2xl overflow-hidden border-2 border-[#3e3e48] shadow-lg bg-[#222] mb-3">
              <img
                v-if="passport.profilePicture"
                :src="passport.profilePicture"
                alt="Athlete Portrait"
                class="w-full h-full object-cover"
              />
              <div v-else class="w-full h-full flex flex-col items-center justify-center text-gray-500 bg-[#1e1e24]">
                <User :size="48" class="text-gray-400 mb-1" />
                <span class="text-[10px]">No Photo</span>
              </div>
            </div>

            <h3 class="text-white font-bold text-lg leading-tight">{{ passport.name }}</h3>
            <p class="text-blue-400 text-xs font-mono mt-0.5">{{ passport.email }}</p>

            <div class="mt-3 flex flex-wrap gap-1.5 justify-center">
              <span class="text-[10px] px-2 py-0.5 rounded bg-[#272730] text-gray-300 font-medium capitalize">
                {{ passport.gender || 'Athlete' }}
              </span>
              <span v-if="passport.bloodType && passport.bloodType !== 'unknown'" class="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-semibold border border-rose-500/30">
                Blood: {{ passport.bloodType }}
              </span>
            </div>
          </div>

          <!-- Column 2: Physical & Athletic Attributes -->
          <div class="space-y-4">
            <div class="bg-[#18181e] p-4 rounded-xl border border-[#2a2a32]">
              <p class="text-gray-400 text-[11px] font-semibold tracking-wider uppercase mb-2">Biometrics & Division</p>
              <div class="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span class="text-gray-500 text-xs block">Age</span>
                  <span class="text-white font-semibold">{{ computedAge }}</span>
                </div>
                <div>
                  <span class="text-gray-500 text-xs block">Weight Class</span>
                  <span class="text-blue-400 font-semibold text-xs">{{ passport.weightClass || 'Unassigned' }}</span>
                </div>
                <div>
                  <span class="text-gray-500 text-xs block">Height</span>
                  <span class="text-white font-semibold">{{ passport.height ? `${passport.height} cm` : '—' }}</span>
                </div>
                <div>
                  <span class="text-gray-500 text-xs block">Weight</span>
                  <span class="text-white font-semibold">{{ passport.weight ? `${passport.weight} kg` : '—' }}</span>
                </div>
              </div>
            </div>

            <!-- Training Commitment -->
            <div class="bg-[#18181e] p-4 rounded-xl border border-[#2a2a32]">
              <p class="text-gray-400 text-[11px] font-semibold tracking-wider uppercase mb-2">Training Experience</p>
              <div class="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span class="text-gray-500 text-xs block">Experience</span>
                  <span class="text-white font-semibold">{{ passport.trainingTime?.yearsExperience ?? 0 }} yrs</span>
                </div>
                <div>
                  <span class="text-gray-500 text-xs block">Weekly Commitment</span>
                  <span class="text-white font-semibold">{{ passport.trainingTime?.weeklyHours ?? 0 }} hrs/wk</span>
                </div>
                <div class="col-span-2">
                  <span class="text-gray-500 text-xs block">Preferred Window</span>
                  <span class="text-gray-300 text-xs capitalize">{{ passport.trainingTime?.preferredTimeSlot || 'Flexible' }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Column 3: Contact, Bio & Total Sessions -->
          <div class="space-y-4">
            <div class="bg-[#18181e] p-4 rounded-xl border border-[#2a2a32]">
              <p class="text-gray-400 text-[11px] font-semibold tracking-wider uppercase mb-2">Fighter Bio / Motto</p>
              <p class="text-gray-300 text-xs italic leading-relaxed">
                {{ passport.bio || 'No personal bio added yet. Train hard, stay humble.' }}
              </p>
            </div>

            <div class="bg-[#18181e] p-4 rounded-xl border border-[#2a2a32]">
              <p class="text-gray-400 text-[11px] font-semibold tracking-wider uppercase mb-2">Emergency Contact</p>
              <div v-if="passport.emergencyContact?.name" class="text-xs space-y-1">
                <p class="text-white font-medium">{{ passport.emergencyContact.name }} <span class="text-gray-500">({{ passport.emergencyContact.relationship || 'Contact' }})</span></p>
                <p class="text-blue-400 font-mono">{{ passport.emergencyContact.phone }}</p>
              </div>
              <p v-else class="text-gray-500 text-xs">No emergency contact recorded</p>
            </div>

            <div class="flex items-center justify-between bg-blue-600/10 border border-blue-500/20 p-3.5 rounded-xl">
              <div>
                <span class="text-gray-400 text-xs block">Total Logged Sessions</span>
                <span class="text-white font-bold text-lg">{{ stats.totalSessions }} classes</span>
              </div>
              <Dumbbell :size="24" class="text-blue-400" />
            </div>
          </div>
        </div>

        <!-- Verified Belt Ranks Strip -->
        <div class="mt-6 pt-6 border-t border-[#2e2e36]">
          <h4 class="text-white font-semibold text-sm mb-3 flex items-center gap-2">
            <Award class="text-yellow-400" :size="17" />
            <span>Martial Arts Belt Ranks & Skill Levels</span>
          </h4>

          <div v-if="passport.beltRanks && passport.beltRanks.length" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <div
              v-for="(b, idx) in passport.beltRanks"
              :key="idx"
              class="bg-[#202028] border border-[#32323e] rounded-xl p-3 flex items-center justify-between shadow-sm"
            >
              <div>
                <span class="text-xs text-gray-400 font-mono block">{{ b.sport }}</span>
                <span class="text-sm text-white font-bold">{{ b.rank }}</span>
                <p v-if="b.stripes > 0" class="text-[11px] text-yellow-400 font-medium">
                  {{ b.stripes }} {{ b.stripes === 1 ? 'stripe' : 'stripes' }}
                </p>
              </div>
              <div class="text-right">
                <span class="text-[10px] px-2 py-0.5 rounded bg-[#2b2b36] text-gray-300 font-medium">Verified</span>
              </div>
            </div>
          </div>

          <div v-else class="bg-[#1e1e24] p-4 rounded-xl text-center text-gray-500 text-xs border border-dashed border-[#2f2f38]">
            No specific belt ranks recorded yet. Click "Edit Passport" to add your martial arts rank!
          </div>
        </div>
      </div>
    </div>

    <!-- EDIT PASSPORT FORM -->
    <div v-else-if="isEditing" class="bg-[#18181b] border border-[#2a2a2e] rounded-2xl p-6 sm:p-8 shadow-xl">
      <form @submit.prevent="savePassport" class="space-y-6">
        <!-- Hidden file input for photo upload -->
        <input
          ref="fileInputRef"
          type="file"
          accept="image/*"
          @change="handlePhotoUpload"
          class="hidden"
        />

        <!-- Section 1: Photo & Core Identity -->
        <div>
          <h3 class="text-white font-semibold text-base mb-4 flex items-center gap-2 pb-2 border-b border-[#27272a]">
            <User :size="18" class="text-blue-400" /> Personal Identity & Photo
          </h3>

          <div class="flex flex-col sm:flex-row items-center gap-6 mb-6">
            <div class="relative group cursor-pointer" @click="triggerPhotoPicker">
              <div class="w-28 h-28 rounded-2xl overflow-hidden border-2 border-blue-500/50 bg-[#222] shadow-md flex items-center justify-center">
                <img
                  v-if="form.profilePicture"
                  :src="form.profilePicture"
                  alt="Preview"
                  class="w-full h-full object-cover"
                />
                <User v-else :size="40" class="text-gray-500" />
              </div>
              <div class="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex flex-col items-center justify-center text-white text-xs">
                <Camera :size="20" class="mb-1" /> Change
              </div>
            </div>

            <div class="space-y-1 text-center sm:text-left">
              <button
                type="button"
                @click="triggerPhotoPicker"
                class="px-3.5 py-1.5 bg-[#2a2a2a] hover:bg-[#333] border border-[#444] text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 mx-auto sm:mx-0"
              >
                <Camera :size="14" /> Upload Avatar Photo
              </button>
              <p class="text-gray-500 text-xs">Supports JPG, PNG or WebP. Auto-compressed for performance.</p>
              <p v-if="form.profilePicture" class="text-emerald-400 text-[11px] font-medium">✓ Photo ready</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Full Name *</label>
              <input
                v-model="form.name"
                required
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Phone Number</label>
              <input
                v-model="form.phone"
                type="tel"
                inputmode="numeric"
                pattern="[0-9]*"
                @input="form.phone = form.phone.replace(/\D/g, '')"
                placeholder="0901234567"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Date of Birth</label>
              <input
                type="date"
                v-model="form.dateOfBirth"
                :max="maxDobDate"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Gender</label>
              <select
                v-model="form.gender"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              >
                <option v-for="g in genderOptions" :key="g.value" :value="g.value">{{ g.label }}</option>
              </select>
            </div>

            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Blood Type</label>
              <select
                v-model="form.bloodType"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              >
                <option v-for="b in bloodTypeOptions" :key="b" :value="b">{{ b === 'unknown' ? 'Not tested' : b }}</option>
              </select>
            </div>

            <div class="sm:col-span-3">
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Fighter Bio / Motto</label>
              <textarea
                v-model="form.bio"
                rows="2"
                placeholder="Share your athletic goals, martial arts philosophy, or favorite technique…"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              ></textarea>
            </div>
          </div>
        </div>

        <!-- Section 2: Biometrics & Combat Weight Class -->
        <div>
          <h3 class="text-white font-semibold text-base mb-4 flex items-center gap-2 pb-2 border-b border-[#27272a]">
            <Dumbbell :size="18" class="text-purple-400" /> Biometrics & Combat Division
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Height (cm)</label>
              <input
                type="number"
                v-model.number="form.height"
                placeholder="175"
                min="50"
                max="250"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Weight (kg)</label>
              <input
                type="number"
                step="0.5"
                v-model.number="form.weight"
                @input="onWeightInput"
                placeholder="72"
                min="20"
                max="250"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Combat Weight Class</label>
              <input
                v-model="form.weightClass"
                placeholder="Welterweight (70-77kg)"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        <!-- Section 3: Training Commitment & Experience -->
        <div>
          <h3 class="text-white font-semibold text-base mb-4 flex items-center gap-2 pb-2 border-b border-[#27272a]">
            <Clock :size="18" class="text-emerald-400" /> Training Experience & Availability
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Years of Experience</label>
              <input
                type="number"
                step="0.5"
                v-model.number="form.trainingTime.yearsExperience"
                min="0"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Weekly Training Hours</label>
              <input
                type="number"
                step="1"
                v-model.number="form.trainingTime.weeklyHours"
                min="0"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Preferred Time Window</label>
              <select
                v-model="form.trainingTime.preferredTimeSlot"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              >
                <option v-for="t in timeSlotOptions" :key="t.value" :value="t.value">{{ t.label }}</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Section 4: Martial Arts Belt Ranks -->
        <div>
          <div class="flex items-center justify-between pb-2 border-b border-[#27272a] mb-4">
            <h3 class="text-white font-semibold text-base flex items-center gap-2">
              <Award :size="18" class="text-yellow-400" /> Belt Levels & Discipline Grades
            </h3>
            <button
              type="button"
              @click="addBeltRank"
              class="px-2.5 py-1 bg-yellow-600/20 text-yellow-300 border border-yellow-500/30 hover:bg-yellow-600/30 rounded-lg text-xs font-medium transition-colors flex items-center gap-1"
            >
              <Plus :size="13" /> Add Discipline
            </button>
          </div>

          <div v-if="form.beltRanks.length" class="space-y-3">
            <div
              v-for="(belt, idx) in form.beltRanks"
              :key="idx"
              class="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-[#202024] p-3.5 rounded-xl border border-[#2d2d34] items-center"
            >
              <div>
                <label class="block text-gray-400 text-[10px] uppercase font-semibold mb-1">Sport</label>
                <select
                  v-model="belt.sport"
                  class="w-full bg-[#18181b] border border-[#333] text-white rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-blue-500"
                >
                  <option v-for="s in availableSports" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>

              <div>
                <label class="block text-gray-400 text-[10px] uppercase font-semibold mb-1">Rank / Belt</label>
                <input
                  v-model="belt.rank"
                  placeholder="e.g. Blue Belt, Amateur"
                  class="w-full bg-[#18181b] border border-[#333] text-white rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label class="block text-gray-400 text-[10px] uppercase font-semibold mb-1">Stripes (0-4)</label>
                <input
                  type="number"
                  min="0"
                  max="4"
                  v-model.number="belt.stripes"
                  class="w-full bg-[#18181b] border border-[#333] text-white rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div class="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-4">
                <button
                  type="button"
                  @click="removeBeltRank(idx)"
                  class="p-1.5 text-rose-400 hover:text-white hover:bg-rose-500/20 rounded-lg transition-colors"
                >
                  <Trash2 :size="16" />
                </button>
              </div>
            </div>
          </div>
          <p v-else class="text-gray-500 text-xs italic">No disciplines added yet. Click "+ Add Discipline" above.</p>
        </div>

        <!-- Section 5: Emergency Contact -->
        <div>
          <h3 class="text-white font-semibold text-base mb-4 flex items-center gap-2 pb-2 border-b border-[#27272a]">
            <Heart :size="18" class="text-rose-400" /> Emergency Contact
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Contact Name</label>
              <input
                v-model="form.emergencyContact.name"
                placeholder="Parent / Spouse / Friend"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Relationship</label>
              <input
                v-model="form.emergencyContact.relationship"
                placeholder="e.g. Mother, Partner"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label class="block text-gray-400 text-xs font-medium mb-1.5">Emergency Phone</label>
              <input
                v-model="form.emergencyContact.phone"
                type="tel"
                inputmode="numeric"
                pattern="[0-9]*"
                @input="form.emergencyContact.phone = form.emergencyContact.phone.replace(/\D/g, '')"
                placeholder="0912345678"
                class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="pt-4 border-t border-[#27272a] flex items-center justify-end gap-3">
          <button
            type="button"
            @click="isEditing = false"
            class="px-4 py-2.5 bg-[#2a2a2a] hover:bg-[#333] text-gray-300 hover:text-white text-xs font-medium rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="saving"
            class="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 shadow-md"
          >
            <Save :size="15" />
            <span>{{ saving ? 'Saving Passport...' : 'Save Passport Changes' }}</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
