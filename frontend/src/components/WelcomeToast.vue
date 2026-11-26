<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const show = ref(false);
const userName = ref('');

const checkWelcome = () => {
    const shouldShow = localStorage.getItem('showWelcome');
    if (shouldShow) {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        userName.value = user.nom || 'User';
        show.value = true;
        localStorage.removeItem('showWelcome');
        
        setTimeout(() => {
            show.value = false;
        }, 4000);
    }
};

watch(() => route.path, () => {
    checkWelcome();
});
</script>

<template>
  <Transition name="slide-fade">
    <div v-if="show" class="fixed top-20 right-4 z-[100] bg-green-500 text-white px-6 py-4 rounded-xl shadow-xl flex items-center gap-3 transform transition-all duration-300">
        <div class="bg-white/20 p-2 rounded-full">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
        </div>
        <div class="flex flex-col">
            <span class="font-bold text-lg">Hello, {{ userName }}</span>
            <span class="text-sm text-green-50 font-medium">Welcome back!</span>
        </div>
        <button @click="show = false" class="ml-4 text-green-100 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
            </svg>
        </button>
    </div>
  </Transition>
</template>

<style scoped>
.slide-fade-enter-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.slide-fade-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.slide-fade-enter-from {
  transform: translateX(100%);
  opacity: 0;
}

.slide-fade-leave-to {
  transform: translateX(100%);
  opacity: 0;
}
</style>
