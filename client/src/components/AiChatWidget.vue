<script setup>
import { ref, computed, nextTick, watch, onMounted } from 'vue'
import {
  Sparkles, X, Send, Bot, MessageSquare, Trash2,
  ChevronDown, Minimize2, CornerDownLeft, Shield, Dumbbell, User,
  Key, CheckCircle2, AlertCircle, RefreshCw
} from 'lucide-vue-next'
import api from '../api/index.js'
import { useAuthStore } from '../stores/auth.js'

const auth = useAuthStore()

const isOpen = ref(false)
const inputMessage = ref('')
const loading = ref(false)
const messagesContainer = ref(null)

// API Key Management state
const aiStatus = ref({ configured: false, keyMasked: null, model: 'gemini-3.8-flash' })
const showKeyModal = ref(false)
const keyInput = ref('')
const savingKey = ref(false)
const keyFeedback = ref({ type: '', message: '' })

// Initial welcome message
const messages = ref([
  {
    role: 'model',
    text: `Hello ${auth.user?.name || 'there'}! I am your **FightHub & Combat Academy AI Assistant**, powered by **Gemini AI**.\n\nHow can I help you today with your training, drills, recovery, or gym operations?`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  },
])

// Role-specific starter questions (including live MongoDB RAG queries)
const quickPrompts = computed(() => {
  const role = auth.role || 'athlete'
  if (role === 'admin') {
    return [
      '📊 Báo cáo tổng quan số lượng hội viên, gói tập & điểm danh hôm nay',
      '📅 Lịch các lớp học đang hoạt động tại học viện',
      '📈 Chiến lược giữ chân hội viên trong tháng thứ 2',
    ]
  }
  if (role === 'coach') {
    return [
      '📋 Danh sách võ sinh đang hoạt động và cấp đai hiện tại',
      '📅 Lịch các lớp học và học viên đã đặt lịch (booking)',
      '⏱️ Thiết kế giáo án 60 phút lớp BJJ / Muay Thai',
    ]
  }
  return [
    '📊 Thống kê số buổi điểm danh và hạn thẻ tập của tôi',
    '🥋 Xem hồ sơ Passport và nhận xét gần nhất từ HLV của tôi',
    '📅 Lịch các lớp học đang mở tại phòng tập tuần này',
  ]
})

