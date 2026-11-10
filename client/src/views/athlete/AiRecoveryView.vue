<script setup>
import { ref, onMounted, computed } from 'vue'
import {
  Sparkles, HeartPulse, Activity, Zap, ShieldCheck, Flame,
  CheckCircle2, Clock, AlertTriangle, ArrowRight, RefreshCw,
  Dumbbell, Moon, Droplets
} from 'lucide-vue-next'
import api from '../../api/index.js'
import { useAuthStore } from '../../stores/auth.js'

const auth = useAuthStore()

const loading = ref(true)
const generating = ref(false)
const error = ref('')
const advice = ref(null)

// Interactive Subjective Feedback Form
const showInputForm = ref(false)
const subjectiveInput = ref({
  energyLevel: 7,
  sorenessLevel: 'moderate', // 'none' | 'mild' | 'moderate' | 'high'
  soreMuscles: ['Shoulders', 'Hip Flexors'],
  userNotes: '',
})

const muscleOptions = [
  'Neck & Cervical Spine',
  'Shoulders & Rotator Cuffs',
  'Lower Back & Lumbar',
  'Hip Flexors & Adductors',
  'Hamstrings & Quads',
  'Knees & Joints',
  'Wrists & Forearms',
  'Shins & Ankles',
]

function toggleMuscle(muscle) {
  const idx = subjectiveInput.value.soreMuscles.indexOf(muscle)
  if (idx > -1) {
    subjectiveInput.value.soreMuscles.splice(idx, 1)
  } else {
    subjectiveInput.value.soreMuscles.push(muscle)
  }
}

async function fetchAdvice(isRecompute = false) {
  if (isRecompute) generating.value = true
  else loading.value = true
  error.value = ''

  try {
    const { data } = await api.post('/ai/recovery-advisor', {
      subjectiveInput: subjectiveInput.value,
    })
    advice.value = data.data
  } catch (err) {
    error.value = err.response?.data?.message || 'Failed to generate AI recovery assessment'
  } finally {
    loading.value = false
    generating.value = false
  }
}

const scoreColor = computed(() => {
  const score = advice.value?.recoveryScore ?? 0
  if (score >= 80) return { text: 'text-emerald-400', stroke: 'stroke-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' }
  if (score >= 60) return { text: 'text-amber-400', stroke: 'stroke-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' }
  return { text: 'text-rose-400', stroke: 'stroke-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/30' }
})

const completedProtocols = ref(new Set())
function toggleProtocol(index) {
  if (completedProtocols.value.has(index)) {
    completedProtocols.value.delete(index)
  } else {
    completedProtocols.value.add(index)
  }
}

onMounted(() => {
  fetchAdvice()
})
</script>

