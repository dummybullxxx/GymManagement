<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { ScanLine, UserCheck, ShieldCheck, ShieldAlert, CheckCircle2, AlertCircle, Volume2 } from 'lucide-vue-next'
import api from '../../api/index.js'

const classes = ref([])
const selectedClass = ref('')
const recentCheckins = ref([])
const scanStatus = ref({ type: '', message: '', verificationType: '', ageSeconds: null })
const manualUserId = ref('')
const manualSaving = ref(false)
const scannerStarted = ref(false)
const isCooldown = ref(false)
let scanner = null

// Audio feedback using Web Audio API (zero audio files needed, works offline)
function playBeep(type = 'success') {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return
    const ctx = new AudioContext()

    if (type === 'success') {
      // Pleasant double-chime (880Hz -> 1320Hz)
      const osc1 = ctx.createOscillator()
      const gain1 = ctx.createGain()
      osc1.type = 'sine'
      osc1.frequency.setValueAtTime(880, ctx.currentTime)
      osc1.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.15)
      gain1.gain.setValueAtTime(0.15, ctx.currentTime)
      gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25)
      osc1.connect(gain1)
      gain1.connect(ctx.destination)
      osc1.start()
      osc1.stop(ctx.currentTime + 0.25)
    } else {
      // Alert low buzz (220Hz -> 150Hz)
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(220, ctx.currentTime)
      osc.frequency.linearRampToValueAtTime(150, ctx.currentTime + 0.3)
      gain.gain.setValueAtTime(0.2, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.35)
    }
  } catch (err) {
    // Ignore audio errors if blocked by browser policy
  }
}

onMounted(async () => {
  try {
    const { data } = await api.get('/classes')
    classes.value = data.classes
  } catch (err) {
    console.error('Failed to load classes', err)
  }
})

async function startScanner() {
  if (scannerStarted.value) return
  scannerStarted.value = true
  const { Html5QrcodeScanner } = await import('html5-qrcode')
  scanner = new Html5QrcodeScanner('qr-reader', {
    fps: 12,
    qrbox: (viewfinderWidth, viewfinderHeight) => {
      const minEdge = Math.min(viewfinderWidth, viewfinderHeight)
      const size = Math.max(180, Math.min(250, Math.floor(minEdge * 0.75)))
      return { width: size, height: size }
    },
    rememberLastUsedCamera: true,
    videoConstraints: {
      facingMode: { ideal: 'environment' },
    },
  })
  scanner.render(onScanSuccess, () => {})
}

async function onScanSuccess(qrToken) {
  if (isCooldown.value) return
  isCooldown.value = true

  scanStatus.value = { type: 'loading', message: 'Validating cryptographic token…' }

  try {
    const { data } = await api.post('/attendance/qr-checkin', {
      qrToken,
      classId: selectedClass.value || undefined,
    })

    playBeep('success')

    scanStatus.value = {
      type: 'success',
      message: data.message,
      verificationType: data.verificationType,
      ageSeconds: data.tokenAgeSeconds,
    }

    recentCheckins.value.unshift({
      ...data.attendance,
      verificationType: data.verificationType,
      tokenAgeSeconds: data.tokenAgeSeconds,
    })
    if (recentCheckins.value.length > 10) recentCheckins.value.pop()
  } catch (e) {
    playBeep('error')
    scanStatus.value = {
      type: 'error',
      message: e.response?.data?.message ?? 'Check-in failed',
      verificationType: '',
    }
  } finally {
    // 2-second debounce cooldown to prevent rapid multi-scans
    setTimeout(() => {
      isCooldown.value = false
    }, 2000)
  }
}

async function manualCheckin() {
  if (!manualUserId.value) return
  manualSaving.value = true
  scanStatus.value = { type: '', message: '' }
  try {
    const { data } = await api.post('/attendance/manual-checkin', {
      userId: manualUserId.value,
      classId: selectedClass.value || undefined,
    })
    playBeep('success')
    scanStatus.value = { type: 'success', message: `${data.attendance.user?.name ?? 'Athlete'} checked in manually` }
    recentCheckins.value.unshift({
      ...data.attendance,
      verificationType: 'manual',
    })
    manualUserId.value = ''
  } catch (e) {
    playBeep('error')
    scanStatus.value = { type: 'error', message: e.response?.data?.message ?? 'Check-in failed' }
  } finally {
    manualSaving.value = false
  }
}

const formatTime = (d) => d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''

