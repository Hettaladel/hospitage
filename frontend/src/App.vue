<script setup>
import WelcomeToast from './components/WelcomeToast.vue';
import Footer from './components/Footer.vue';
</script>

<template>
  <div class="flex flex-col min-h-screen">
    <WelcomeToast />
    <router-view class="flex-1" />
    <Footer />
  </div>
</template>

<style>
/* Global styles can go here if not in style.css */
</style>