const roleBadge = computed(() => {
  if (auth.role === 'admin') return { label: 'Admin Operations AI', color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' }
  if (auth.role === 'coach') return { label: 'Coaching AI', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' }
  return { label: 'Combat Athlete Advisor', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' }
})

async function fetchStatus() {
  if (!auth.isAuthenticated) return
  try {
    const { data } = await api.get('/ai/status')
    aiStatus.value = data
  } catch (err) {
    // Silently ignore if offline
  }
}

async function saveKey() {
  if (!keyInput.value.trim()) return
  savingKey.value = true
  keyFeedback.value = { type: 'loading', message: 'Testing connection to Google Gemini API…' }

  try {
    const { data } = await api.post('/ai/configure-key', {
      apiKey: keyInput.value.trim(),
    })
    keyFeedback.value = { type: 'success', message: data.message || 'Connected to Gemini Cloud AI successfully!' }
    await fetchStatus()
    setTimeout(() => {
      showKeyModal.value = false
      keyInput.value = ''
      keyFeedback.value = { type: '', message: '' }
    }, 1500)
  } catch (err) {
    keyFeedback.value = {
      type: 'error',
      message: err.response?.data?.message || 'Failed to verify API key with Google.',
    }
  } finally {
    savingKey.value = false
  }
}

// Safe markdown parser for formatting bold, lists, and line breaks
function formatMarkdown(text) {
  if (!text) return ''
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^- (.*)$/gm, '<li class="ml-4 list-disc">$1</li>')
    .replace(/^(\d+)\. (.*)$/gm, '<li class="ml-4 list-decimal">$2</li>')
    .replace(/\n\n/g, '<div class="h-2"></div>')
    .replace(/\n/g, '<br/>')
}

async function scrollToBottom() {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

async function sendMessage(textToSend) {
  const query = (textToSend || inputMessage.value || '').trim()
  if (!query || loading.value) return

  messages.value.push({
    role: 'user',
    text: query,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  })

  inputMessage.value = ''
  loading.value = true
  scrollToBottom()

  try {
    const historyPayload = messages.value
      .slice(0, -1)
      .filter((m) => m.text)
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text,
      }))

    const { data } = await api.post('/ai/chat', {
      message: query,
      history: historyPayload,
    })

    messages.value.push({
      role: 'model',
      text: data.answer || 'I am currently unable to generate a response. Please try again.',
      engine: data.engine,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    })
  } catch (err) {
    messages.value.push({
      role: 'model',
      text: `⚠️ **Error:** ${err.response?.data?.message || 'Could not reach AI service.'}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    })
  } finally {
    loading.value = false
    scrollToBottom()
  }
}

function clearChat() {
  messages.value = [
    {
      role: 'model',
      text: `Chat cleared. Ask me any question about your training, drills, or gym operations!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]
}

watch(isOpen, (val) => {
  if (val) {
    fetchStatus()
    scrollToBottom()
  }
})

onMounted(fetchStatus)
</script>

<template>
  <!-- Floating Widget Container (positioned above Mobile Bottom Nav on < lg screens) -->
  <div class="fixed bottom-20 lg:bottom-5 right-3 sm:right-5 z-50 print:hidden font-sans">
    <!-- 1. Floating Trigger Button (when closed) -->
    <button
      v-if="!isOpen"
      @click="isOpen = true"
      class="group flex items-center gap-2 sm:gap-2.5 px-3.5 sm:px-4 py-2.5 sm:py-3 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-full shadow-2xl transition-all duration-300 hover:scale-105 border border-purple-400/40"
    >
      <div class="relative">
        <Sparkles :size="18" class="animate-pulse" />
        <span
          class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border border-black"
          :class="aiStatus.configured ? 'bg-emerald-400' : 'bg-amber-400'"
        ></span>
      </div>
      <span class="text-xs font-semibold tracking-wide">Ask Gemini AI</span>
    </button>

    <!-- 2. Expanded Chat Window (when open) -->
    <div
      v-else
      class="w-[calc(100vw-1.5rem)] sm:w-[430px] h-[calc(100dvh-6.5rem)] sm:h-[600px] max-h-[82dvh] bg-[#141418] border border-[#2a2a32] rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200"
    >
      <!-- Chat Header -->
      <div class="px-5 py-3.5 bg-[#18181f] border-b border-[#282830] flex items-center justify-between shrink-0">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center text-white shadow-md">
            <Sparkles :size="18" />
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h3 class="text-white font-bold text-sm">Gemini AI Coach</h3>
              <!-- Status Pill (Clickable to configure API key) -->
              <button
                @click="showKeyModal = !showKeyModal"
                class="text-[10px] px-2 py-0.5 rounded-full border font-medium flex items-center gap-1 transition-all"
                :class="aiStatus.configured
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25 animate-pulse'"
                title="Click to check or update Gemini API Key"
              >
                <span class="w-1.5 h-1.5 rounded-full" :class="aiStatus.configured ? 'bg-emerald-400' : 'bg-amber-400'"></span>
                <span>{{ aiStatus.configured ? 'Cloud Live' : 'Connect Key' }}</span>
              </button>
            </div>
            <p class="text-gray-400 text-[11px]">{{ roleBadge.label }}</p>
          </div>
        </div>

        <div class="flex items-center gap-1 text-gray-400">
          <button
            @click="showKeyModal = !showKeyModal"
            title="Configure Gemini API Key"
            class="p-1.5 hover:text-white hover:bg-[#25252c] rounded-lg transition-colors text-xs"
            :class="{ 'text-purple-400': showKeyModal }"
          >
            <Key :size="15" />
          </button>
          <button
            @click="clearChat"
            title="Clear Chat History"
            class="p-1.5 hover:text-white hover:bg-[#25252c] rounded-lg transition-colors text-xs"
          >
            <Trash2 :size="15" />
          </button>
          <button
            @click="isOpen = false"
            title="Minimize"
            class="p-1.5 hover:text-white hover:bg-[#25252c] rounded-lg transition-colors"
          >
            <X :size="17" />
          </button>
        </div>
      </div>

      <!-- Quick Key Config Dropdown / Popover -->
      <div v-if="showKeyModal" class="bg-[#1c1c24] border-b border-[#2e2e3a] p-4 text-xs animate-in slide-in-from-top-2">
        <div class="flex items-center justify-between mb-2">
          <span class="text-white font-semibold flex items-center gap-1.5">
            <Key :size="13" class="text-purple-400" /> Google Gemini API Key
          </span>
          <span class="text-[10px] text-gray-400">Model: {{ aiStatus.model }}</span>
        </div>

        <p class="text-gray-400 text-[11px] mb-2.5">
          Paste your key from <a href="https://aistudio.google.com/app/apikey" target="_blank" class="text-blue-400 underline">Google AI Studio</a> to enable live Cloud AI:
        </p>

        <div class="flex gap-2">
          <input
            v-model="keyInput"
            type="password"
            placeholder="AIzaSy..."
            class="flex-1 bg-[#141418] border border-[#333] text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-purple-500 font-mono"
          />
          <button
            @click="saveKey"
            :disabled="!keyInput.trim() || savingKey"
            class="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg text-xs font-medium transition-colors shrink-0 flex items-center gap-1"
          >
            <RefreshCw v-if="savingKey" :size="12" class="animate-spin" />
            <span>{{ savingKey ? 'Testing...' : 'Connect' }}</span>
          </button>
        </div>

        <div v-if="keyFeedback.message" class="mt-2 text-[11px] flex items-center gap-1.5"
          :class="keyFeedback.type === 'success' ? 'text-emerald-400' : (keyFeedback.type === 'loading' ? 'text-blue-400' : 'text-rose-400')">
          <CheckCircle2 v-if="keyFeedback.type === 'success'" :size="13" />
          <AlertCircle v-else-if="keyFeedback.type === 'error'" :size="13" />
          <span>{{ keyFeedback.message }}</span>
        </div>

        <div v-if="aiStatus.keyMasked" class="mt-2 text-[10px] text-gray-500 font-mono">
          Current Active Key: {{ aiStatus.keyMasked }}
        </div>
      </div>

      <!-- Messages Stream -->
      <div ref="messagesContainer" class="flex-1 overflow-y-auto p-4 space-y-4">
        <!-- Message bubbles -->
        <div
          v-for="(msg, idx) in messages"
          :key="idx"
          class="flex gap-2.5 items-start"
          :class="msg.role === 'user' ? 'justify-end' : 'justify-start'"
        >
          <!-- Model Avatar -->
          <div
            v-if="msg.role === 'model'"
            class="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center text-white shrink-0 mt-0.5 text-xs shadow-sm"
          >
            <Sparkles :size="13" />
          </div>

          <!-- Message Body -->
          <div
            class="max-w-[84%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed"
            :class="msg.role === 'user'
              ? 'bg-blue-600 text-white rounded-br-xs shadow-sm'
              : 'bg-[#1f1f26] border border-[#2e2e38] text-gray-200 rounded-bl-xs'"
          >
            <!-- Formatted Markdown content -->
            <div v-html="formatMarkdown(msg.text)" class="prose-sm"></div>

            <!-- Footer: Timestamp & Engine -->
            <div class="mt-1.5 flex items-center justify-between text-[10px]" :class="msg.role === 'user' ? 'text-blue-200' : 'text-gray-500'">
              <span v-if="msg.engine" class="italic">{{ msg.engine }}</span>
              <span class="ml-auto font-mono">{{ msg.timestamp }}</span>
            </div>
          </div>
        </div>

        <!-- Thinking animation bubble -->
        <div v-if="loading" class="flex gap-2.5 items-start justify-start">
          <div class="w-7 h-7 rounded-lg bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-400 shrink-0 mt-0.5">
            <Sparkles :size="13" class="animate-spin" />
          </div>
          <div class="bg-[#1f1f26] border border-[#2e2e38] rounded-2xl px-4 py-3 rounded-bl-xs flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce"></span>
            <span class="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce [animation-delay:0.15s]"></span>
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.3s]"></span>
            <span class="text-[11px] text-gray-400 ml-2">Consulting Gemini AI…</span>
          </div>
        </div>
      </div>

      <!-- Quick Suggested Prompts (if fewer than 4 messages) -->
      <div v-if="messages.length <= 4 && !loading" class="px-4 py-2 border-t border-[#23232b] bg-[#16161c]">
        <p class="text-[10px] text-gray-400 mb-1.5 font-medium uppercase tracking-wider">Suggested questions:</p>
        <div class="flex flex-col gap-1">
          <button
            v-for="(p, i) in quickPrompts"
            :key="i"
            @click="sendMessage(p)"
            class="text-left text-[11px] text-gray-300 hover:text-white bg-[#1e1e26] hover:bg-[#282834] border border-[#2d2d38] rounded-lg px-2.5 py-1.5 transition-colors truncate"
          >
            {{ p }}
          </button>
        </div>
      </div>

      <!-- Input Bar -->
      <div class="p-3 bg-[#18181f] border-t border-[#282830] shrink-0">
        <form @submit.prevent="sendMessage()" class="flex items-center gap-2">
          <input
            v-model="inputMessage"
            :disabled="loading"
            placeholder="Ask Gemini about training, drills, diet, operations…"
            class="flex-1 bg-[#22222a] border border-[#32323e] focus:border-purple-500 text-white rounded-xl px-3.5 py-2.5 text-xs focus:outline-none transition-colors placeholder:text-gray-500"
          />
          <button
            type="submit"
            :disabled="!inputMessage.trim() || loading"
            class="p-2.5 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-40 text-white rounded-xl transition-all shadow-md shrink-0"
          >
            <Send :size="15" />
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
