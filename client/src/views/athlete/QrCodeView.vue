<script setup>
import { ref, onMounted, onUnmounted, nextTick, computed } from 'vue'
import { Download, RefreshCw, ShieldCheck, ShieldAlert, Clock, Sparkles } from 'lucide-vue-next'
import api from '../../api/index.js'

const qrData = ref(null)
const loading = ref(true)
const refreshing = ref(false)
const error = ref('')
const canvasRef = ref(null)

// Anti-fraud dynamic rotation state
const mode = ref('dynamic') // 'dynamic' | 'static'
const countdown = ref(30)
const totalDuration = ref(30)
let timerId = null

const progressPercent = computed(() => {
  return Math.max(0, Math.min(100, (countdown.value / totalDuration.value) * 100))
})

const timerColor = computed(() => {
  if (countdown.value > 10) return 'text-emerald-400 stroke-emerald-400'
  if (countdown.value > 5) return 'text-amber-400 stroke-amber-400'
  return 'text-rose-400 stroke-rose-400 animate-pulse'
})

async function fetchToken(isManual = false) {
  if (isManual) refreshing.value = true
  error.value = ''

  try {
    const endpoint = mode.value === 'dynamic' ? '/users/me/dynamic-qr' : '/users/me/qr'
    const { data } = await api.get(endpoint)
    qrData.value = data

    if (mode.value === 'dynamic') {
      countdown.value = data.expiresIn || 30
      totalDuration.value = data.expiresIn || 30
    }

    await nextTick()
    if (qrData.value?.qrToken) {
      await generateQr(qrData.value.qrToken)
    }
  } catch (e) {
    error.value = e.response?.data?.message || 'Failed to load QR code'
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

async function generateQr(token) {
  if (!canvasRef.value) return
  const QRCode = (await import('qrcode')).default
  await QRCode.toCanvas(canvasRef.value, token, {
    width: 260,
    margin: 2,
    color: {
      dark: mode.value === 'dynamic' ? '#0f172a' : '#000000',
      light: '#ffffff'
    },
    errorCorrectionLevel: 'M',
  })
}

function startTimer() {
  stopTimer()
  if (mode.value !== 'dynamic') return

  timerId = setInterval(() => {
    if (countdown.value > 1) {
      countdown.value -= 1
    } else {
      // Time is up -> fetch fresh dynamic token
      fetchToken(false)
    }
  }, 1000)
}

function stopTimer() {
  if (timerId) {
    clearInterval(timerId)
    timerId = null
  }
}

function setMode(newMode) {
  if (mode.value === newMode) return
  mode.value = newMode
  stopTimer()
  loading.value = true
  fetchToken().then(() => {
    if (mode.value === 'dynamic') startTimer()
  })
}

function download() {
  const canvas = canvasRef.value
  if (!canvas) return
  const link = document.createElement('a')
  link.download = `${qrData.value?.name || 'athlete'}-${mode.value}-qr.png`
  link.href = canvas.toDataURL()
  link.click()
}

onMounted(async () => {
  await fetchToken()
  startTimer()
})

onUnmounted(() => {
  stopTimer()
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-white text-xl font-semibold flex items-center gap-2">
          <span>My Check-in Pass</span>
          <span
            v-if="mode === 'dynamic'"
            class="text-xs px-2.5 py-0.5 rounded-full font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1"
          >
            <ShieldCheck :size="13" /> Anti-Fraud TOTP
          </span>
          <span
            v-else
            class="text-xs px-2.5 py-0.5 rounded-full font-medium bg-yellow-500/15 text-yellow-400 border border-yellow-500/30 flex items-center gap-1"
          >
            <ShieldAlert :size="13" /> Static Card
          </span>
        </h2>
        <p class="text-gray-400 text-sm mt-0.5">Show this live QR to your coach or front-desk scanner</p>
      </div>

      <!-- Mode switcher pill -->
      <div class="flex bg-[#1e1e1e] border border-[#2e2e2e] rounded-xl p-1 shrink-0 self-start sm:self-auto">
        <button
          @click="setMode('dynamic')"
          :class="mode === 'dynamic' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-400 hover:text-white'"
          class="px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5"
        >
          <ShieldCheck :size="14" /> Anti-Fraud TOTP
        </button>
        <button
          @click="setMode('static')"
          :class="mode === 'static' ? 'bg-[#2a2a2a] text-white shadow-sm' : 'text-gray-400 hover:text-white'"
          class="px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5"
        >
          Legacy Static
        </button>
      </div>
    </div>

    <!-- Main Card -->
    <div class="flex justify-center">
      <div class="bg-[#18181b] border border-[#2a2a2e] rounded-2xl p-6 sm:p-8 text-center max-w-md w-full shadow-2xl relative overflow-hidden">
        <!-- Top decorative banner -->
        <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500"></div>

        <div v-if="loading" class="py-20 text-gray-500 text-sm flex flex-col items-center gap-3">
          <RefreshCw :size="24" class="animate-spin text-blue-500" />
          <span>Generating cryptographically signed QR…</span>
        </div>

        <div v-else-if="error" class="py-16 text-rose-400 text-sm bg-rose-500/10 rounded-xl p-4 border border-rose-500/20">
          <p class="font-medium mb-1">Failed to load QR code</p>
          <p class="text-xs text-rose-300 mb-4">{{ error }}</p>
          <button @click="fetchToken(true)" class="px-3 py-1.5 bg-rose-600/30 hover:bg-rose-600/50 text-white text-xs rounded-lg transition-colors">
            Try Again
          </button>
        </div>

        <div v-else>
          <!-- Dynamic rotating countdown indicator -->
          <div v-if="mode === 'dynamic'" class="mb-4 inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-xs">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span class="text-emerald-300 font-medium">Live Anti-Screenshot Protection</span>
          </div>

          <!-- QR canvas wrapper -->
          <div class="relative bg-white rounded-2xl p-4 inline-block shadow-inner mb-4 transition-all duration-300">
            <canvas ref="canvasRef"></canvas>
            
            <div v-if="refreshing" class="absolute inset-0 bg-white/80 backdrop-blur-[1px] flex items-center justify-center rounded-2xl">
              <RefreshCw :size="28" class="animate-spin text-blue-600" />
            </div>
          </div>

          <!-- Dynamic rotation countdown bar -->
          <div v-if="mode === 'dynamic'" class="max-w-xs mx-auto mb-4">
            <div class="flex items-center justify-between text-xs mb-1.5">
              <span class="text-gray-400 flex items-center gap-1">
                <Clock :size="13" /> Auto-rotates in
              </span>
              <span class="font-mono font-bold" :class="timerColor">{{ countdown }}s</span>
            </div>
            <div class="w-full bg-[#27272a] h-1.5 rounded-full overflow-hidden">
              <div
                class="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-1000 ease-linear"
                :style="{ width: `${progressPercent}%` }"
              ></div>
            </div>
          </div>

          <p class="text-white font-semibold text-lg">{{ qrData?.name }}</p>
          <p class="text-gray-500 text-xs font-mono mb-6 break-all px-2 mt-1">
            {{ mode === 'dynamic' ? 'Dynamic TOTP Signature: ' : 'Token ID: ' }}
            <span class="text-gray-400">{{ qrData?.qrToken?.slice(0, 20) }}…</span>
          </p>

          <div class="flex gap-3 justify-center">
            <button
              @click="fetchToken(true)"
              :disabled="refreshing"
              class="flex items-center gap-2 px-4 py-2 bg-[#27272a] hover:bg-[#323238] border border-[#3f3f46] text-gray-200 hover:text-white text-xs font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              <RefreshCw :size="14" :class="{ 'animate-spin': refreshing }" /> Rotate Now
            </button>
            <button
              @click="download"
              class="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors shadow-sm"
            >
              <Download :size="14" /> Save Pass
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Security & Academic explanation banner -->
    <div class="max-w-md mx-auto grid grid-cols-1 gap-4">
      <div class="bg-[#18181b] border border-[#2a2a2e] rounded-xl p-5">
        <h3 class="text-white font-semibold text-sm mb-3 flex items-center gap-2">
          <ShieldCheck class="text-emerald-400" :size="16" /> Anti-Fraud Security Guarantee
        </h3>
        <ul class="space-y-2.5 text-gray-400 text-xs leading-relaxed">
          <li class="flex items-start gap-2">
            <span class="text-emerald-400 font-bold shrink-0">✓</span>
            <span><strong>Anti-Screenshot Replay:</strong> Code expires in 60s. Any screenshot sent to a non-member will fail verification at the scanner.</span>
          </li>
          <li class="flex items-start gap-2">
            <span class="text-emerald-400 font-bold shrink-0">✓</span>
            <span><strong>HMAC-SHA256 Cryptographic Signature:</strong> Embedded server signature ensures the token payload cannot be forged or altered.</span>
          </li>
          <li class="flex items-start gap-2">
            <span class="text-emerald-400 font-bold shrink-0">✓</span>
            <span><strong>Live Synchronization:</strong> Seamless auto-refresh guarantees zero friction when standing in front of the coach.</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
