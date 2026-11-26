<script setup>
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from '../utils/axios'
import NavBar from '../components/NavBar.vue'
import InternshipCard from '../components/InternshipCard.vue'
import AuthRequiredModal from '../components/AuthRequiredModal.vue'

const route = useRoute()
const router = useRouter()
const stages = ref([])
const selectedStage = ref(null)
const loading = ref(true)
const searchQuery = ref(route.query.search || '')
const locationQuery = ref('')
const studentYear = ref(null)

const showAuthModal = ref(false)

const checkAuth = (action) => {
    const token = localStorage.getItem('token')
    if (!token) {
        showAuthModal.value = true
        return
    }
    action()
}

const handleScroll = (e) => {
    const token = localStorage.getItem('token')
    if (token) return

    const { scrollTop } = e.target
    // Trigger when user scrolls down more than 50px (easier trigger)
    if (scrollTop > 50) {
        if (!showAuthModal.value) {
             showAuthModal.value = true
        }
    }
}



const sortOption = ref('relevance')
const isSortDropdownOpen = ref(false)

const sortOptions = {
    'relevance': 'Pertinence',
    'recent': 'Plus récents',
    'places': 'Nombre de places',
    'alphabetical': 'A-Z',
    'recommended': 'Recommandées',
    'limited': 'Places limitées',
    'new': 'Nouveautés'
}

// Function to fetch student year from profile
const fetchStudentYear = async () => {
    const token = localStorage.getItem('token')
    if (!token) return
    
    try {
        const user = JSON.parse(localStorage.getItem('user'))
        if (user && user.role === 'ETUDIANT') {
            const response = await axios.get('/etudiants/me')
            if (response.data && response.data.niveau_etude) {
                // Extract year number from niveau_etude (e.g., "4ème année" -> 4)
                const match = response.data.niveau_etude.match(/(\d+)/)
                if (match) {
                    studentYear.value = parseInt(match[1])
                }
            }
        }
    } catch (error) {
        console.error("Error fetching student year:", error)
    }
}

// Function to fetch stages
const fetchStages = async () => {
    loading.value = true
    try {
        const params = {}
        if (searchQuery.value) params.search = searchQuery.value
        if (locationQuery.value) params.lieu = locationQuery.value
        if (studentYear.value) params.student_year = studentYear.value

        const response = await axios.get('/stages', { params })
        stages.value = response.data
        if (stages.value.length > 0) {
            selectedStage.value = stages.value[0]
        } else {
            selectedStage.value = null
        }
    } catch (error) {
        console.error("Error fetching stages:", error)
    } finally {
        loading.value = false
    }
}

// Computed property for sorted stages
const sortedStages = computed(() => {
    let sorted = [...stages.value]
    
    switch (sortOption.value) {
        case 'recent':
            // Assuming higher ID means more recent if no date field
            sorted.sort((a, b) => b.id_stage - a.id_stage)
            break
        case 'places':
            sorted.sort((a, b) => (b.nb_places || 0) - (a.nb_places || 0))
            break
        case 'alphabetical':
            sorted.sort((a, b) => a.titre.localeCompare(b.titre))
            break
        case 'recommended':
             sorted.sort((a, b) => {
                const aRec = a.id_stage % 4 === 0
                const bRec = b.id_stage % 4 === 0
                return bRec - aRec
            })
            break
        case 'limited':
            sorted.sort((a, b) => {
                const aLim = (a.nb_places || 0) < 3
                const bLim = (b.nb_places || 0) < 3
                return bLim - aLim
            })
            break
        case 'new':
            sorted.sort((a, b) => {
                const aNew = a.id_stage % 3 === 0
                const bNew = b.id_stage % 3 === 0
                return bNew - aNew
            })
            break
        case 'relevance':
        default:
            // Keep original order
            break
    }
    return sorted
})

const toggleSortDropdown = () => {
    isSortDropdownOpen.value = !isSortDropdownOpen.value
}

const selectSortOption = (option) => {
    sortOption.value = option
    isSortDropdownOpen.value = false
}

