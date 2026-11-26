<script setup>
import { computed } from 'vue'

const props = defineProps({
  stage: {
    type: Object,
    required: true
  },
  selected: {
    type: Boolean,
    default: false
  },
  studentYear: {
    type: Number,
    default: null
  }
})

// Tag logic
const isNew = computed(() => {
  // Consider "new" if created within last 7 days
  if (!props.stage.date_debut) return false
  const stageDate = new Date(props.stage.date_debut)
  const now = new Date()
  const daysDiff = (now - stageDate) / (1000 * 60 * 60 * 24)
  return daysDiff < 7
})

const isLimited = computed(() => (props.stage.nb_places || 0) < 3)

const isRecommended = computed(() => {
  // Could be based on student's specialty match or other criteria
  // For now, using a simple heuristic
  return props.stage.nb_places >= 5
})

// Year matching logic
const isMatchingYear = computed(() => {
  if (!props.studentYear || !props.stage.annee_requise) return false
  return props.studentYear === props.stage.annee_requise
})

const yearLabel = computed(() => {
  if (!props.stage.annee_requise) return 'Toutes années'
  const yearNames = {
    1: '1ère année',
    2: '2ème année',
    3: '3ème année',
    4: '4ème année',
    5: '5ème année',
    6: '6ème année'
  }
  return yearNames[props.stage.annee_requise] || `Année ${props.stage.annee_requise}`
})

// Format dates for display
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

const dateRange = computed(() => {
  if (!props.stage.date_debut || !props.stage.date_fin) return ''
  return `Du ${formatDate(props.stage.date_debut)} au ${formatDate(props.stage.date_fin)}`
})

const supervisorName = computed(() => {
  if (!props.stage.encadrant_nom || !props.stage.encadrant_prenom) return null
  return `Dr. ${props.stage.encadrant_nom} ${props.stage.encadrant_prenom}`
})

const specialty = computed(() => {
  return props.stage.encadrant_specialite || props.stage.nom_service || null
})
</script>

<template>
  <div 
    class="bg-white rounded-xl border p-5 cursor-pointer transition-all hover:shadow-md relative"
    :class="selected ? 'border-emerald-500 ring-1 ring-emerald-500 shadow-sm' : 'border-gray-200'"
  >
    <!-- Tags Header -->
    <div class="flex flex-wrap gap-2 mb-3">
        <span v-if="isMatchingYear" class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 flex items-center gap-1">
            <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
            Pour vous
        </span>
        <span v-if="isRecommended" class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-700">Recommandée</span>
        <span v-if="isNew" class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-700">Nouveau</span>
        <span v-if="isLimited" class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-700 flex items-center gap-1">
            <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            Places limitées
        </span>
    </div>

    <!-- Bookmark Icon -->
    <div class="absolute top-5 right-5 text-gray-300 hover:text-emerald-500">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
            <path stroke-linecap="round" stroke-linejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
        </svg>
    </div>

    <!-- Title and Specialty -->
    <h3 class="font-bold text-gray-900 text-lg pr-8">{{ stage.titre }}</h3>
    <p v-if="specialty" class="text-emerald-600 font-semibold text-sm mt-1">{{ specialty }}</p>
    <p class="text-gray-900 font-medium mt-1">{{ stage.nom_hopital || 'Hôpital inconnu' }}</p>
    
    <!-- Location -->
    <div class="flex items-center gap-1 mt-1 text-gray-500 text-sm">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4 text-gray-400">
             <path fill-rule="evenodd" d="M11.54 22.351l.07.04.028.016a.76.76 0 00.723 0l.028-.015.071-.041a16.975 16.975 0 001.144-.742 19.58 19.58 0 002.683-2.282c1.944-1.99 3.963-4.98 3.963-8.827a8.25 8.25 0 00-16.5 0c0 3.846 2.02 6.837 3.963 8.827a19.58 19.58 0 002.682 2.282 16.975 16.975 0 001.145.742zM12 13.5a3 3 0 100-6 3 3 0 000 6z" clip-rule="evenodd" />
        </svg>
        {{ stage.lieu }}
    </div>

    <!-- Supervisor -->
    <div v-if="supervisorName" class="flex items-center gap-1 mt-2 text-gray-600 text-sm">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4 text-gray-400">
            <path fill-rule="evenodd" d="M7.5 6a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM3.751 20.105a8.25 8.25 0 0116.498 0 .75.75 0 01-.437.695A18.683 18.683 0 0112 22.5c-2.786 0-5.433-.608-7.812-1.7a.75.75 0 01-.437-.695z" clip-rule="evenodd" />
        </svg>
        {{ supervisorName }}
    </div>

    <!-- Date Range -->
    <div v-if="dateRange" class="flex items-center gap-1 mt-2 text-gray-600 text-sm">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-4 h-4 text-gray-400">
            <path d="M12.75 12.75a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM7.5 15.75a.75.75 0 100-1.5.75.75 0 000 1.5zM8.25 17.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM9.75 15.75a.75.75 0 100-1.5.75.75 0 000 1.5zM10.5 17.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM12 15.75a.75.75 0 100-1.5.75.75 0 000 1.5zM12.75 17.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM14.25 15.75a.75.75 0 100-1.5.75.75 0 000 1.5zM15 17.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM16.5 15.75a.75.75 0 100-1.5.75.75 0 000 1.5zM15 12.75a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM16.5 13.5a.75.75 0 100-1.5.75.75 0 000 1.5z" />
            <path fill-rule="evenodd" d="M6.75 2.25A.75.75 0 017.5 3v1.5h9V3A.75.75 0 0118 3v1.5h.75a3 3 0 013 3v11.25a3 3 0 01-3 3H5.25a3 3 0 01-3-3V7.5a3 3 0 013-3H6V3a.75.75 0 01.75-.75zm13.5 9a1.5 1.5 0 00-1.5-1.5H5.25a1.5 1.5 0 00-1.5 1.5v7.5a1.5 1.5 0 001.5 1.5h13.5a1.5 1.5 0 001.5-1.5v-7.5z" clip-rule="evenodd" />
        </svg>
        {{ dateRange }}
    </div>

    <!-- Badges -->
    <div class="flex flex-wrap gap-2 mt-4">
        <span v-if="stage.nb_places > 0" class="px-2.5 py-1 bg-gray-100 text-gray-600 text-xs font-semibold rounded-md uppercase tracking-wide">{{ Math.max(0, stage.nb_places - (Number(stage.accepted_count) || 0)) }} places restantes</span>
        <span 
          :class="isMatchingYear ? 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300' : 'bg-blue-50 text-blue-700'" 
          class="px-2.5 py-1 text-xs font-semibold rounded-md uppercase tracking-wide"
        >
          {{ yearLabel }}
        </span>
    </div>
  </div>
</template>
