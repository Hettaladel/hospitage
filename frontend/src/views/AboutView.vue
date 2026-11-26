<script setup>
import NavBar from '../components/NavBar.vue'
import { ref, onMounted, nextTick } from 'vue'

const hospitals = ref(0)
const stages = ref(0)
const free = ref(0)
const featuresVisible = ref(false)

const animateCounter = (target, current, setter, duration = 2000) => {
  const increment = target / (duration / 16) // 60fps
  const timer = setInterval(() => {
    current.value += increment
    if (current.value >= target) {
      current.value = target
      clearInterval(timer)
    }
    setter(Math.floor(current.value))
  }, 16)
}

onMounted(async () => {
  // Start counter animations when page loads
  setTimeout(() => {
    animateCounter(500, hospitals, (val) => hospitals.value = val, 2000)
    animateCounter(1000, stages, (val) => stages.value = val, 2000)
    animateCounter(100, free, (val) => free.value = val, 2000)
  }, 300)

  // Wait for DOM to be ready
  await nextTick()

  // Observe features section for scroll animation
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        featuresVisible.value = true
      }
    })
  }, { threshold: 0.1 })

  const featuresSection = document.querySelector('#features-section')
  if (featuresSection) {
    observer.observe(featuresSection)
  } else {
    console.log('Features section not found')
  }
})
</script>

<template>
<div class="min-h-screen bg-gradient-to-br from-emerald-50 to-white font-sans">
    <NavBar />

    <main class="container mx-auto px-6 lg:px-12 py-16">
        <!-- Header -->
        <div class="text-center mb-16">
            <h1 class="text-5xl font-bold text-gray-900 mb-4">À Propos d'Hospitage</h1>
            <p class="text-xl text-gray-600 max-w-3xl mx-auto">
                La plateforme qui révolutionne la recherche et la gestion de stages médicaux pour les étudiants en médecine en Algérie.
            </p>
        </div>

        <!-- Mission Section -->
        <section class="mb-20">
            <div class="bg-white rounded-2xl p-10 shadow-sm border border-gray-100">
                <h2 class="text-3xl font-bold text-gray-900 mb-6">Notre Mission</h2>
                <p class="text-lg text-gray-600 leading-relaxed mb-4">
                    Hospitage a été créé pour simplifier le processus de recherche et de candidature aux stages médicaux en Algérie. 
                    Nous croyons que chaque étudiant en médecine mérite d'avoir accès aux meilleures opportunités de formation pratique.
                </p>
                <p class="text-lg text-gray-600 leading-relaxed">
                    Notre plateforme connecte les étudiants avec les hôpitaux et cliniques à travers tout le pays, 
                    facilitant ainsi la découverte de stages adaptés à leurs besoins et aspirations professionnelles.
                </p>
            </div>
        </section>

        <!-- Features Grid -->
        <section id="features-section" class="mb-20 transition-all duration-1000" :class="featuresVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'">
            <h2 class="text-3xl font-bold text-gray-900 mb-10 text-center">Nos Fonctionnalités</h2>
            <div class="grid md:grid-cols-3 gap-8">
                <!-- Feature 1 -->
                <div class="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                    <div class="w-14 h-14 bg-emerald-100 rounded-xl flex items-center justify-center mb-6">
                        <svg class="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                        </svg>
                    </div>
                    <h3 class="text-xl font-bold text-gray-900 mb-3">Recherche Simplifiée</h3>
                    <p class="text-gray-600 leading-relaxed">
                        Trouvez facilement des stages dans les hôpitaux et cliniques à travers toute l'Algérie avec notre moteur de recherche avancé.
                    </p>
                </div>

                <!-- Feature 2 -->
                <div class="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                    <div class="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center mb-6">
                        <svg class="w-7 h-7 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                        </svg>
                    </div>
                    <h3 class="text-xl font-bold text-gray-900 mb-3">Candidature en Ligne</h3>
                    <p class="text-gray-600 leading-relaxed">
                        Postulez directement aux stages qui vous intéressent et suivez l'état de vos candidatures en temps réel.
                    </p>
                </div>

                <!-- Feature 3 -->
                <div class="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                    <div class="w-14 h-14 bg-purple-100 rounded-xl flex items-center justify-center mb-6">
                        <svg class="w-7 h-7 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/>
                        </svg>
                    </div>
                    <h3 class="text-xl font-bold text-gray-900 mb-3">Communication Directe</h3>
                    <p class="text-gray-600 leading-relaxed">
                        Échangez directement avec les encadrants et superviseurs via notre système de messagerie intégré.
                    </p>
                </div>

                <!-- Feature 4 -->
                <div class="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                    <div class="w-14 h-14 bg-yellow-100 rounded-xl flex items-center justify-center mb-6">
                        <svg class="w-7 h-7 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/>
                        </svg>
                    </div>
                    <h3 class="text-xl font-bold text-gray-900 mb-3">Sauvegarde de Stages</h3>
                    <p class="text-gray-600 leading-relaxed">
                        Enregistrez vos stages favoris pour y revenir plus tard et ne manquez aucune opportunité.
                    </p>
                </div>

                <!-- Feature 5 -->
                <div class="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                    <div class="w-14 h-14 bg-red-100 rounded-xl flex items-center justify-center mb-6">
                        <svg class="w-7 h-7 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                        </svg>
                    </div>
                    <h3 class="text-xl font-bold text-gray-900 mb-3">Suivi des Candidatures</h3>
                    <p class="text-gray-600 leading-relaxed">
                        Consultez l'état de vos candidatures (en attente, acceptées, refusées) depuis votre tableau de bord.
                    </p>
                </div>

                <!-- Feature 6 -->
                <div class="bg-white p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                    <div class="w-14 h-14 bg-indigo-100 rounded-xl flex items-center justify-center mb-6">
                        <svg class="w-7 h-7 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"/>
                        </svg>
                    </div>
                    <h3 class="text-xl font-bold text-gray-900 mb-3">Filtres Avancés</h3>
                    <p class="text-gray-600 leading-relaxed">
                        Affinez votre recherche par ville, spécialité, hôpital et dates pour trouver le stage parfait.
                    </p>
                </div>
            </div>
        </section>

        <!-- Stats Section -->
        <section class="bg-emerald-600 rounded-2xl p-12 text-white">
            <div class="grid md:grid-cols-3 gap-8 text-center">
                <div>
                    <div class="text-5xl font-bold mb-2">{{ hospitals }}+</div>
                    <div class="text-emerald-100 text-lg">Hôpitaux Partenaires</div>
                </div>
                <div>
                    <div class="text-5xl font-bold mb-2">{{ stages }}+</div>
                    <div class="text-emerald-100 text-lg">Stages Disponibles</div>
                </div>
                <div>
                    <div class="text-5xl font-bold mb-2">{{ free }}%</div>
                    <div class="text-emerald-100 text-lg">Gratuit pour Étudiants</div>
                </div>
            </div>
        </section>
    </main>
</div>
</template>
