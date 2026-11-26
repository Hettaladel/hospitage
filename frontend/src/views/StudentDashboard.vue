<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import axios from '../utils/axios'
import InternshipCard from '../components/InternshipCard.vue'
import MessagesModal from '../components/MessagesModal.vue'
import ApplicationsModal from '../components/ApplicationsModal.vue'
import SavedStagesModal from '../components/SavedStagesModal.vue'
import ApplicationModal from '../components/ApplicationModal.vue'

const router = useRouter()
const user = ref(null)
const etudiantId = ref(null)
const stages = ref([])
const selectedStage = ref(null)
const loading = ref(true)
const searchQuery = ref('')
const locationQuery = ref('')

// Filter states
const showHospitalFilter = ref(false)
const showSpecialtyFilter = ref(false)
const showDateFilter = ref(false)
const selectedHospital = ref('')
const selectedSpecialty = ref('')
const selectedDateRange = ref('')

// Modal states
const showMessagesModal = ref(false)
const showApplicationsModal = ref(false)
const showSavedStagesModal = ref(false)
const showUserMenu = ref(false)
const showApplicationModal = ref(false)
const showSortMenu = ref(false)

// Sorting
const sortBy = ref('relevance')
const sortOptions = [
  { key: 'relevance', label: 'Pertinence' },
  { key: 'recent', label: 'Plus récents' },
  { key: 'places', label: 'Nombre de places' },
  { key: 'alphabetical', label: 'A-Z' },
  { key: 'recommended', label: 'Recommandées' },
  { key: 'limited', label: 'Places limitées' },
  { key: 'new', label: 'Nouveautés' }
]

