<script setup>
import { ref, onMounted, computed, defineEmits, watch } from 'vue'
import axios from '../utils/axios'

const props = defineProps({
  show: Boolean,
  etudiantId: Number
})


const emit = defineEmits(['close', 'pendingCountChange', 'contact-supervisor'])


const candidatures = ref([])
const activeTab = ref('EN_ATTENTE')
const loading = ref(true)
const showCancelDialog = ref(false)
const candidateToCancel = ref(null)
const isCancelling = ref(false)

const tabs = [
  { key: 'EN_ATTENTE', label: 'En Cours', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', iconPath: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
  { key: 'ACCEPTEE', label: 'Acceptées', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', iconPath: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
  { key: 'REFUSEE', label: 'Refusées', color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200', iconPath: 'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z' }
]

const filteredCandidatures = computed(() => {
  return candidatures.value.filter(c => c.statut === activeTab.value)
})

const fetchCandidatures = async () => {
  if (!props.etudiantId) return
  
  loading.value = true
  try {
    const response = await axios.get('/applications/student')
    candidatures.value = response.data
    
    // Emit pending count
    const pendingCount = candidatures.value.filter(c => c.statut === 'EN_ATTENTE').length
    emit('pendingCountChange', pendingCount)
  } catch (error) {
    console.error('Error fetching candidatures:', error)
  } finally {
    loading.value = false
  }
}

const getStatusBadge = (statut) => {
  const tab = tabs.find(t => t.key === statut)
  return tab || tabs[0]
}

const confirmCancel = (candidature) => {
  candidateToCancel.value = candidature
  showCancelDialog.value = true
}

const cancelApplication = async () => {
  if (!candidateToCancel.value) return
  isCancelling.value = true
  try {
    await axios.delete(`/applications/${candidateToCancel.value.id_candidature}`)
    showCancelDialog.value = false
    candidateToCancel.value = null
    // Refresh the list
    await fetchCandidatures()
    
    // Show success feedback (could be a toast, but using alert/logging for now as in original)
    // Ideally we would integrate a toast system here if available
  } catch (error) {
    console.error('Error canceling application:', error)
    // alert('Erreur lors de l\'annulation de la candidature')
  } finally {
    isCancelling.value = false
  }
}

// Watch for modal opening
watch(() => props.show, (newVal) => {
  if (newVal) {
    fetchCandidatures()
  }
})

onMounted(() => {
  if (props.show) {
    fetchCandidatures()
  }
})
</script>

<template>
<div v-if="show" class="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center z-50 transition-all duration-300" @click.self="emit('close')">
  <div class="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden transform transition-all scale-100">
    
    <!-- Premium Header -->
    <div class="relative bg-white border-b border-gray-100 p-6 flex justify-between items-center z-10">
      <div>
        <h2 class="text-2xl font-bold text-gray-900 tracking-tight">Historique des Candidatures</h2>
        <p class="text-sm text-gray-500 mt-1">Suivez l'état de vos demandes de stage</p>
      </div>
      <button 
        @click="emit('close')" 
        class="p-2 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
      >
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    </div>

    <!-- Modern Tabs -->
    <div class="px-6 pt-2 bg-white border-b border-gray-100">
      <div class="flex gap-6">
        <button 
          v-for="tab in tabs" 
          :key="tab.key"
          @click="activeTab = tab.key"
          class="relative pb-4 pt-2 font-medium text-sm transition-all duration-200 outline-none group"
          :class="activeTab === tab.key ? 'text-gray-900' : 'text-gray-500 hover:text-gray-700'"
        >
          <div class="flex items-center gap-2">
            <span>{{ tab.label }}</span>
            <span 
              class="text-xs px-2 py-0.5 rounded-full transition-colors"
              :class="activeTab === tab.key ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 group-hover:bg-gray-200'"
            >
              {{ candidatures.filter(c => c.statut === tab.key).length }}
            </span>
          </div>
          <!-- Active Indicator -->
          <div 
            class="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-500 transform transition-transform duration-300 origin-left"
            :class="activeTab === tab.key ? 'scale-x-100' : 'scale-x-0'"
          ></div>
        </button>
      </div>
    </div>

    <!-- Content Area -->
    <div class="flex-1 overflow-y-auto bg-gray-50/50 p-6 relative">
      <div v-if="loading" class="absolute inset-0 flex items-center justify-center bg-white/50 backdrop-blur-sm z-20">
        <div class="animate-spin h-8 w-8 border-3 border-emerald-500 border-t-transparent rounded-full"></div>
      </div>

      <div v-else-if="filteredCandidatures.length === 0" class="h-full flex flex-col items-center justify-center text-center py-12">
        <div class="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <svg class="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" :d="getStatusBadge(activeTab).iconPath" />
            </svg>
        </div>
        <h3 class="text-lg font-semibold text-gray-900 mb-1">Aucune candidature</h3>
        <p class="text-gray-500 max-w-xs mx-auto">
          Vous n'avez aucune candidature {{ activeTab === 'EN_ATTENTE' ? 'en cours de traitement' : activeTab === 'ACCEPTEE' ? 'acceptée pour le moment' : 'refusée' }}.
        </p>
      </div>

      <div v-else class="space-y-4">
        <div 
          v-for="cand in filteredCandidatures" 
          :key="cand.id_candidature"
          class="bg-white rounded-xl p-5 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-300 group relative overflow-hidden"
        >
          <!-- Status Line (Left Border) -->
          <div 
            class="absolute left-0 top-0 bottom-0 w-1"
            :class="cand.statut === 'EN_ATTENTE' ? 'bg-amber-400' : cand.statut === 'ACCEPTEE' ? 'bg-emerald-500' : 'bg-rose-400'"
          ></div>

          <div class="flex flex-col md:flex-row justify-between items-start gap-4 pl-3">
            <!-- Main Info -->
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between mb-2">
                 <div>
                    <h3 class="text-lg font-bold text-gray-900 group-hover:text-emerald-600 transition-colors truncate pr-4">
                      {{ cand.stage_titre }}
                    </h3>
                    <div class="flex items-center gap-2 text-sm text-gray-600 mt-1">
                      <svg class="w-4 h-4 flex-shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                      </svg>
                      <span class="font-medium">{{ cand.nom_hopital }}</span>
                      <span class="text-gray-300">•</span>
                      <span class="text-gray-500">{{ cand.lieu }}</span>
                    </div>
                 </div>
                 
                 <div class="md:hidden">
                    <span 
                      class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border"
                      :class="[
                        getStatusBadge(cand.statut).bg,
                        getStatusBadge(cand.statut).color,
                        getStatusBadge(cand.statut).border
                      ]"
                    >
                      {{ getStatusBadge(cand.statut).label }}
                    </span>
                 </div>
              </div>

              <!-- Details Grid -->
              <div class="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-y-3 gap-x-6 text-sm">
                <!-- Date -->
                <div class="flex items-start gap-2">
                   <svg class="w-4 h-4 text-emerald-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                   <div>
                     <p class="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">Période</p>
                     <p class="text-gray-700 font-medium">
                       {{ new Date(cand.date_debut).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }) }} - 
                       {{ new Date(cand.date_fin).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }) }}
                     </p>
                   </div>
                </div>
                
                <!-- Applied Date -->
                <div class="flex items-start gap-2">
                   <svg class="w-4 h-4 text-blue-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                   <div>
                     <p class="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">Postulé le</p>
                     <p class="text-gray-700 font-medium">
                       {{ new Date(cand.date_candidature).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) }}
                     </p>
                   </div>
                </div>

                <!-- Supervisor -->
                <div v-if="cand.encadrant_nom" class="flex items-start gap-2">
                   <svg class="w-4 h-4 text-purple-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                   <div>
                     <p class="text-xs text-gray-400 font-medium uppercase tracking-wider mb-1">Encadrant</p>
                     <p class="text-gray-700 font-medium truncate">Dr. {{ cand.encadrant_nom }}</p>
                   </div>
                </div>
              </div>

              <!-- Attachments / Motivation -->
               <div class="mt-4 flex flex-wrap gap-2">
                  <a 
                    v-if="cand.cv_path"
                    :href="`http://localhost:3000/uploads/applications/${cand.cv_path}`" 
                    target="_blank"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 text-gray-600 text-xs font-medium rounded-lg border border-gray-200 hover:bg-white hover:border-emerald-300 hover:text-emerald-600 transition-all"
                  >
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                    Mon CV
                  </a>
                  
                  <div v-if="cand.message_motivation" class="relative group/tooltip">
                     <span class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 text-xs font-medium rounded-lg border border-blue-100 cursor-help">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"/></svg>
                        Motivation
                     </span>
                     <div class="absolute bottom-full left-0 mb-2 w-64 p-3 bg-gray-900 text-white text-xs rounded-lg shadow-xl opacity-0 invisible group-hover/tooltip:opacity-100 group-hover/tooltip:visible transition-all z-50 pointer-events-none">
                        {{ cand.message_motivation }}
                        <div class="absolute top-full left-4 -mt-1 border-4 border-transparent border-t-gray-900"></div>
                     </div>
                  </div>
               </div>
            </div>

            <!-- Right Side: Status Badge & Actions -->
            <div class="flex flex-col items-end gap-3 min-w-[120px]">
               <span 
                 class="hidden md:inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border shadow-sm"
                 :class="[
                   getStatusBadge(cand.statut).bg,
                   getStatusBadge(cand.statut).color,
                   getStatusBadge(cand.statut).border
                 ]"
               >
                 <svg class="w-3.5 h-3.5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="getStatusBadge(cand.statut).iconPath" />
                 </svg>
                 {{ getStatusBadge(cand.statut).label }}
               </span>

               <!-- Cancel Button -->
               <button
                 v-if="cand.statut === 'EN_ATTENTE'"
                 @click="confirmCancel(cand)"
                 class="px-3 py-1.5 text-xs font-medium text-rose-600 bg-rose-50 border border-rose-100 rounded-lg hover:bg-rose-100 hover:border-rose-200 hover:shadow-sm transition-all flex items-center gap-1.5 w-full justify-center md:w-auto mt-2 md:mt-0"
               >
                 <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                 Annuler
                 Annuler
               </button>

               <!-- Contact Button -->
               <button
                 @click="emit('contact-supervisor', cand)"
                 class="px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-100 rounded-lg hover:bg-blue-100 hover:border-blue-200 hover:shadow-sm transition-all flex items-center gap-1.5 w-full justify-center md:w-auto mt-2 md:mt-0"
               >
                 <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                 Contacter
               </button>
            </div>
          </div>

          <!-- Doctor's Response Section -->
          <div v-if="cand.message_reponse" class="mt-4 pt-4 border-t border-gray-100 flex gap-3">
             <div class="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0 text-purple-600">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-3.582 8-8 8a8.001 8.001 0 01-7.938-6H5a2 2 0 000 4v1a2 2 0 002 2h2.76A8.001 8.001 0 012 12C2 7.582 5.582 4 10 4s8 3.582 8 8z"/></svg>
             </div>
             <div>
                <p class="text-xs font-bold text-gray-900 mb-1">Réponse du responsable</p>
                <p class="text-sm text-gray-600 bg-purple-50 p-3 rounded-lg rounded-tl-none inline-block border border-purple-100">
                   {{ cand.message_reponse }}
                </p>
                <p v-if="cand.date_reponse" class="text-[10px] text-gray-400 mt-1 pl-1">
                   Reçu le {{ new Date(cand.date_reponse).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }}
                </p>
             </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Enhanced Confirmation Dialog -->
    <div v-if="showCancelDialog" class="absolute inset-0 z-[60] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-gray-900/40 backdrop-blur-[2px]" @click="showCancelDialog = false"></div>
      <div class="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl relative transform transition-all scale-100 border border-gray-100">
        
        <div class="w-12 h-12 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4 border-4 border-rose-50">
          <svg class="w-6 h-6 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
          </svg>
        </div>
        
        <h3 class="text-xl font-bold text-gray-900 text-center mb-2">Annuler la candidature ?</h3>
        <p class="text-sm text-gray-500 text-center mb-6">
          Voulez-vous vraiment retirer votre candidature pour <span class="font-semibold text-gray-800">{{ candidateToCancel?.stage_titre }}</span> ? Cette action est irréversible.
        </p>
        
        <div class="grid grid-cols-2 gap-3">
          <button
            @click="showCancelDialog = false"
            class="px-4 py-2.5 border border-gray-200 rounded-xl font-semibold text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
          >
            Non, retour
          </button>
          <button
            @click="cancelApplication"
            :disabled="isCancelling"
            class="px-4 py-2.5 bg-rose-600 text-white rounded-xl font-semibold hover:bg-rose-700 shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
          >
            <span v-if="isCancelling" class="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
            {{ isCancelling ? 'Annulation...' : 'Oui, annuler' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</div>
</template>
