<script setup>
import NavBar from '../components/NavBar.vue'
import LocationSection from '../components/LocationSection.vue'
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const searchQuery = ref('')
const isVisible = ref(false)

const handleSearch = () => {
    router.push({ path: '/stages', query: { search: searchQuery.value } })
}

const hospitalCount = ref(0)
const priceCount = ref(999)

const animateCounters = () => {
    const duration = 2000
    const steps = 60
    const interval = duration / steps

    const hospitalTarget = 30
    const priceTarget = 0
    const priceStart = 999

    let currentStep = 0

    const timer = setInterval(() => {
        currentStep++
        const progress = currentStep / steps
        const ease = 1 - Math.pow(1 - progress, 3) 
        
        hospitalCount.value = Math.floor(hospitalTarget * ease)
        priceCount.value = Math.floor(priceStart - (priceStart * ease))

        if (currentStep >= steps) {
            hospitalCount.value = hospitalTarget
            priceCount.value = priceTarget
            clearInterval(timer)
        }
    }, interval)
}

onMounted(() => {
    // Trigger fade-in animation after component mounts
    setTimeout(() => {
        isVisible.value = true
        animateCounters()
    }, 100)
})
</script>

<template>
<div class="min-h-screen bg-gradient-to-br from-white via-emerald-50/20 to-emerald-50/30 font-sans">
    <NavBar />

    <main class="container mx-auto px-6 lg:px-12 pt-0 pb-12 lg:pb-20 transition-all duration-1000" :class="isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'">
        <div class="grid lg:grid-cols-12 gap-12 items-center">
            
            <!-- Left Text Content -->
            <div class="lg:col-span-5 space-y-8 -translate-y-[70px]">
                <h1 class="text-5xl lg:text-6xl font-extrabold text-gray-900 leading-[1.15]">
                    Votre carrière médicale commence par le <span class="relative inline-block text-emerald-800">
                        stage idéal.
                        <svg class="absolute bottom-[-10px] left-0 w-full" viewBox="0 0 300 12" fill="none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
                            <path d="M2 8C100 6 200 7 298 8" stroke="#065f46" stroke-width="8" stroke-linecap="round" class="pencil-underline"/>
                        </svg>
                    </span>
                </h1>
                
                <p class="text-lg text-gray-600 leading-relaxed">
                    Rejoignez la plateforme n°1 pour les étudiants de médecine En Algerie. Accédez à des milliers d'opportunités dans les meilleurs hôpitaux et cliniques.
                </p>

                <!-- Search Bar Container -->
                <div class="bg-white p-2 rounded-xl shadow-[0_4px_20px_rgb(0,0,0,0.05)] border border-gray-100 flex items-center gap-2 w-full">
                    <div class="flex-1 flex items-center px-4 gap-3">
                        <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input 
                            v-model="searchQuery" 
                            type="text" 
                            placeholder="Ex: Stage Cardiologie, Boumerdes..." 
                            class="w-full bg-transparent border-none outline-none text-gray-700 placeholder-gray-400 py-3"
                            @keyup.enter="handleSearch"
                        >
                    </div>
                    <button 
                        @click="handleSearch"
                        class="bg-emerald-800 hover:bg-emerald-900 hover:scale-105 text-white p-3 rounded-lg transition-all cursor-pointer"
                    >
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                             <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                    </button>
                </div>

                <!-- Trust Indicators -->
                <div class="flex items-center gap-16 mt-8">
                    <div class="flex flex-col items-center">
                        <span class="text-emerald-800 font-extrabold text-6xl tracking-tight mb-2 leading-none">{{ hospitalCount }}+</span>
                        <span class="text-gray-500 font-bold text-sm tracking-[0.3em] uppercase ml-1">Hôpitaux</span>
                    </div>
                    
                    <div class="flex flex-col items-start">
                        <span class="text-emerald-800 font-extrabold text-6xl tracking-tight mb-2 leading-none">{{ priceCount }} DA</span>
                        <span class="text-gray-500 font-bold text-sm tracking-[0.2em] uppercase">Pour étudiants</span>
                    </div>
                </div>
            </div>

            <!-- Right Image Placeholder -->
            <div class="relative lg:col-span-7">
                <div class="h-[850px] w-full flex items-center justify-center relative">
                    <!-- Floating Glass Cards with Gradients -->
                    
                    <!-- Decorative Circles -->
                    <div class="absolute bottom-[180px] right-[-80px] w-[280px] h-[280px] rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 opacity-40 blur-2xl"></div>
                    <div class="absolute bottom-[320px] right-[50px] w-[200px] h-[200px] rounded-full bg-gradient-to-br from-teal-300 to-emerald-500 opacity-30 blur-xl"></div>
                    
                    <!-- Card 1: Active Internships -->
                    <div class="absolute bottom-[300px] right-[-20px] lg:right-[-40px] z-20 animate-float-slow">
                        <div class="relative backdrop-blur-sm bg-white/10 border-l-2 border-r-2 border-white/40 shadow-[0_8px_32px_0_rgba(6,95,70,0.15)] rounded-3xl p-7 w-[250px] overflow-hidden">
                            
                            <div class="relative z-10">
                                <p class="text-sm font-bold text-gray-700 uppercase tracking-wider mb-1">Stages Actifs</p>
                                <div class="flex items-baseline gap-1">
                                    <h2 class="text-5xl font-black text-gray-900">30</h2>
                                    <span class="text-2xl font-bold text-emerald-700">+</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Card 2: Success Rate -->
                    <div class="absolute bottom-[140px] right-[20px] lg:right-[0px] z-20 animate-float-delayed">
                        <div class="relative backdrop-blur-sm bg-white/10 border-l-2 border-r-2 border-white/40 shadow-[0_8px_32px_0_rgba(6,95,70,0.15)] rounded-3xl p-7 w-[230px] overflow-hidden">
                            
                            <div class="relative z-10">
                                <p class="text-sm font-bold text-gray-700 uppercase tracking-wider mb-1">Taux Succès</p>
                                <div class="flex items-baseline gap-1">
                                    <h2 class="text-5xl font-black text-gray-900">95</h2>
                                    <span class="text-2xl font-bold text-emerald-700">%</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <img src="/website-hero-shot.png" alt="Hero Image" class="w-full h-full object-contain z-10 relative scale-125 -translate-y-[120px]" />
                </div>
            </div>

        </div>
    </main>

    <LocationSection />
</div>
</template>

<style scoped>
.pencil-underline {
    stroke-dasharray: 300;
    stroke-dashoffset: 300;
    animation: draw-underline 1.5s ease-out 0.5s forwards;
}

@keyframes draw-underline {
    to {
        stroke-dashoffset: 0;
    }
}

.animate-float-slow {
    animation: float 8s ease-in-out infinite;
}

.animate-float-delayed {
    animation: float 7s ease-in-out infinite 1s;
}

@keyframes float {
    0% { transform: translateY(0px); }
    50% { transform: translateY(-15px); }
    100% { transform: translateY(0px); }
}
</style>