// Watch for route query changes
watch(() => route.query.search, (newSearch) => {
    searchQuery.value = newSearch || ''
    fetchStages()
})

onMounted(async () => {
    await fetchStudentYear()
    fetchStages()
    // window.addEventListener('scroll', handleGlobalScroll)
})

// import { onUnmounted } from 'vue'
// onUnmounted(() => {
//    window.removeEventListener('scroll', handleGlobalScroll)
// })

const selectStage = (stage) => {
    selectedStage.value = stage
}
</script>

<template>
<div class="min-h-screen bg-gray-50 flex flex-col font-sans">
    <NavBar />

    <!-- Compact Search Header -->
    <div class="bg-white border-b border-gray-200 py-4 px-6 sticky top-0 z-10">
        <div class="container mx-auto max-w-6xl">
            <div class="flex flex-col md:flex-row gap-4 items-center">
                <!-- Search Inputs Group -->
                <div class="flex-1 w-full bg-white border border-gray-200 rounded-lg flex shadow-sm divide-x divide-gray-100">
                    <div class="flex-1 flex items-center px-4 py-3 gap-2">
                        <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                        <input v-model="searchQuery" type="text" placeholder="Recherche de stage..." class="w-full bg-transparent outline-none text-gray-700" @keyup.enter="fetchStages">
                    </div>
                    <div class="flex-1 flex items-center px-4 py-3 gap-2 hidden md:flex">
                        <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                        <input v-model="locationQuery" type="text" placeholder="Ville, département..." class="w-full bg-transparent outline-none text-gray-700" @keyup.enter="fetchStages">
                    </div>
                     <button @click="fetchStages" class="bg-gray-900 text-white px-6 py-2 m-1 rounded-md font-medium hover:bg-gray-800 transition-colors">Rechercher</button>
                </div>
            </div>

            <!-- Filters -->
            <div class="flex gap-3 mt-4 overflow-x-auto pb-2">
                <button class="px-4 py-1.5 bg-white border border-gray-200 rounded-full text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                    <svg class="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                    Hôpital
                </button>
                 <button class="px-4 py-1.5 bg-white border border-gray-200 rounded-full text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                    <svg class="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/></svg>
                    Spécialité
                </button>
                 <button class="px-4 py-1.5 bg-white border border-gray-200 rounded-full text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                    <svg class="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                    Date
                </button>
            </div>
        </div>
    </div>

    <!-- Main Content Grid -->
    <main class="container mx-auto max-w-6xl px-4 md:px-6 py-8 flex-1">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
            
            <!-- Left Column: Results List -->
            <div class="lg:col-span-5 flex flex-col gap-4">
                <div class="flex justify-between items-end mb-2">
                    <h2 class="text-sm font-bold text-gray-500 uppercase tracking-wider">RÉSULTATS <span class="text-gray-900 block text-lg capitalize">Offres de stage</span></h2>
                    <div class="relative">
                        <button 
                            @click="toggleSortDropdown"
                            class="text-xs text-gray-500 font-medium flex items-center gap-1 hover:text-gray-900 transition-colors focus:outline-none"
                        >
                            Trier par : <span class="text-gray-900 font-bold">{{ sortOptions[sortOption] }}</span>
                            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                        
                        <!-- Dropdown Menu -->
                        <div 
                            v-if="isSortDropdownOpen"
                            class="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-100 z-20 py-1 overflow-hidden"
                        >
                            <button 
                                v-for="(label, key) in sortOptions" 
                                :key="key"
                                @click="selectSortOption(key)"
                                class="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors flex items-center justify-between"
                                :class="{'bg-emerald-50 text-emerald-700 font-medium': sortOption === key}"
                            >
                                {{ label }}
                                <svg v-if="sortOption === key" class="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>

                <div v-if="loading" class="text-center py-10">
                    <div class="animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto"></div>
                </div>

                <div v-else-if="stages.length === 0" class="text-center py-10 text-gray-500">
                    Aucun stage trouvé pour ces critères.
                </div>

                <div 
                    v-else 
                    class="flex flex-col gap-3 overflow-y-auto max-h-[calc(100vh-250px)] pr-2 scroll-smooth"
                    @scroll="handleScroll"
                >
                    <InternshipCard 
                        v-for="stage in sortedStages" 
                        :key="stage.id_stage" 
                        :stage="stage" 
                        :selected="selectedStage?.id_stage === stage.id_stage"
                        :student-year="studentYear"
                        @click="selectStage(stage)"
                    />
                </div>
            </div>

            <!-- Right Column: Detail View -->
            <div class="lg:col-span-7 hidden lg:block">
                <div v-if="selectedStage" class="bg-white rounded-2xl border border-gray-200 p-8 h-full sticky top-24 overflow-y-auto max-h-[calc(100vh-150px)]">
                    <!-- Header Image -->
                    <div class="w-16 h-16 bg-emerald-50 rounded-xl mb-6 flex items-center justify-center text-emerald-600">
                         <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-8 h-8">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3.75h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
                        </svg>
                    </div>

                    <div class="flex justify-between items-start">
                        <div>
                            <h1 class="text-3xl font-bold text-gray-900 mb-2">{{ selectedStage.titre }}</h1>
                             <div class="flex items-center gap-2 text-gray-600 mb-4">
                                <span class="font-semibold text-gray-900">{{ selectedStage.nom_hopital }}</span>
                                <span>•</span>
                                <span>{{ selectedStage.lieu }}</span>
                                <span>•</span>
                                <span class="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded text-xs font-bold uppercase">Stage</span>
                                <span v-if="selectedStage.annee_requise" class="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-bold uppercase">
                                    {{ selectedStage.annee_requise }}ème année
                                </span>
                                <span v-else class="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs font-bold uppercase">
                                    Toutes années
                                </span>
                             </div>
                        </div>
                        <div class="flex gap-2">
                            <button class="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5"><path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" /></svg>
                            </button>
                             <button class="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5"><path stroke-linecap="round" stroke-linejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" /></svg>
                            </button>
                        </div>
                    </div>

                    <div class="flex gap-4 mb-8">
                        <button 
                            @click="checkAuth(() => console.log('Open Application Logic'))"
                            class="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                            Postuler maintenant
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                        </button>
                        <div class="px-6 py-3 border border-gray-200 rounded-lg flex flex-col items-center justify-center bg-gray-50 min-w-[180px]">
                            <div class="flex gap-1 mb-1">
                                <svg v-for="i in 5" :key="i" class="w-5 h-5 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                </svg>
                            </div>
                            <span class="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Coming Soon</span>
                        </div>
                    </div>

                    <div class="space-y-6">
                        <section>
                            <h3 class="text-xl font-bold text-gray-900 mb-3">Description du Stage</h3>
                            <p class="text-gray-600 leading-relaxed">
                                {{ selectedStage.description }}
                            </p>
                        </section>

                         <section>
                            <h3 class="text-lg font-bold text-gray-900 mb-3">Missions principales</h3>
                            <ul class="space-y-2">
                                <li class="flex items-start gap-3 text-gray-600">
                                    <svg class="w-5 h-5 text-emerald-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                                    <span>Assister au dépistage et au suivi des maladies fréquentes (conjonctivite, cataracte, glaucome).</span>
                                </li>
                                <li class="flex items-start gap-3 text-gray-600">
                                    <svg class="w-5 h-5 text-emerald-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                                    <span>Participation aux réunions cliniques hebdomadaires.</span>
                                </li>
                            </ul>
                        </section>
                    </div>

                </div>
                <div v-else class="h-full flex items-center justify-center text-gray-400 bg-white rounded-2xl border border-gray-200">
                    S'il vous plaît, sélectionnez un stage pour voir les détails.
                </div>
            </div>

        </div>
    </main>

    <!-- Auth Modal -->
    <AuthRequiredModal :show="showAuthModal" @close="showAuthModal = false" />
</div>
</template>
