<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import {
  Sparkles, Send, Trash2, Bot, User, Dumbbell, Shield,
  Clock, Zap, CheckCircle2, Copy, Flame, MessageSquare,
  Key, AlertCircle, RefreshCw
} from 'lucide-vue-next'
import api from '../api/index.js'
import { useAuthStore } from '../stores/auth.js'

const auth = useAuthStore()

const inputMessage = ref('')
const loading = ref(false)
const copiedIdx = ref(null)
const messagesContainer = ref(null)

// API Key Management state
const aiStatus = ref({ configured: false, keyMasked: null, model: 'gemini-3.8-flash' })
const showKeyModal = ref(false)
const keyInput = ref('')
const savingKey = ref(false)
const keyFeedback = ref({ type: '', message: '' })

const messages = ref([
  {
    role: 'model',
    text: `Welcome to the **GymPro & Combat Academy AI Hub**!\n\nI am connected to **Google Gemini** and configured specifically for our combat sports academy. Whether you are an athlete seeking training tips, a coach designing lesson drills, or an admin managing gym operations, I'm here to provide scientific, tactical answers.\n\nWhat would you like to explore today?`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  },
])

const roleCategories = computed(() => {
  const role = auth.role || 'athlete'
  if (role === 'admin') {
    return [
      {
        title: 'Operations & Churn',
        prompts: [
          'How can we reduce student drop-offs during the second month of membership?',
          'What are the key safety protocols for open mat combat sparring?',
          'Create a 3-tier membership plan structure for striking and grappling gym.',
        ],
      },
      {
        title: 'Facility & Marketing',
        prompts: [
          'Hygiene and ringworm prevention checklist for dojo mats',
          'How to run an in-house amateur tournament to boost community engagement',
        ],
      },
    ]
  }

  if (role === 'coach') {
    return [
      {
        title: 'Curriculum & Drills',
        prompts: [
          'Design a 60-minute BJJ class focusing on guard passing fundamentals',
          'Structure a 5-round Muay Thai pad work combination drill',
          'Safe sparring pairing rules for mixed weight and belt classes',
        ],
      },
      {
        title: 'Athlete Development',
        prompts: [
          'What are the evaluation benchmarks for promoting to BJJ Blue Belt?',
          'How to help a fighter overcome competition anxiety before their debut match',
        ],
      },
    ]
  }

  return [
    {
      title: 'Technique & Tactics',
      prompts: [
        'What are the key biomechanical details to escape side control?',
        'How to properly rotate the hips and pivot the lead foot when throwing a Muay Thai kick?',
        'How to set up a double-leg takedown from an over-under clinch?',
      ],
    },
    {
      title: 'Nutrition & Weight Management',
      prompts: [
        'What should I eat 2 hours before a high-intensity combat session?',
        'Safe weight cutting guidelines for tournament week without losing power',
        'How much protein and electrolytes do combat athletes need daily?',
      ],
    },
  ]
})