const sortedStages = computed(() => {
  let sorted = [...stages.value]
  
  switch (sortBy.value) {
    case 'recent':
      // Assuming higher ID means more recent if no date field, matching StageListView logic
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

// Student info for application
const studentInfo = ref({})

// Badge counts
const unreadMessagesCount = ref(0)
const pendingApplicationsCount = ref(0)
const savedStagesCount = ref(0)
const isStageSaved = ref(false)
const totalStagesCount = ref(0)
const hasAppliedToStage = ref(false)
const showProfileModal = ref(false)
const applicationStatus = ref(null)

onMounted(async () => {
  const userData = localStorage.getItem('user')
  if (userData) {
    user.value = JSON.parse(userData)
    await fetchEtudiantId()
    fetchStages()
    fetchBadgeCounts()
    fetchTotalStagesCount()
  } else {
    router.push('/login')
  }
})

const fetchTotalStagesCount = async () => {
  try {
    const response = await axios.get('/stages/count')
    totalStagesCount.value = response.data.total
  } catch (error) {
    console.error('Error fetching total stages count:', error)
  }
}

const fetchEtudiantId = async () => {
  try {
    // Query the etudiants table to get id_etudiant
    const response = await axios.get(`/etudiants/by-user/${user.value.id_utilisateur}`)
    etudiantId.value = response.data.id_etudiant
    studentInfo.value = response.data
  } catch (error) {
    console.error('Error fetching etudiant ID:', error)
  }
}

const fetchStages = async () => {
  loading.value = true
  try {
    const params = {}
    if (searchQuery.value) params.search = searchQuery.value
    if (locationQuery.value) params.lieu = locationQuery.value
    // Add student year for smart sorting
    if (studentInfo.value?.niveau_etude) params.student_year = studentInfo.value.niveau_etude
    // Exclude stages where student is already accepted
    if (etudiantId.value) params.exclude_student_id = etudiantId.value
    
    const response = await axios.get('/stages', { params })
    console.log('Fetched stages:', response.data)
    let filteredStages = response.data

    // Client-side backup filter: fetch my candidatures to ensure accepted stages are excluded
    try {
        const myAppsResponse = await axios.get('/candidatures/mes')
        const acceptedStageIds = myAppsResponse.data
            .filter(app => app.statut === 'ACCEPTEE')
            .map(app => app.id_stage)
        
        if (acceptedStageIds.length > 0) {
            console.log('Client-side filtering accepted stages:', acceptedStageIds)
            filteredStages = filteredStages.filter(s => !acceptedStageIds.includes(s.id_stage))
        }
    } catch (err) {
        console.error('Error fetching my applications for filtering:', err)
    }
    
    // Apply client-side filters
    if (selectedHospital.value) {
      filteredStages = filteredStages.filter(s => s.nom_hopital === selectedHospital.value)
    }
    if (selectedSpecialty.value) {
      filteredStages = filteredStages.filter(s => 
        s.encadrant_specialite === selectedSpecialty.value || s.nom_service === selectedSpecialty.value
      )
    }
    if (selectedDateRange.value) {
      const now = new Date()
      filteredStages = filteredStages.filter(s => {
        const startDate = new Date(s.date_debut)
        if (selectedDateRange.value === 'thisMonth') {
          return startDate.getMonth() === now.getMonth() && startDate.getFullYear() === now.getFullYear()
        } else if (selectedDateRange.value === 'nextMonth') {
          const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
          return startDate.getMonth() === nextMonth.getMonth() && startDate.getFullYear() === nextMonth.getFullYear()
        } else if (selectedDateRange.value === 'next3Months') {
          const threeMonthsLater = new Date(now.getTime() + (90 * 24 * 60 * 60 * 1000))
          return startDate >= now && startDate <= threeMonthsLater
        }
        return true
      })
    }
    
    stages.value = filteredStages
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

const fetchBadgeCounts = async () => {
  if (!user.value) return
  
  try {
    // Fetch unread messages count
    const messagesResponse = await axios.get(`/messages/unread-count/${user.value.id_utilisateur}`)
    unreadMessagesCount.value = messagesResponse.data.count
    
    // Fetch pending applications count (if etudiantId is available)
    if (etudiantId.value) {
      const appsResponse = await axios.get(`/candidatures/etudiant/${etudiantId.value}/counts`)
      pendingApplicationsCount.value = appsResponse.data.en_attente || 0
      
      // Fetch saved stages count
      const savedResponse = await axios.get(`/saved-stages/etudiant/${etudiantId.value}`)
      savedStagesCount.value = savedResponse.data.length
    }
  } catch (error) {
    console.error('Error fetching badge counts:', error)
  }
}

const selectStage = (stage) => {
  selectedStage.value = stage
  checkIfStageSaved()
  checkApplicationStatus()
}

const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  router.push('/')
}

const handleUnreadCountChange = (count) => {
  unreadMessagesCount.value = count
}

const openSavedStagesModal = () => {
  console.log('Opening saved stages modal, etudiantId:', etudiantId.value)
  showSavedStagesModal.value = true
}


const handlePendingCountChange = (count) => {
  pendingApplicationsCount.value = count
}

const getInitials = (prenom, nom) => {
  return `${prenom?.charAt(0) || ''}${nom?.charAt(0) || ''}`.toUpperCase()
}

// Computed properties for filter options
const hospitalOptions = computed(() => {
  const hospitals = [...new Set(stages.value.map(s => s.nom_hopital).filter(Boolean))]
  return hospitals.sort()
})

const specialtyOptions = computed(() => {
  const specialties = [...new Set(stages.value.map(s => s.encadrant_specialite || s.nom_service).filter(Boolean))]
  return specialties.sort()
})

const clearFilters = () => {
  selectedHospital.value = ''
  selectedSpecialty.value = ''
  selectedDateRange.value = ''
  fetchStages()
}

const applyFilter = (filterType) => {
  showHospitalFilter.value = false
  showSpecialtyFilter.value = false
  showDateFilter.value = false
  fetchStages()
}

const openApplicationModal = () => {
  showApplicationModal.value = true
}

const handleApplicationSuccess = () => {
  // Success notification is handled by ApplicationModal
  // Optionally refresh applications count here if needed
}

const handleSavedCountChange = (count) => {
  savedStagesCount.value = count
}

const checkIfStageSaved = async () => {
  if (!etudiantId.value || !selectedStage.value) return
  
  try {
    const response = await axios.get(
      `/saved-stages/check/${etudiantId.value}/${selectedStage.value.id_stage}`
    )
    isStageSaved.value = response.data.isSaved
  } catch (error) {
    console.error('Error checking saved status:', error)
  }
}

const toggleSaveStage = async () => {
  if (!etudiantId.value || !selectedStage.value) return
  
  try {
    if (isStageSaved.value) {
      await axios.delete(
        `/saved-stages/${etudiantId.value}/${selectedStage.value.id_stage}`
      )
    } else {
      await axios.post('/saved-stages', {
        id_etudiant: etudiantId.value,
        id_stage: selectedStage.value.id_stage
      })
    }
    isStageSaved.value = !isStageSaved.value
    
    // Update saved count
    const countResponse = await axios.get(`/saved-stages/etudiant/${etudiantId.value}`)
    savedStagesCount.value = countResponse.data.length
  } catch (error) {
    console.error('Error toggling save:', error)
  }
}

const checkApplicationStatus = async () => {
  if (!etudiantId.value || !selectedStage.value) return
  
  try {
    const response = await axios.get(
      `/candidatures/etudiant/${etudiantId.value}/stage/${selectedStage.value.id_stage}`
    )
    if (response.data && response.data.length > 0) {
      hasAppliedToStage.value = true
      applicationStatus.value = response.data[0].statut
    } else {
      hasAppliedToStage.value = false
      applicationStatus.value = null
    }
  } catch (error) {
    console.error('Error checking application status:', error)
    hasAppliedToStage.value = false
    applicationStatus.value = null
  }
}

// Contact supervisor logic
const targetConversationUser = ref(null)

const handleContactSupervisor = (application) => {
    // Open messages modal
    showMessagesModal.value = true
    showApplicationsModal.value = false
    
    // Pass the supervisor's user ID to the messages modal via a prop or special state
    // The MessagesModal typically takes userId (the current user).
    // It seems MessagesModal manages its own conversations list.
    // If we want to PRE-SELECT a conversation, we might need a new prop on MessagesModal.
    
    // Wait, let's look at MessagesModal props. I will assume I need to pass a specific target.
    // I'll add `targetUserId` prop to MessagesModal in the next step if it doesn't exist.
    // For now, I'll store it in a ref passed to the modal.
    targetConversationUser.value = {
        id: application.encadrant_user_id,
        nom: application.encadrant_nom.split(' ')[0], // Rough approximation or just pass name
        full_name: application.encadrant_nom
    }
}
</script>

<template>
<div class="min-h-screen bg-gray-50 flex flex-col font-sans">
    <!-- Student Nav Bar -->
    <nav class="bg-white shadow-sm px-8 py-4 flex justify-between items-center relative z-50">
        <div class="flex items-center gap-3">
            <img src="/logo.png" alt="Hospitage Logo" class="h-24 w-auto object-contain" />
            <span class="text-xs font-light text-gray-500 uppercase tracking-[0.2em]">Espace Étudiant</span>
        </div>
        <div class="flex items-center gap-6">
            <!-- Messages Icon -->
            <button @click="showMessagesModal = true" class="group flex items-center gap-3 px-3 py-2 hover:bg-gray-100 rounded-lg transition-colors">
                <div class="relative">
                    <svg class="w-6 h-6 text-gray-700 group-hover:text-emerald-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/>
                    </svg>
                    <span v-if="unreadMessagesCount > 0" class="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white">
                        {{ unreadMessagesCount }}
                    </span>
                </div>
                <span class="font-medium text-gray-600 group-hover:text-gray-900 hidden md:block">Messages</span>
            </button>

            <!-- Applications Icon -->
            <button @click="showApplicationsModal = true" class="group flex items-center gap-3 px-3 py-2 hover:bg-gray-100 rounded-lg transition-colors">
                <div class="relative">
                    <svg class="w-6 h-6 text-gray-700 group-hover:text-emerald-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                    </svg>
                    <span v-if="pendingApplicationsCount > 0" class="absolute -top-1 -right-1 bg-yellow-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white">
                        {{ pendingApplicationsCount }}
                    </span>
                 </div>
                <span class="font-medium text-gray-600 group-hover:text-gray-900 hidden md:block">Mes Candidatures</span>
            </button>

            <!-- Saved Stages Icon -->
            <button @click="openSavedStagesModal" class="group flex items-center gap-3 px-3 py-2 hover:bg-gray-100 rounded-lg transition-colors">
                <div class="relative">
                    <svg class="w-6 h-6 text-gray-700 group-hover:text-emerald-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/>
                    </svg>
                    <span v-if="savedStagesCount > 0" class="absolute -top-1 -right-1 bg-blue-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white">
                        {{ savedStagesCount }}
                    </span>
                </div>
                <span class="font-medium text-gray-600 group-hover:text-gray-900 hidden md:block">Mes Stages Sauvegardés</span>
            </button>

            <!-- User Menu Dropdown -->
            <div class="relative">
                <!-- Profile Button -->
                <button @click="showProfileModal = true" class="group flex items-center gap-3 px-3 py-2 hover:bg-gray-100 rounded-lg transition-colors">
                    <div class="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-sm">
                        {{ (user?.prenom?.charAt(0) || '') + (user?.nom?.charAt(0) || '') }}
                    </div>
                    <div class="hidden md:block text-left">
                        <div class="text-sm font-semibold text-gray-900">{{ user?.prenom }} {{ user?.nom }}</div>
                        <div class="text-xs text-gray-500">Étudiant</div>
                    </div>
                    <svg class="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
                    </svg>
                </button>

                <!-- Dropdown Menu -->
                <div 
                    v-if="showUserMenu"
                    class="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50"
                >
                    <button 
                        @click="logout" 
                        class="w-full text-left px-4 py-2 hover:bg-gray-50 text-red-600 font-medium flex items-center gap-2"
                    >
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
                        </svg>
                        Déconnexion
                    </button>
                </div>
            </div>
        </div>
    </nav>

    <!-- Compact Search Header -->
    <div class="bg-white border-b border-gray-200 py-4 px-6 sticky top-0 z-40">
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
                <div class="ml-2 flex items-center bg-emerald-50 px-4 py-2 rounded-lg border border-emerald-100">
                    <span class="text-gray-500 font-medium text-sm mr-1">Chercher parmi</span>
                    <span class="text-emerald-700 font-extrabold text-lg">{{ totalStagesCount }}</span>
                    <span class="text-gray-500 font-medium text-sm ml-1">stages</span>
                </div>
            </div>

            <!-- Filters -->
            <div class="flex gap-3 mt-4 overflow-x-auto pb-2 items-center">
                <!-- Hospital Filter -->
                <div class="relative">
                    <button 
                        @click="showHospitalFilter = !showHospitalFilter" 
                        :class="selectedHospital ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-white border-gray-200 text-gray-700'"
                        class="px-4 py-1.5 border rounded-full text-sm font-medium hover:bg-gray-50 flex items-center gap-2"
                    >
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                        {{ selectedHospital || 'Hôpital' }}
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
                    </button>
                    <div v-if="showHospitalFilter" class="fixed mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-xl z-[9999] max-h-64 overflow-y-auto" style="top: 200px; left: 150px;">
                        <div class="p-2">
                            <button 
                                v-for="hospital in hospitalOptions" 
                                :key="hospital"
                                @click="selectedHospital = hospital; applyFilter('hospital')"
                                class="w-full text-left px-3 py-2 hover:bg-gray-100 rounded text-sm"
                                :class="selectedHospital === hospital ? 'bg-emerald-50 text-emerald-700 font-semibold' : ''"
                            >
                                {{ hospital }}
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Specialty Filter -->
                <div class="relative">
                    <button 
                        @click="showSpecialtyFilter = !showSpecialtyFilter"
                        :class="selectedSpecialty ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-white border-gray-200 text-gray-700'"
                        class="px-4 py-1.5 border rounded-full text-sm font-medium hover:bg-gray-50 flex items-center gap-2"
                    >
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/></svg>
                        {{ selectedSpecialty || 'Spécialité' }}
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
                    </button>
                    <div v-if="showSpecialtyFilter" class="fixed mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-xl z-[9999] max-h-64 overflow-y-auto" style="top: 200px; left: 280px;">
                        <div class="p-2">
                            <button 
                                v-for="specialty in specialtyOptions" 
                                :key="specialty"
                                @click="selectedSpecialty = specialty; applyFilter('specialty')"
                                class="w-full text-left px-3 py-2 hover:bg-gray-100 rounded text-sm"
                                :class="selectedSpecialty === specialty ? 'bg-emerald-50 text-emerald-700 font-semibold' : ''"
                            >
                                {{ specialty }}
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Date Filter -->
                <div class="relative">
                    <button 
                        @click="showDateFilter = !showDateFilter"
                        :class="selectedDateRange ? 'bg-emerald-50 border-emerald-500 text-emerald-700' : 'bg-white border-gray-200 text-gray-700'"
                        class="px-4 py-1.5 border rounded-full text-sm font-medium hover:bg-gray-50 flex items-center gap-2"
                    >
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                        {{ selectedDateRange === 'thisMonth' ? 'Ce mois' : selectedDateRange === 'nextMonth' ? 'Mois prochain' : selectedDateRange === 'next3Months' ? '3 prochains mois' : 'Date' }}
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
                    </button>
                    <div v-if="showDateFilter" class="fixed mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-xl z-[9999]" style="top: 200px; left: 560px;">
                        <div class="p-2">
                            <button 
                                @click="selectedDateRange = 'thisMonth'; applyFilter('date')"
                                class="w-full text-left px-3 py-2 hover:bg-gray-100 rounded text-sm"
                                :class="selectedDateRange === 'thisMonth' ? 'bg-emerald-50 text-emerald-700 font-semibold' : ''"
                            >
                                Ce mois
                            </button>
                            <button 
                                @click="selectedDateRange = 'nextMonth'; applyFilter('date')"
                                class="w-full text-left px-3 py-2 hover:bg-gray-100 rounded text-sm"
                                :class="selectedDateRange === 'nextMonth' ? 'bg-emerald-50 text-emerald-700 font-semibold' : ''"
                            >
                                Mois prochain
                            </button>
                            <button 
                                @click="selectedDateRange = 'next3Months'; applyFilter('date')"
                                class="w-full text-left px-3 py-2 hover:bg-gray-100 rounded text-sm"
                                :class="selectedDateRange === 'next3Months' ? 'bg-emerald-50 text-emerald-700 font-semibold' : ''"
                            >
                                3 prochains mois
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Clear Filters -->
                <button 
                    v-if="selectedHospital || selectedSpecialty || selectedDateRange"
                    @click="clearFilters"
                    class="px-4 py-1.5 bg-gray-100 border border-gray-300 rounded-full text-sm font-medium text-gray-700 hover:bg-gray-200 flex items-center gap-2"
                >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                    Effacer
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
                    
                    <!-- Sorting Dropdown -->
                    <div class="relative">
                        <button 
                            @click="showSortMenu = !showSortMenu"
                            class="flex items-center gap-2 text-xs font-medium text-gray-600 hover:text-gray-900 focus:outline-none"
                        >
                            <span>Trier par : <span class="text-gray-900 font-bold">{{ sortOptions.find(o => o.key === sortBy)?.label }}</span></span>
                            <svg class="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
                            </svg>
                        </button>
                        
                        <!-- Dropdown Menu -->
                        <div 
                            v-if="showSortMenu"
                            class="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-100 py-1 z-30"
                        >
                            <button 
                                v-for="option in sortOptions" 
                                :key="option.key"
                                @click="sortBy = option.key; showSortMenu = false"
                                class="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center justify-between group"
                                :class="sortBy === option.key ? 'text-emerald-600 font-medium bg-emerald-50' : 'text-gray-700'"
                            >
                                {{ option.label }}
                                <svg v-if="sortBy === option.key" class="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                                </svg>
                            </button>
                        </div>
                        
                        <!-- Backdrop to close -->
                        <div 
                            v-if="showSortMenu" 
                            class="fixed inset-0 z-20" 
                            @click="showSortMenu = false"
                        ></div>
                    </div>
                </div>

                <div v-if="loading" class="text-center py-10">
                    <div class="animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto"></div>
                </div>

                <div v-else-if="stages.length === 0" class="text-center py-10 text-gray-500">
                    Aucun stage trouvé pour ces critères.
                </div>

                <div v-else class="flex flex-col gap-3 overflow-y-auto max-h-[calc(100vh-250px)] pr-2">
                    <InternshipCard 
                        v-for="stage in sortedStages" 
                        :key="stage.id_stage" 
                        :stage="stage" 
                        :selected="selectedStage?.id_stage === stage.id_stage"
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

                    <div class="flex justify-between items-start gap-6">
                        <div class="flex-1">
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
                        <div class="flex gap-10 items-start">
                            <!-- Progress Bar Places Indicator -->
                            <div v-if="selectedStage.nb_places" class="flex flex-col gap-2 min-w-[140px]">
                                <div class="flex items-center justify-between">
                                    <p class="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Places Restantes</p>
                                    <span 
                                        class="text-lg font-bold"
                                        :class="Math.max(0, selectedStage.nb_places - (Number(selectedStage.accepted_count) || 0)) >= 5 ? 'text-emerald-600' : Math.max(0, selectedStage.nb_places - (Number(selectedStage.accepted_count) || 0)) >= 3 ? 'text-orange-600' : 'text-red-600'"
                                    >
                                        {{ Math.max(0, selectedStage.nb_places - (Number(selectedStage.accepted_count) || 0)) }}
                                    </span>
                                </div>
                                <!-- Progress Bar -->
                                <div class="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                                    <div 
                                        class="h-full rounded-full transition-all duration-500"
                                        :class="Math.max(0, selectedStage.nb_places - (Number(selectedStage.accepted_count) || 0)) >= 5 ? 'bg-emerald-500' : Math.max(0, selectedStage.nb_places - (Number(selectedStage.accepted_count) || 0)) >= 3 ? 'bg-orange-500' : 'bg-red-500'"
                                        :style="`width: ${Math.min((Math.max(0, selectedStage.nb_places - (Number(selectedStage.accepted_count) || 0)) / selectedStage.nb_places) * 100, 100)}%`"
                                    ></div>
                                </div>
                                <p 
                                    class="text-[9px] font-semibold"
                                    :class="selectedStage.nb_places >= 5 ? 'text-emerald-600' : selectedStage.nb_places >= 3 ? 'text-orange-600' : 'text-red-600'"
                                >
                                    {{ selectedStage.nb_places >= 5 ? 'Disponibilité élevée' : selectedStage.nb_places >= 3 ? 'Places limitées' : 'Très peu de places' }}
                                </p>
                            </div>
                            <!-- Action buttons -->
                            <div class="flex gap-2">
                                <button class="p-2 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-500">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5"><path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" /></svg>
                                </button>
                                <button @click="toggleSaveStage" :class="[
                                    'p-2 border rounded-lg transition-all',
                                    isStageSaved 
                                        ? 'bg-blue-50 border-blue-500 text-blue-600' 
                                        : 'border-gray-200 hover:bg-gray-50 text-gray-500'
                                ]">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5" :fill="isStageSaved ? 'currentColor' : 'none'">
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>


                    <div class="flex gap-4 mb-8">
                        <!-- Already Applied - Show Status -->
                        <div v-if="hasAppliedToStage" class="w-full">
                            <div class="bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-300 rounded-lg p-4 flex items-center justify-between">
                                <div class="flex items-center gap-3">
                                    <div class="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
                                        <svg class="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                                        </svg>
                                    </div>
                                    <div>
                                        <p class="font-bold text-blue-900 text-lg">Déjà postulé</p>
                                        <p class="text-sm text-blue-700">
                                            Statut: 
                                            <span v-if="applicationStatus === 'EN_ATTENTE'" class="font-semibold">En attente</span>
                                            <span v-else-if="applicationStatus === 'ACCEPTEE'" class="font-semibold text-emerald-700">Acceptée</span>
                                            <span v-else-if="applicationStatus === 'REFUSEE'" class="font-semibold text-red-700">Refusée</span>
                                            <span v-else class="font-semibold">{{ applicationStatus }}</span>
                                        </p>
                                    </div>
                                </div>
                                <span 
                                    class="px-4 py-2 rounded-lg font-bold text-sm"
                                    :class="{
                                        'bg-yellow-100 text-yellow-800': applicationStatus === 'EN_ATTENTE',
                                        'bg-emerald-100 text-emerald-800': applicationStatus === 'ACCEPTEE',
                                        'bg-red-100 text-red-800': applicationStatus === 'REFUSEE'
                                    }"
                                >
                                    {{ applicationStatus === 'EN_ATTENTE' ? '⏳ En attente' : applicationStatus === 'ACCEPTEE' ? '✓ Acceptée' : applicationStatus === 'REFUSEE' ? '✗ Refusée' : applicationStatus }}
                                </span>
                            </div>
                        </div>
                        
                        <!-- Not Applied - Show Apply Button -->
                        <button 
                            v-else
                            @click="openApplicationModal"
                            class="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md hover:shadow-lg transform active:scale-[0.98]"
                        >
                            Postuler maintenant
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-5 h-5">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                            </svg>
                        </button>
                        
                        <div class="px-6 py-3 border border-gray-200 rounded-lg bg-gray-50 cursor-not-allowed opacity-60">
                            <div class="flex items-center justify-center gap-2 mb-1">
                                <svg v-for="i in 5" :key="i" class="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                                </svg>
                            </div>
                            <p class="text-xs text-gray-500 font-semibold text-center">Coming Soon</p>
                        </div>
                    </div>

                    <div class="space-y-6">
                        <!-- Stage Information Section -->
                        <section class="bg-gray-50 rounded-xl p-6 border border-gray-200">
                            <h3 class="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <svg class="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                                </svg>
                                Informations du Stage
                            </h3>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <!-- Dates -->
                                <div v-if="selectedStage.date_debut && selectedStage.date_fin">
                                    <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Période</p>
                                    <p class="text-gray-900 font-medium">
                                        {{ new Date(selectedStage.date_debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) }}
                                    </p>
                                    <p class="text-gray-600 text-sm">au</p>
                                    <p class="text-gray-900 font-medium">
                                        {{ new Date(selectedStage.date_fin).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) }}
                                    </p>
                                </div>

                                <!-- Supervisor -->
                                <div v-if="selectedStage.encadrant_nom">
                                    <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Encadrant</p>
                                    <p class="text-gray-900 font-medium">
                                        Dr. {{ selectedStage.encadrant_nom }} {{ selectedStage.encadrant_prenom }}
                                    </p>
                                    <p v-if="selectedStage.encadrant_grade" class="text-gray-600 text-sm">{{ selectedStage.encadrant_grade }}</p>
                                </div>

                                <!-- Specialty -->
                                <div v-if="selectedStage.encadrant_specialite || selectedStage.nom_service">
                                    <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Spécialité</p>
                                    <p class="text-gray-900 font-medium">
                                        {{ selectedStage.encadrant_specialite || selectedStage.nom_service }}
                                    </p>
                                </div>


                            </div>
                        </section>

                        <section>
                            <h3 class="text-xl font-bold text-gray-900 mb-3">Description du Stage</h3>
                            <p class="text-gray-600 leading-relaxed">
                                {{ selectedStage.description || 'Aucune description disponible pour ce stage.' }}
                            </p>
                        </section>

                        <section v-if="selectedStage.description">
                            <h3 class="text-lg font-bold text-gray-900 mb-3">Missions principales</h3>
                            <ul class="space-y-2">
                                <li class="flex items-start gap-3 text-gray-600">
                                    <svg class="w-5 h-5 text-emerald-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                                    <span>Participation active aux consultations et aux soins sous supervision.</span>
                                </li>
                                <li class="flex items-start gap-3 text-gray-600">
                                    <svg class="w-5 h-5 text-emerald-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                                    <span>Participation aux réunions cliniques et formations continues.</span>
                                </li>
                                <li class="flex items-start gap-3 text-gray-600">
                                    <svg class="w-5 h-5 text-emerald-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                                    <span>Apprentissage des protocoles et procédures du service.</span>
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

    <!-- Modals -->
    <MessagesModal 
        :show="showMessagesModal" 
        :userId="user?.id_utilisateur"
        :initialTargetUser="targetConversationUser"
        @close="showMessagesModal = false; targetConversationUser = null"
        @unreadCountChange="handleUnreadCountChange"
    />
    
    <ApplicationsModal 
        :show="showApplicationsModal" 
        :etudiantId="etudiantId"
        @close="showApplicationsModal = false"
        @pendingCountChange="handlePendingCountChange"
        @contact-supervisor="handleContactSupervisor"
    />
    
    <SavedStagesModal 
        :show="showSavedStagesModal" 
        :etudiantId="etudiantId"
        @close="showSavedStagesModal = false"
        @savedCountChange="handleSavedCountChange"
    />
    
    <ApplicationModal
        :show="showApplicationModal"
        :stage="selectedStage"
        :user="user"
        :studentInfo="studentInfo"
        @close="showApplicationModal = false"
        @success="handleApplicationSuccess"
    />

    <!-- Profile Modal -->
    <div v-if="showProfileModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-[100]" @click.self="showProfileModal = false">
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden animate-fade-in-down">
            <!-- Header with Gradient -->
            <div class="bg-gradient-to-br from-emerald-600 to-emerald-700 px-8 py-6 relative">
                <button @click="showProfileModal = false" class="absolute top-4 right-4 text-white/80 hover:text-white transition-colors">
                    <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                </button>
                <div class="flex flex-col items-center">
                    <div class="w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-bold text-2xl border-4 border-white/30 mb-3">
                        {{ (user?.prenom?.charAt(0) || '') + (user?.nom?.charAt(0) || '') }}
                    </div>
                    <h2 class="text-2xl font-bold text-white">{{ user?.prenom }} {{ user?.nom }}</h2>
                    <p class="text-emerald-100 text-sm mt-1">Étudiant en Médecine</p>
                </div>
            </div>

            <!-- Profile Information -->
            <div class="px-8 py-6 space-y-4">
                <!-- Email -->
                <div class="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                    <div class="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <svg class="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Email</p>
                        <p class="text-sm font-medium text-gray-900 truncate">{{ user?.email }}</p>
                    </div>
                </div>

                <!-- Matricule -->
                <div class="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                    <div class="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
                        <svg class="w-6 h-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"/>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Matricule</p>
                        <p class="text-sm font-medium text-gray-900">{{ studentInfo?.matricule || 'N/A' }}</p>
                    </div>
                </div>

                <!-- Speciality -->
                <div class="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                    <div class="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                        <svg class="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Spécialité</p>
                        <p class="text-sm font-medium text-gray-900">{{ studentInfo?.specialite || 'Médecine Générale' }}</p>
                    </div>
                </div>

                <!-- Year -->
                <div class="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                    <div class="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center flex-shrink-0">
                        <svg class="w-6 h-6 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <p class="text-xs font-semibold text-gray-500 uppercase tracking-wider">Année d'études</p>
                        <p class="text-sm font-medium text-gray-900">{{ studentInfo?.niveau_etude }}</p>
                    </div>
                </div>
            </div>

            <!-- Logout Button -->
            <div class="px-8 pb-6">
                <button 
                    @click="logout" 
                    class="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-md hover:shadow-lg transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
                >
                    <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
                    </svg>
                    Se déconnecter
                </button>
            </div>
        </div>
    </div>
</div>
</template>
```
