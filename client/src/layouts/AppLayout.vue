<script setup>
import AppSidebar from '../components/AppSidebar.vue'
import AppHeader from '../components/AppHeader.vue'
import AiChatWidget from '../components/AiChatWidget.vue'
</script>

<template>
  <div class="flex h-screen bg-[#0a0a0a] overflow-hidden">
    <AppSidebar />
    <div class="flex-1 flex flex-col overflow-hidden">
      <AppHeader />
      <main class="flex-1 overflow-y-auto p-6">
        <slot />
      </main>
    </div>
    <!-- Universal Floating Gemini AI Assistant for all roles -->
    <AiChatWidget />
  </div>
</template>
