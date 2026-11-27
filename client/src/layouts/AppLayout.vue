<script setup>
import { ref } from 'vue'
import AppSidebar from '../components/AppSidebar.vue'
import AppHeader from '../components/AppHeader.vue'
import AiChatWidget from '../components/AiChatWidget.vue'

const isMobileMenuOpen = ref(false)
</script>

<template>
  <div class="flex h-[100dvh] bg-[#0a0a0a] overflow-hidden">
    <AppSidebar :open="isMobileMenuOpen" @close="isMobileMenuOpen = false" />
    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
      <AppHeader @toggle-menu="isMobileMenuOpen = !isMobileMenuOpen" />
      <main class="flex-1 overflow-y-auto p-3.5 sm:p-6 pb-24 lg:pb-6">
        <slot />
      </main>
    </div>
    <!-- Universal Floating Gemini AI Assistant for all roles -->
    <AiChatWidget />
  </div>
</template>
