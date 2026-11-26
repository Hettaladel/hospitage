<script setup>
import NavBar from '../components/NavBar.vue'
</script>

<template>
<div class="min-h-screen bg-gradient-to-br from-emerald-50 to-white font-sans">
    <NavBar />

    <main class="container mx-auto px-6 lg:px-12 py-16">
        <!-- Header -->
        <div class="text-center mb-16">
            <h1 class="text-5xl font-bold text-gray-900 mb-4">Nos Hôpitaux Partenaires</h1>
            <p class="text-xl text-gray-600 max-w-3xl mx-auto">
                Découvrez les établissements de santé qui forment la prochaine génération de médecins en Algérie.
            </p>
        </div>

        <!-- Featured Hospitals Grid -->
        <section class="mb-20">
            <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                
                <!-- Hospital 1: CHU Mustapha Pacha -->
                <div class="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 group">
                    <div class="h-48 bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center">
                        <svg class="w-20 h-20 text-white opacity-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                        </svg>
                    </div>
                    <div class="p-6">
                        <h3 class="text-2xl font-bold text-gray-900 mb-2">CHU Mustapha Pacha</h3>
                        <p class="text-emerald-600 font-semibold mb-4">Alger • 1500 lits</p>
                        <p class="text-gray-600 leading-relaxed mb-4">
                            L'un des plus grands hôpitaux d'Algérie, offrant une formation d'excellence dans toutes les spécialités médicales.
                        </p>
                        <div class="flex flex-wrap gap-2">
                            <span class="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm font-medium">Chirurgie</span>
                            <span class="px-3 py-1 bg-purple-50 text-purple-700 rounded-full text-sm font-medium">Cardiologie</span>
                            <span class="px-3 py-1 bg-pink-50 text-pink-700 rounded-full text-sm font-medium">Pédiatrie</span>
                        </div>
                    </div>
                </div>

                <!-- Hospital 2: CHU Boumerdès -->
                <div class="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 group">
                    <div class="h-48 bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
                        <svg class="w-20 h-20 text-white opacity-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                        </svg>
                    </div>
                    <div class="p-6">
                        <h3 class="text-2xl font-bold text-gray-900 mb-2">CHU Boumerdès</h3>
                        <p class="text-blue-600 font-semibold mb-4">Boumerdès • 200 lits</p>
                        <p class="text-gray-600 leading-relaxed mb-4">
                            Établissement moderne offrant un environnement d'apprentissage optimal pour les futurs médecins.
                        </p>
                        <div class="flex flex-wrap gap-2">
                            <span class="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium">Médecine Générale</span>
                            <span class="px-3 py-1 bg-orange-50 text-orange-700 rounded-full text-sm font-medium">Urgences</span>
                        </div>
                    </div>
                </div>

                <!-- Hospital 3: CHU Oran -->
                <div class="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 group">
                    <div class="h-48 bg-gradient-to-br from-purple-500 to-purple-700 flex items-center justify-center">
                        <svg class="w-20 h-20 text-white opacity-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                        </svg>
                    </div>
                    <div class="p-6">
                        <h3 class="text-2xl font-bold text-gray-900 mb-2">CHU Oran</h3>
                        <p class="text-purple-600 font-semibold mb-4">Oran • 800 lits</p>
                        <p class="text-gray-600 leading-relaxed mb-4">
                            Centre hospitalier de référence dans l'ouest algérien, reconnu pour son excellence en formation médicale.
                        </p>
                        <div class="flex flex-wrap gap-2">
                            <span class="px-3 py-1 bg-red-50 text-red-700 rounded-full text-sm font-medium">Oncologie</span>
                            <span class="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-sm font-medium">Neurologie</span>
                        </div>
                    </div>
                </div>

                <!-- Hospital 4: CHU Constantine -->
                <div class="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 group">
                    <div class="h-48 bg-gradient-to-br from-pink-500 to-pink-700 flex items-center justify-center">
                        <svg class="w-20 h-20 text-white opacity-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                        </svg>
                    </div>
                    <div class="p-6">
                        <h3 class="text-2xl font-bold text-gray-900 mb-2">CHU Constantine</h3>
                        <p class="text-pink-600 font-semibold mb-4">Constantine • 600 lits</p>
                        <p class="text-gray-600 leading-relaxed mb-4">
                            Pôle d'excellence médicale de l'est algérien, formant des médecins hautement qualifiés.
                        </p>
                        <div class="flex flex-wrap gap-2">
                            <span class="px-3 py-1 bg-yellow-50 text-yellow-700 rounded-full text-sm font-medium">Gynécologie</span>
                            <span class="px-3 py-1 bg-green-50 text-green-700 rounded-full text-sm font-medium">Ophtalmologie</span>
                        </div>
                    </div>
                </div>

                <!-- Hospital 5: CHU Tizi Ouzou -->
                <div class="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 group">
                    <div class="h-48 bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center">
                        <svg class="w-20 h-20 text-white opacity-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                        </svg>
                    </div>
                    <div class="p-6">
                        <h3 class="text-2xl font-bold text-gray-900 mb-2">CHU Tizi Ouzou</h3>
                        <p class="text-indigo-600 font-semibold mb-4">Tizi Ouzou • 400 lits</p>
                        <p class="text-gray-600 leading-relaxed mb-4">
                            Centre hospitalier universitaire offrant des opportunités de formation dans diverses spécialités.
                        </p>
                        <div class="flex flex-wrap gap-2">
                            <span class="px-3 py-1 bg-cyan-50 text-cyan-700 rounded-full text-sm font-medium">Traumatologie</span>
                            <span class="px-3 py-1 bg-violet-50 text-violet-700 rounded-full text-sm font-medium">Radiologie</span>
                        </div>
                    </div>
                </div>

                <!-- Hospital 6: CHU Annaba -->
                <div class="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 group">
                    <div class="h-48 bg-gradient-to-br from-orange-500 to-orange-700 flex items-center justify-center">
                        <svg class="w-20 h-20 text-white opacity-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                        </svg>
                    </div>
                    <div class="p-6">
                        <h3 class="text-2xl font-bold text-gray-900 mb-2">CHU Annaba</h3>
                        <p class="text-orange-600 font-semibold mb-4">Annaba • 500 lits</p>
                        <p class="text-gray-600 leading-relaxed mb-4">
                            Établissement de santé moderne contribuant activement à la formation des futurs médecins.
                        </p>
                        <div class="flex flex-wrap gap-2">
                            <span class="px-3 py-1 bg-rose-50 text-rose-700 rounded-full text-sm font-medium">Dermatologie</span>
                            <span class="px-3 py-1 bg-teal-50 text-teal-700 rounded-full text-sm font-medium">Pneumologie</span>
                        </div>
                    </div>
                </div>

            </div>
        </section>

        <!-- Impact Section -->
        <section class="bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-2xl p-12 text-white mb-20">
            <div class="max-w-4xl mx-auto text-center">
                <h2 class="text-4xl font-bold mb-6">Former les Médecins de Demain</h2>
                <p class="text-xl text-emerald-50 leading-relaxed mb-8">
                    Nos hôpitaux partenaires jouent un rôle crucial dans la formation pratique des étudiants en médecine. 
                    Ils offrent un environnement d'apprentissage exceptionnel où les futurs médecins peuvent développer leurs compétences 
                    cliniques sous la supervision d'experts reconnus.
                </p>
                <div class="grid md:grid-cols-3 gap-8 mt-12">
                    <div>
                        <div class="text-5xl font-bold mb-2">500+</div>
                        <div class="text-emerald-100">Hôpitaux Partenaires</div>
                    </div>
                    <div>
                        <div class="text-5xl font-bold mb-2">10,000+</div>
                        <div class="text-emerald-100">Étudiants Formés</div>
                    </div>
                    <div>
                        <div class="text-5xl font-bold mb-2">50+</div>
                        <div class="text-emerald-100">Spécialités Médicales</div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Benefits Section -->
        <section>
            <h2 class="text-3xl font-bold text-gray-900 mb-10 text-center">Pourquoi Choisir Nos Hôpitaux Partenaires</h2>
            <div class="grid md:grid-cols-2 gap-8">
                <div class="flex gap-4">
                    <div class="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <svg class="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                        </svg>
                    </div>
                    <div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">Encadrement de Qualité</h3>
                        <p class="text-gray-600">Supervision par des médecins expérimentés et dévoués à la formation.</p>
                    </div>
                </div>

                <div class="flex gap-4">
                    <div class="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>
                        </svg>
                    </div>
                    <div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">Formation Complète</h3>
                        <p class="text-gray-600">Accès à toutes les spécialités médicales pour une formation polyvalente.</p>
                    </div>
                </div>

                <div class="flex gap-4">
                    <div class="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <svg class="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/>
                        </svg>
                    </div>
                    <div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">Équipements Modernes</h3>
                        <p class="text-gray-600">Technologies médicales de pointe pour une formation pratique optimale.</p>
                    </div>
                </div>

                <div class="flex gap-4">
                    <div class="w-12 h-12 bg-pink-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <svg class="w-6 h-6 text-pink-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/>
                        </svg>
                    </div>
                    <div>
                        <h3 class="text-xl font-bold text-gray-900 mb-2">Réseau Professionnel</h3>
                        <p class="text-gray-600">Opportunités de networking avec des professionnels de la santé.</p>
                    </div>
                </div>
            </div>
        </section>
    </main>
</div>
</template>
