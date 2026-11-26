<script setup>
import { ref, onMounted } from 'vue'

const sectionRef = ref(null)
const isVisible = ref(false)

onMounted(() => {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                isVisible.value = true
                observer.unobserve(entry.target)
            }
        })
    }, {
        threshold: 0.2, // Trigger when 20% of the section is visible
        rootMargin: '50px' 
    })

    if (sectionRef.value) {
        observer.observe(sectionRef.value)
    }
})
</script>

<template>
    <section class="py-12 -mt-40 relative overflow-hidden z-20">
        
        <!-- Decorative Elements -->
        <div class="absolute -top-[200px] -left-[200px] w-[500px] h-[500px] rounded-full bg-emerald-50/50 blur-3xl opacity-50 pointer-events-none"></div>

        <div class="container mx-auto px-6 lg:px-12 relative z-10">
            <div ref="sectionRef" class="grid md:grid-cols-2 gap-12 lg:gap-20 items-center">
                
                <!-- Left: Text & Contact -->
                <div 
                    class="space-y-6 transition-all duration-1000 transform"
                    :class="isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-20'"
                >
                    <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100/50 text-emerald-800 text-xs font-bold uppercase tracking-wider backdrop-blur-sm border border-emerald-100">
                        <span class="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                        Nous trouver
                    </div>
                    
                    <h2 class="text-3xl md:text-4xl font-extrabold text-gray-900 leading-tight">
                        Au cœur de l'innovation <span class="text-emerald-700">médicale</span>
                    </h2>
                    
                    <p class="text-lg text-gray-600 leading-relaxed">
                        Retrouvez-nous au campus de l'UMBB à Boumerdès. Un espace dédié à l'excellence et à la formation de la prochaine génération de médecins.
                    </p>

                    <div class="space-y-4 pt-4">
                        <div class="flex items-start gap-4">
                            <div class="w-10 h-10 rounded-lg bg-white/80 shadow-sm border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0 backdrop-blur-sm">
                                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            </div>
                            <div>
                                <h4 class="font-bold text-gray-900">Campus UMBB</h4>
                                <p class="text-gray-600">INIM, Boumerdès 35000</p>
                            </div>
                        </div>

                        <div class="flex items-start gap-4">
                            <div class="w-10 h-10 rounded-lg bg-white/80 shadow-sm border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0 backdrop-blur-sm">
                                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <div>
                                <h4 class="font-bold text-gray-900">Contact</h4>
                                <p class="text-gray-600">contact@hospitage-inim.dz</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Right: Map -->
                <div 
                    class="relative group transition-all duration-1000 transform delay-200"
                    :class="isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-20'"
                >
                    <div class="absolute inset-0 bg-emerald-600 rounded-3xl rotate-2 opacity-10 group-hover:rotate-3 transition-transform duration-300"></div>
                    <div class="relative bg-white p-2 rounded-3xl shadow-xl overflow-hidden h-[300px] md:h-[350px]">
                        <iframe 
                            src="https://maps.google.com/maps?q=INIM+Boumerdes&t=&z=15&ie=UTF8&iwloc=&output=embed" 
                            width="100%" 
                            height="100%" 
                            frameborder="0" 
                            style="border:0; border-radius: 1rem;" 
                            allowfullscreen="" 
                            loading="lazy" 
                            referrerpolicy="no-referrer-when-downgrade"
                            class="grayscale-[20%] hover:grayscale-0 transition-all duration-500"
                        ></iframe>
                    </div>
                </div>
            </div>
        </div>
    </section>
</template>
