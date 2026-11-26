<script setup>
import { ref, watch, defineEmits } from 'vue'
import axios from '../utils/axios'

const props = defineProps({
  show: Boolean,
  etudiantId: Number
})

const emit = defineEmits(['close', 'savedCountChange'])

const savedStages = ref([])
const loading = ref(true)

const fetchSavedStages = async () => {
  if (!props.etudiantId) return
  
  loading.value = true
  try {
    const response = await axios.get(`/saved-stages/etudiant/${props.etudiantId}`)
    savedStages.value = response.data
    emit('savedCountChange', savedStages.value.length)
  } catch (error) {
    console.error('Error fetching saved stages:', error)
  } finally {
    loading.value = false
  }
}

const removeSavedStage = async (stageId) => {
  try {
    await axios.delete(`/saved-stages/${props.etudiantId}/${stageId}`)
    await fetchSavedStages()
  } catch (error) {
    console.error('Error removing saved stage:', error)
  }
}

watch(() => props.show, (newVal) => {
  if (newVal && props.etudiantId) {
    fetchSavedStages()
  }
})
</script>

<template>
<div v-if="show" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" @click.self="emit('close')">
  <div class="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[80vh] flex flex-col" @click.stop>
    
    <!-- Header -->
    <div class="flex justify-between items-center p-6 border-b">
      <h2 class="text-2xl font-bold text-gray-900">Stages Sauvegardés</h2>
      <button @click="emit('close')" class="text-gray-400 hover:text-gray-600">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    </div>

    <!-- Content -->
    <div class="flex-1 overflow-y-auto p-6">
      <div v-if="loading" class="text-center py-10">
        <div class="animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto"></div>
      </div>

      <div v-else-if="savedStages.length === 0" class="text-center py-10 text-gray-500">
        <svg class="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/>
        </svg>
        <p class="text-lg font-medium">Aucun stage sauvegardé</p>
        <p class="text-sm mt-2">Cliquez sur l'icône de signet pour sauvegarder des stages</p>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div 
          v-for="stage in savedStages" 
          :key="stage.id_stage"
          class="bg-white border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow relative"
        >
          <!-- Remove button -->
          <button 
            @click="removeSavedStage(stage.id_stage)"
            class="absolute top-3 right-3 p-1 text-gray-400 hover:text-red-500 transition-colors"
            title="Retirer des sauvegardes"
          >
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/>
            </svg>
          </button>

          <h3 class="text-lg font-bold text-gray-900 mb-2 pr-8">{{ stage.titre }}</h3>
          <p class="text-sm text-gray-600 mb-3">{{ stage.nom_hopital }} • {{ stage.lieu }}</p>
          
          <div class="space-y-1 text-sm">
            <div class="flex items-center gap-2 text-gray-600">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
              <span>{{ new Date(stage.date_debut).toLocaleDateString('fr-FR') }} - {{ new Date(stage.date_fin).toLocaleDateString('fr-FR') }}</span>
            </div>
            <div class="flex items-center gap-2 text-gray-600">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/>
              </svg>
              <span>{{ stage.nb_places }} places disponibles</span>
            </div>
          </div>

          <p class="text-sm text-gray-500 mt-3 line-clamp-2">{{ stage.description }}</p>
          
          <div class="mt-4 pt-4 border-t">
            <button class="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-2 rounded-lg transition-colors">
              Postuler maintenant
            </button>
          </div>
        </div>
      </div>
    </div>

  </div>
</div>
</template>