async function fetchStatus() {
  try {
    const { data } = await api.get('/ai/status')
    aiStatus.value = data
  } catch (err) {
    // Ignore error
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
      text: data.answer || 'No response generated.',
      engine: data.engine,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    })
  } catch (err) {
    messages.value.push({
      role: 'model',
      text: `⚠️ **Error:** ${err.response?.data?.message || 'Could not connect to Gemini service.'}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    })
  } finally {
    loading.value = false
    scrollToBottom()
  }
}

function copyMessage(text, idx) {
  navigator.clipboard.writeText(text)
  copiedIdx.value = idx
  setTimeout(() => {
    copiedIdx.value = null
  }, 2000)
}

function clearChat() {
  messages.value = [
    {
      role: 'model',
      text: `Chat cleared. Ready for your next inquiry!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]
}

onMounted(() => {
  fetchStatus()
  scrollToBottom()
})
</script>

<template>
  <div class="space-y-4 max-w-5xl mx-auto h-[calc(100vh-7rem)] flex flex-col">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
      <div>
        <h2 class="text-white text-xl font-semibold flex items-center gap-2">
          <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center text-white shadow-sm">
            <Sparkles :size="16" />
          </div>
          <span>Gemini Combat & Operations AI</span>
          <span class="text-xs px-2.5 py-0.5 rounded-full font-medium bg-purple-500/15 text-purple-300 border border-purple-500/30 capitalize">
            {{ auth.role }} mode
          </span>
          <button
            @click="showKeyModal = !showKeyModal"
            class="text-[10px] px-2.5 py-0.5 rounded-full border font-medium flex items-center gap-1.5 transition-all"
            :class="aiStatus.configured
              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25'
              : 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25 animate-pulse'"
            title="Click to check or update Gemini API Key"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="aiStatus.configured ? 'bg-emerald-400' : 'bg-amber-400'"></span>
            <span>{{ aiStatus.configured ? 'Gemini Cloud Live' : 'Offline Mode (Click to Connect Key)' }}</span>
          </button>
        </h2>
        <p class="text-gray-400 text-xs sm:text-sm mt-0.5">Direct intelligent access to Google Gemini trained on combat sports and gym management</p>
      </div>

      <div class="flex items-center gap-2">
        <button
          @click="showKeyModal = !showKeyModal"
          class="px-3 py-1.5 bg-[#1f1f26] hover:bg-[#282834] border border-[#2d2d38] text-gray-300 hover:text-white rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5"
        >
          <Key :size="14" class="text-purple-400" />
          <span>{{ aiStatus.configured ? 'Update Key' : 'Connect API Key' }}</span>
        </button>

        <button
          @click="clearChat"
          class="px-3 py-1.5 bg-[#1f1f26] hover:bg-[#282834] border border-[#2d2d38] text-gray-300 hover:text-white rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5"
        >
          <Trash2 :size="14" /> Clear
        </button>
      </div>
    </div>

    <!-- Quick Key Config Dropdown / Banner -->
    <div v-if="showKeyModal" class="bg-[#1c1c24] border border-purple-500/30 rounded-2xl p-4 sm:p-5 text-xs animate-in slide-in-from-top-2 shadow-xl">
      <div class="flex items-center justify-between mb-2">
        <span class="text-white font-semibold flex items-center gap-2 text-sm">
          <Key :size="16" class="text-purple-400" /> Google Gemini API Connection
        </span>
        <button @click="showKeyModal = false" class="text-gray-400 hover:text-white">
          <Trash2 :size="0" /> Close
        </button>
      </div>

      <p class="text-gray-300 text-xs mb-3">
        Paste your Google Gemini API Key from <a href="https://aistudio.google.com/app/apikey" target="_blank" class="text-blue-400 underline font-semibold">Google AI Studio</a>. The key will be tested and saved automatically:
      </p>

      <div class="flex flex-col sm:flex-row gap-2 max-w-2xl">
        <input
          v-model="keyInput"
          type="password"
          placeholder="Paste API Key (starts with AIzaSy...)"
          class="flex-1 bg-[#141418] border border-[#333] text-white rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-purple-500 font-mono"
        />
        <button
          @click="saveKey"
          :disabled="!keyInput.trim() || savingKey"
          class="px-5 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-md shrink-0"
        >
          <RefreshCw v-if="savingKey" :size="14" class="animate-spin" />
          <span>{{ savingKey ? 'Testing Connection...' : 'Save & Connect to Gemini' }}</span>
        </button>
      </div>

      <div v-if="keyFeedback.message" class="mt-2.5 text-xs flex items-center gap-1.5"
        :class="keyFeedback.type === 'success' ? 'text-emerald-400 font-medium' : (keyFeedback.type === 'loading' ? 'text-blue-400' : 'text-rose-400')">
        <CheckCircle2 v-if="keyFeedback.type === 'success'" :size="14" />
        <AlertCircle v-else-if="keyFeedback.type === 'error'" :size="14" />
        <span>{{ keyFeedback.message }}</span>
      </div>

      <div v-if="aiStatus.keyMasked" class="mt-2 text-gray-500 text-[11px] font-mono">
        Active Key on Server: {{ aiStatus.keyMasked }} (Model: {{ aiStatus.model }})
      </div>
    </div>

    <!-- Main Container -->
    <div class="flex-1 bg-[#141418] border border-[#282830] rounded-2xl flex flex-col overflow-hidden shadow-xl min-h-0">
      <!-- Chat Stream -->
      <div ref="messagesContainer" class="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
        <!-- Topic Suggestions if only greeting present -->
        <div v-if="messages.length <= 1" class="my-4">
          <p class="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-3">Suggested Topics for You:</p>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              v-for="(cat, cIdx) in roleCategories"
              :key="cIdx"
              class="bg-[#1c1c22] border border-[#2e2e36] rounded-xl p-4"
            >
              <h4 class="text-white text-xs font-bold mb-2 text-purple-400">{{ cat.title }}</h4>
              <div class="space-y-1.5">
                <button
                  v-for="(p, pIdx) in cat.prompts"
                  :key="pIdx"
                  @click="sendMessage(p)"
                  class="w-full text-left text-xs text-gray-300 hover:text-white bg-[#22222a] hover:bg-[#2c2c36] p-2.5 rounded-lg border border-[#30303c] transition-all block"
                >
                  "{{ p }}"
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Messages -->
        <div
          v-for="(msg, idx) in messages"
          :key="idx"
          class="flex gap-3 items-start"
          :class="msg.role === 'user' ? 'justify-end' : 'justify-start'"
        >
          <!-- Model Avatar -->
          <div
            v-if="msg.role === 'model'"
            class="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center text-white shrink-0 mt-0.5 shadow-md"
          >
            <Sparkles :size="16" />
          </div>

          <!-- Message Body -->
          <div
            class="max-w-[85%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed shadow-sm relative group"
            :class="msg.role === 'user'
              ? 'bg-blue-600 text-white rounded-br-xs'
              : 'bg-[#1e1e24] border border-[#2d2d36] text-gray-200 rounded-bl-xs'"
          >
            <div v-html="formatMarkdown(msg.text)"></div>

            <!-- Footer: Timestamp & Engine + Copy -->
            <div class="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px]" :class="msg.role === 'user' ? 'text-blue-200' : 'text-gray-500'">
              <span v-if="msg.engine" class="font-mono text-[10px]">{{ msg.engine }}</span>
              <div class="flex items-center gap-2 ml-auto">
                <button
                  v-if="msg.role === 'model'"
                  @click="copyMessage(msg.text, idx)"
                  class="hover:text-white text-gray-400 transition-colors flex items-center gap-1 text-[10px]"
                >
                  <Copy :size="11" />
                  <span>{{ copiedIdx === idx ? 'Copied!' : 'Copy' }}</span>
                </button>
                <span class="font-mono text-[10px]">{{ msg.timestamp }}</span>
              </div>
            </div>
          </div>

          <!-- User Avatar -->
          <div
            v-if="msg.role === 'user'"
            class="w-8 h-8 rounded-xl bg-blue-600 overflow-hidden flex items-center justify-center text-white shrink-0 mt-0.5 font-bold text-xs"
          >
            <img v-if="auth.user?.profilePicture" :src="auth.user.profilePicture" class="w-full h-full object-cover" />
            <span v-else>{{ auth.user?.name?.[0]?.toUpperCase() || 'U' }}</span>
          </div>
        </div>

        <!-- Thinking indicator -->
        <div v-if="loading" class="flex gap-3 items-start justify-start">
          <div class="w-8 h-8 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-400 shrink-0 mt-0.5">
            <Sparkles :size="16" class="animate-spin" />
          </div>
          <div class="bg-[#1e1e24] border border-[#2d2d36] rounded-2xl px-5 py-3.5 rounded-bl-xs flex items-center gap-2 text-xs text-gray-400">
            <span class="w-2 h-2 rounded-full bg-purple-400 animate-bounce"></span>
            <span class="w-2 h-2 rounded-full bg-blue-400 animate-bounce [animation-delay:0.15s]"></span>
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:0.3s]"></span>
            <span class="ml-2 font-medium">Generating scientific response via Gemini AI…</span>
          </div>
        </div>
      </div>

      <!-- Input Bar -->
      <div class="p-4 bg-[#18181f] border-t border-[#282830] shrink-0">
        <form @submit.prevent="sendMessage()" class="flex items-center gap-3">
          <input
            v-model="inputMessage"
            :disabled="loading"
            placeholder="Type your question for Gemini AI (e.g. training advice, sparring tactics, gym operations)…"
            class="flex-1 bg-[#22222a] border border-[#32323e] focus:border-purple-500 text-white rounded-xl px-4 py-3 text-xs sm:text-sm focus:outline-none transition-colors placeholder:text-gray-500"
          />
          <button
            type="submit"
            :disabled="!inputMessage.trim() || loading"
            class="px-5 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-40 text-white rounded-xl transition-all shadow-md font-medium text-xs sm:text-sm flex items-center gap-2 shrink-0"
          >
            <Send :size="16" />
            <span class="hidden sm:inline">Ask AI</span>
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