<template>
  <div class="space-y-6 max-w-6xl mx-auto">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-white text-xl font-semibold flex items-center gap-2">
          <span>AI Combat Recovery Advisor</span>
          <span class="text-xs px-2.5 py-0.5 rounded-full font-medium bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center gap-1">
            <Sparkles :size="13" /> Gemini 2.0 Sports Science
          </span>
        </h2>
        <p class="text-gray-400 text-sm mt-0.5">Automated recovery readiness & tailored training prescriptions</p>
      </div>

      <div class="flex items-center gap-2">
        <button
          @click="showInputForm = !showInputForm"
          class="px-3.5 py-2 bg-[#222] hover:bg-[#2a2a2a] border border-[#333] text-gray-200 hover:text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5"
        >
          <Activity :size="14" class="text-blue-400" />
          {{ showInputForm ? 'Close Daily Log' : 'Log Daily Soreness' }}
        </button>
        <button
          @click="fetchAdvice(true)"
          :disabled="generating"
          class="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 shadow-md disabled:opacity-50"
        >
          <RefreshCw :size="14" :class="{ 'animate-spin': generating }" />
          <span>{{ generating ? 'Analyzing...' : 'Re-calculate AI Plan' }}</span>
        </button>
      </div>
    </div>

    <!-- Interactive Daily Log Drawer / Form -->
    <div v-if="showInputForm" class="bg-[#18181b] border border-purple-500/30 rounded-2xl p-5 sm:p-6 shadow-xl transition-all">
      <div class="flex items-center justify-between mb-4 border-b border-[#2a2a2e] pb-3">
        <h3 class="text-white font-semibold text-sm flex items-center gap-2">
          <Activity class="text-purple-400" :size="16" /> Athlete Subjective Check-in
        </h3>
        <span class="text-xs text-gray-400">Personalizes AI recovery recommendations</span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Energy & Soreness -->
        <div class="space-y-4">
          <div>
            <div class="flex justify-between text-xs mb-1">
              <span class="text-gray-300 font-medium">Energy Level</span>
              <span class="text-purple-400 font-bold font-mono">{{ subjectiveInput.energyLevel }} / 10</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              v-model.number="subjectiveInput.energyLevel"
              class="w-full accent-purple-500 bg-[#27272a] rounded-lg h-2 cursor-pointer"
            />
          </div>

          <div>
            <label class="block text-gray-300 text-xs font-medium mb-1.5">Overall Soreness</label>
            <div class="grid grid-cols-4 gap-2">
              <button
                v-for="lvl in ['none', 'mild', 'moderate', 'high']"
                :key="lvl"
                type="button"
                @click="subjectiveInput.sorenessLevel = lvl"
                class="py-1.5 text-xs font-medium capitalize rounded-lg border transition-all"
                :class="subjectiveInput.sorenessLevel === lvl
                  ? 'bg-purple-600 text-white border-purple-500'
                  : 'bg-[#222] text-gray-400 border-[#333] hover:text-white'"
              >
                {{ lvl }}
              </button>
            </div>
          </div>
        </div>

        <!-- Sore muscle tags -->
        <div>
          <label class="block text-gray-300 text-xs font-medium mb-2">Target Sore / Fatigued Muscle Groups</label>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="m in muscleOptions"
              :key="m"
              type="button"
              @click="toggleMuscle(m)"
              class="text-xs px-2.5 py-1 rounded-lg border transition-all"
              :class="subjectiveInput.soreMuscles.includes(m)
                ? 'bg-purple-500/20 text-purple-300 border-purple-500/50 font-medium'
                : 'bg-[#222] text-gray-400 border-[#333] hover:text-gray-200'"
            >
              {{ subjectiveInput.soreMuscles.includes(m) ? '✓ ' : '+ ' }}{{ m }}
            </button>
          </div>
        </div>
      </div>

      <div class="mt-5 pt-4 border-t border-[#2a2a2e] flex justify-end">
        <button
          @click="fetchAdvice(true); showInputForm = false"
          class="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-medium rounded-lg transition-colors shadow-md"
        >
          Apply & Run Gemini Analysis
        </button>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="bg-[#18181b] border border-[#2a2a2e] rounded-2xl p-16 text-center">
      <Sparkles :size="32" class="animate-pulse text-purple-400 mx-auto mb-3" />
      <p class="text-white font-medium text-sm">Evaluating 14-day training load & fatigue biomarkers…</p>
      <p class="text-gray-500 text-xs mt-1">Integrating Gemini Sports Science Engine</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-8 text-center">
      <AlertTriangle :size="32" class="text-rose-400 mx-auto mb-2" />
      <p class="text-rose-300 font-medium text-sm">{{ error }}</p>
      <button @click="fetchAdvice()" class="mt-4 px-4 py-2 bg-rose-600/30 hover:bg-rose-600/50 text-white text-xs rounded-lg transition-colors">
        Retry
      </button>
    </div>

    <!-- Main AI Results Layout -->
    <div v-else-if="advice" class="space-y-6">
      <!-- Top Row: Score + Status Banner -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Readiness Gauge Card -->
        <div class="bg-[#18181b] border border-[#2a2a2e] rounded-2xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div class="absolute top-3 left-4 text-[11px] text-gray-500 font-mono flex items-center gap-1">
            <HeartPulse :size="13" class="text-purple-400" /> READINESS INDEX
          </div>
          
          <div class="relative w-36 h-36 my-4 flex items-center justify-center">
            <!-- Circular SVG meter -->
            <svg class="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="#27272a" stroke-width="8" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke-width="8"
                stroke-linecap="round"
                class="transition-all duration-1000 ease-out"
                :class="scoreColor.stroke"
                :stroke-dasharray="264"
                :stroke-dashoffset="264 - (264 * (advice.recoveryScore || 0)) / 100"
              />
            </svg>
            <div class="absolute flex flex-col items-center justify-center">
              <span class="text-3xl font-extrabold font-mono" :class="scoreColor.text">{{ advice.recoveryScore }}</span>
              <span class="text-[10px] text-gray-400 font-semibold tracking-wider">/ 100</span>
            </div>
          </div>

          <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold" :class="[scoreColor.bg, scoreColor.text, scoreColor.border, 'border']">
            <span>{{ advice.readinessStatus }}</span>
            <span class="text-gray-400">·</span>
            <span>{{ advice.fatigueRiskLevel }} Fatigue</span>
          </div>
        </div>

        <!-- Weekly Load & Context Card -->
        <div class="lg:col-span-2 bg-[#18181b] border border-[#2a2a2e] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-white font-semibold text-sm flex items-center gap-2">
                <Flame :size="16" class="text-amber-400" /> Training Volume & Biomechanical Assessment
              </h3>
              <span class="text-[10px] px-2 py-0.5 rounded bg-[#27272a] text-gray-400 font-mono">
                {{ advice.engine }}
              </span>
            </div>
            <p class="text-gray-300 text-sm leading-relaxed mb-4">
              {{ advice.weeklyLoadSummary }}
            </p>
          </div>

          <!-- Strain Areas -->
          <div>
            <p class="text-gray-400 text-xs font-medium mb-2">Elevated Musculoskeletal Strain Risk Areas:</p>
            <div class="flex flex-wrap gap-2">
              <span
                v-for="area in advice.strainAreas"
                :key="area"
                class="text-xs px-3 py-1 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/20 font-medium flex items-center gap-1.5"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                {{ area }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Mid Row: Next Recommended Workout + Tactical Combat Advice -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Next Workout Prescription -->
        <div class="bg-[#18181b] border border-[#2a2a2e] rounded-2xl p-6 relative overflow-hidden">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-white font-semibold text-sm flex items-center gap-2">
              <Dumbbell :size="17" class="text-blue-400" /> Prescribed Next Session
            </h3>
            <span class="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300 font-semibold border border-blue-500/30">
              {{ advice.recommendedNextWorkout?.intensity }}
            </span>
          </div>

          <div class="bg-[#202024] rounded-xl p-4 border border-[#2e2e34] mb-4">
            <div class="flex items-center justify-between mb-1">
              <span class="text-white font-bold text-base">{{ advice.recommendedNextWorkout?.sport }}</span>
              <span class="text-xs text-blue-400 font-medium">{{ advice.recommendedNextWorkout?.type }}</span>
            </div>
            <p class="text-gray-300 text-xs mt-1.5 leading-relaxed">
              <strong>Focus:</strong> {{ advice.recommendedNextWorkout?.focus }}
            </p>
          </div>

          <p class="text-gray-400 text-xs leading-relaxed">
            <span class="text-amber-400 font-semibold">Cautionary Guidance:</span>
            {{ advice.recommendedNextWorkout?.notes }}
          </p>
        </div>

        <!-- Combat Discipline Advice -->
        <div class="bg-[#18181b] border border-[#2a2a2e] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 class="text-white font-semibold text-sm mb-3 flex items-center gap-2">
              <Zap :size="17" class="text-purple-400" /> Martial Arts Tactical Recovery Insight
            </h3>
            <p class="text-gray-300 text-sm leading-relaxed bg-[#202024] p-4 rounded-xl border border-[#2e2e34]">
              {{ advice.sportsSpecificAdvice }}
            </p>
          </div>

          <!-- Mindset Quote -->
          <div class="mt-4 pt-3 border-t border-[#2a2a2e] flex items-center gap-3 text-xs text-gray-400 italic">
            <Sparkles :size="14" class="text-purple-400 shrink-0" />
            <span>"{{ advice.motivationalTip }}"</span>
          </div>
        </div>
      </div>

      <!-- Bottom Row: Actionable Recovery Checklist -->
      <div class="bg-[#18181b] border border-[#2a2a2e] rounded-2xl p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-white font-semibold text-sm flex items-center gap-2">
            <CheckCircle2 :size="17" class="text-emerald-400" /> Personalized Recovery Protocol Checklist
          </h3>
          <span class="text-xs text-gray-400">
            {{ completedProtocols.size }} of {{ advice.recoveryProtocols?.length || 0 }} completed
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div
            v-for="(protocol, idx) in advice.recoveryProtocols"
            :key="idx"
            @click="toggleProtocol(idx)"
            class="flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all select-none"
            :class="completedProtocols.has(idx)
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 line-through opacity-75'
              : 'bg-[#202024] border-[#2e2e34] text-gray-300 hover:border-gray-500'"
          >
            <div
              class="w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors"
              :class="completedProtocols.has(idx)
                ? 'bg-emerald-500 border-emerald-400 text-black'
                : 'border-gray-500 bg-[#27272a]'"
            >
              <CheckCircle2 v-if="completedProtocols.has(idx)" :size="14" />
            </div>
            <span class="text-xs leading-relaxed font-medium">{{ protocol }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