onUnmounted(() => {
  try {
    scanner?.clear()
  } catch {}
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-white text-xl font-semibold">Athlete Check-in Station</h2>
        <p class="text-gray-400 text-sm mt-0.5">Supports Anti-Fraud TOTP rotating QR and manual verification</p>
      </div>
      <div class="hidden sm:flex items-center gap-1.5 text-xs text-gray-400 bg-[#1e1e1e] border border-[#2e2e2e] px-3 py-1.5 rounded-lg">
        <Volume2 :size="14" class="text-blue-400" /> Audio chime enabled
      </div>
    </div>

    <!-- Class selector -->
    <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5">
      <label class="block text-gray-400 text-xs uppercase tracking-wide mb-2 font-medium">Select Class (optional)</label>
      <select v-model="selectedClass" class="w-full bg-[#222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500">
        <option value="">General check-in (Open Gym / Facility)</option>
        <option v-for="cls in classes" :key="cls._id" :value="cls._id">{{ cls.name }} — {{ cls.sport }}</option>
      </select>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <!-- QR Scanner -->
      <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5 flex flex-col">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-white font-semibold flex items-center gap-2">
            <ScanLine :size="18" class="text-blue-400" /> QR Optical Scanner
          </h3>
          <span class="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
            <ShieldCheck :size="12" /> TOTP Guard Active
          </span>
        </div>

        <div v-if="!scannerStarted" class="text-center py-12 flex-1 flex flex-col items-center justify-center border-2 border-dashed border-[#2a2a2a] rounded-xl">
          <ScanLine :size="36" class="text-gray-500 mb-3" />
          <p class="text-gray-300 text-sm mb-4">Camera scanner is currently standby</p>
          <button @click="startScanner" class="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2.5 rounded-lg text-sm transition-colors shadow-sm">
            Launch QR Camera Scanner
          </button>
        </div>

        <div id="qr-reader" class="rounded-lg overflow-hidden bg-black"></div>

        <!-- Scan feedback alert box -->
        <div
          v-if="scanStatus.message"
          class="mt-4 rounded-xl p-4 text-sm transition-all flex items-start gap-3 border"
          :class="{
            'bg-emerald-500/10 text-emerald-300 border-emerald-500/30': scanStatus.type === 'success',
            'bg-rose-500/10 text-rose-300 border-rose-500/30': scanStatus.type === 'error',
            'bg-blue-500/10 text-blue-300 border-blue-500/30': scanStatus.type === 'loading',
          }"
        >
          <div class="shrink-0 mt-0.5">
            <CheckCircle2 v-if="scanStatus.type === 'success'" :size="18" class="text-emerald-400" />
            <AlertCircle v-else-if="scanStatus.type === 'error'" :size="18" class="text-rose-400" />
            <ScanLine v-else :size="18" class="text-blue-400 animate-pulse" />
          </div>
          <div class="flex-1">
            <p class="font-medium">{{ scanStatus.message }}</p>
            <div v-if="scanStatus.verificationType === 'dynamic_totp'" class="mt-1 flex items-center gap-2 text-xs text-emerald-400/90 font-mono">
              <span class="inline-flex items-center gap-1 bg-emerald-500/20 px-2 py-0.5 rounded">
                <ShieldCheck :size="11" /> Anti-Fraud TOTP Verified
              </span>
              <span v-if="scanStatus.ageSeconds !== null">Token Age: {{ scanStatus.ageSeconds }}s</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Manual Check-in + Recent -->
      <div class="space-y-4">
        <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5">
          <h3 class="text-white font-semibold mb-4 flex items-center gap-2">
            <UserCheck :size="18" class="text-blue-400" /> Manual ID Check-in
          </h3>
          <label class="block text-gray-400 text-xs uppercase tracking-wide mb-1.5 font-medium">Athlete User ID</label>
          <div class="flex gap-2">
            <input
              v-model="manualUserId"
              placeholder="Paste athlete ObjectId…"
              class="flex-1 bg-[#222] border border-[#333] text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-blue-500 font-mono"
            />
            <button
              @click="manualCheckin"
              :disabled="!manualUserId || manualSaving"
              class="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium px-5 py-2.5 rounded-lg text-sm transition-colors shrink-0"
            >
              {{ manualSaving ? 'Verifying…' : 'Check In' }}
            </button>
          </div>
        </div>

        <div class="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-5">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-white font-semibold">Recent Check-ins</h3>
            <span class="text-xs text-gray-500">{{ recentCheckins.length }} recorded</span>
          </div>
          
          <div class="space-y-2.5">
            <div
              v-for="r in recentCheckins"
              :key="r._id"
              class="flex items-center justify-between py-2 px-3 bg-[#202020] rounded-lg border border-[#2a2a2a]"
            >
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-8 h-8 rounded-full bg-emerald-600/20 flex items-center justify-center text-emerald-400 text-xs font-bold shrink-0">
                  {{ r.user?.name?.[0]?.toUpperCase() || 'A' }}
                </div>
                <div class="min-w-0">
                  <p class="text-white text-sm font-medium truncate">{{ r.user?.name || 'Athlete' }}</p>
                  <div class="flex items-center gap-1.5 mt-0.5">
                    <span
                      v-if="r.verificationType === 'dynamic_totp'"
                      class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-medium inline-flex items-center gap-0.5"
                    >
                      <ShieldCheck :size="9" /> Anti-Fraud TOTP
                    </span>
                    <span
                      v-else-if="r.verificationType === 'manual'"
                      class="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-medium"
                    >
                      Manual
                    </span>
                    <span
                      v-else
                      class="text-[10px] px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-300 font-medium"
                    >
                      Static QR
                    </span>
                  </div>
                </div>
              </div>
              <p class="text-gray-400 text-xs font-mono shrink-0">{{ formatTime(r.checkInTime) }}</p>
            </div>
            
            <div v-if="!recentCheckins.length" class="text-gray-500 text-sm py-6 text-center">
              No check-ins recorded in this session yet
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
