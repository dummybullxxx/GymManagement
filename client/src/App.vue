<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from './stores/auth.js'
import AppLayout from './layouts/AppLayout.vue'
import AuthLayout from './layouts/AuthLayout.vue'

const route = useRoute()
const auth = useAuthStore()

// Render AuthLayout if on a guest page OR if user is not authenticated
const isGuest = computed(() => Boolean(route.meta.guest) || !auth.isAuthenticated)
</script>

<template>
  <AuthLayout v-if="isGuest">
    <RouterView />
  </AuthLayout>
  <AppLayout v-else>
    <RouterView />
  </AppLayout>
</template>
