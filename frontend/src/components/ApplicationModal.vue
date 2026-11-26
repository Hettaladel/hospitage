<template>
  <Transition
    enter-active-class="transition ease-out duration-300"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition ease-in duration-200"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div v-if="show" class="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-[9999] p-4" @click="$emit('close')">
      <div class="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" @click.stop>
        <!-- Header -->
        <div class="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-2xl">
          <div class="flex items-center justify-between">
            <h2 class="text-2xl font-bold text-gray-900">Postuler au stage</h2>
            <button @click="$emit('close')" class="text-gray-400 hover:text-gray-600 transition-colors">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Content -->
        <div class="p-6 space-y-6">
          <!-- Stage Preview -->
          <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
            <h3 class="font-bold text-emerald-900 mb-2">{{ stage.titre }}</h3>
            <div class="text-sm text-emerald-700 space-y-1">
              <p>🏥 {{ stage.nom_hopital }}</p>
              <p v-if="stage.encadrant_nom">👨‍⚕️ Dr. {{ stage.encadrant_nom }} {{ stage.encadrant_prenom }}</p>
              <p v-if="stage.date_debut && stage.date_fin">
                📅 {{ formatDate(stage.date_debut) }} - {{ formatDate(stage.date_fin) }}
              </p>
            </div>
          </div>

          <!-- Auto-filled Student Info -->
          <div class="bg-gray-50 rounded-xl p-4">
            <h3 class="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3">Vos informations</h3>
            <div class="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span class="text-gray-500">Nom complet:</span>
                <p class="font-semibold text-gray-900">{{ user.prenom }} {{ user.nom }}</p>
              </div>
              <div>
                <span class="text-gray-500">Email:</span>
                <p class="font-semibold text-gray-900">{{ user.email }}</p>
              </div>
              <div>
                <span class="text-gray-500">Matricule:</span>
                <p class="font-semibold text-gray-900">{{ studentInfo.matricule || 'N/A' }}</p>
              </div>
              <div>
                <span class="text-gray-500">Année d'étude:</span>
                <p class="font-semibold text-gray-900">{{ studentInfo.niveau_etude || 'N/A' }}</p>
              </div>
            </div>
          </div>

          <!-- Application Form -->
          <form @submit.prevent="submitApplication" class="space-y-4">
            <!-- Motivation Letter -->
            <div>
              <label class="block text-sm font-bold text-gray-700 mb-2">
                Lettre de motivation <span class="text-red-500">*</span>
              </label>
              <textarea
                v-model="formData.lettre_motivation"
                rows="6"
                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all resize-none"
                placeholder="Expliquez pourquoi vous souhaitez effectuer ce stage... (200-500 mots recommandés)"
                required
              ></textarea>
              <p class="text-xs text-gray-500 mt-1">{{ wordCount }} mots</p>
            </div>

            <!-- CV Upload -->
            <div>
              <label class="block text-sm font-bold text-gray-700 mb-2">
                CV (PDF uniquement)
              </label>
              <div class="relative">
                <input
                  type="file"
                  ref="cvInput"
                  @change="handleCVUpload"
                  accept=".pdf"
                  class="hidden"
                />
                <button
                  type="button"
                  @click="$refs.cvInput.click()"
                  class="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-emerald-500 transition-colors flex items-center justify-center gap-2 text-gray-600 hover:text-emerald-600"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
                  </svg>
                  {{ formData.cv ? formData.cv.name : 'Choisir un fichier PDF' }}
                </button>
              </div>
              <p class="text-xs text-gray-500 mt-1">Maximum 2MB</p>
            </div>

            <!-- Additional Documents -->
            <div>
              <label class="block text-sm font-bold text-gray-700 mb-2">
                Documents supplémentaires (optionnel)
              </label>
              <div class="relative">
                <input
                  type="file"
                  ref="docsInput"
                  @change="handleDocsUpload"
                  accept=".pdf"
                  multiple
                  class="hidden"
                />
                <button
                  type="button"
                  @click="$refs.docsInput.click()"
                  class="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-emerald-500 transition-colors flex items-center justify-center gap-2 text-gray-600 hover:text-emerald-600"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/>
                  </svg>
                  {{ formData.documents.length > 0 ? `${formData.documents.length} fichier(s) sélectionné(s)` : 'Ajouter des documents' }}
                </button>
              </div>
              <p class="text-xs text-gray-500 mt-1">Lettres de recommandation, certificats, etc.</p>
            </div>

            <!-- Error Message -->
            <div v-if="error" class="bg-red-50 border border-red-200 rounded-lg p-3 text-red-700 text-sm">
              {{ error }}
            </div>

            <!-- Action Buttons -->
            <div class="flex gap-3 pt-4">
              <button
                type="button"
                @click="$emit('close')"
                class="flex-1 px-6 py-3 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                :disabled="submitting || !formData.lettre_motivation"
                class="flex-1 px-6 py-3 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <svg v-if="submitting" class="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {{ submitting ? 'Envoi en cours...' : 'Confirmer ma candidature' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </Transition>

  <!-- Success Alert -->
  <Transition
    enter-active-class="transition ease-out duration-300"
    enter-from-class="opacity-0 translate-y-4"
    enter-to-class="opacity-100 translate-y-0"
    leave-active-class="transition ease-in duration-200"
    leave-from-class="opacity-100 translate-y-0"
    leave-to-class="opacity-0 translate-y-4"
  >
    <div v-if="showSuccessAlert" class="fixed inset-0 flex items-center justify-center z-[10000] p-4 pointer-events-none">
      <div class="bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-2xl shadow-2xl p-6 max-w-md w-full pointer-events-auto transform">
        <div class="flex items-start gap-4">
          <div class="flex-shrink-0">
            <div class="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/>
              </svg>
            </div>
          </div>
          <div class="flex-1">
            <h3 class="text-xl font-bold mb-1">Candidature envoyée !</h3>
            <p class="text-emerald-50">Votre candidature a été soumise avec succès et sera examinée par le médecin encadrant.</p>
          </div>
          <button @click="showSuccessAlert = false" class="flex-shrink-0 text-white/80 hover:text-white transition-colors">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  </Transition>

  <!-- Error Alert -->
  <Transition
    enter-active-class="transition ease-out duration-300"
    enter-from-class="opacity-0 translate-y-4"
    enter-to-class="opacity-100 translate-y-0"
    leave-active-class="transition ease-in duration-200"
    leave-from-class="opacity-100 translate-y-0"
    leave-to-class="opacity-0 translate-y-4"
  >
    <div v-if="showErrorAlert" class="fixed inset-0 flex items-center justify-center z-[10000] p-4 pointer-events-none">
      <div class="bg-gradient-to-r from-red-500 to-rose-600 text-white rounded-2xl shadow-2xl p-6 max-w-md w-full pointer-events-auto transform">
        <div class="flex items-start gap-4">
          <div class="flex-shrink-0">
            <div class="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
              <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
              </svg>
            </div>
          </div>
          <div class="flex-1">
            <h3 class="text-xl font-bold mb-1">{{ errorAlertTitle }}</h3>
            <p class="text-red-50">{{ errorAlertMessage }}</p>
          </div>
          <button @click="showErrorAlert = false" class="flex-shrink-0 text-white/80 hover:text-white transition-colors">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, computed } from 'vue'
import axios from '../utils/axios'

const props = defineProps({
  show: Boolean,
  stage: Object,
  user: Object,
  studentInfo: Object
})

const emit = defineEmits(['close', 'success'])

const formData = ref({
  lettre_motivation: '',
  cv: null,
  documents: []
})

const submitting = ref(false)
const error = ref('')
const showSuccessAlert = ref(false)
const showErrorAlert = ref(false)
const errorAlertTitle = ref('')
const errorAlertMessage = ref('')

const wordCount = computed(() => {
  return formData.value.lettre_motivation.trim().split(/\s+/).filter(w => w.length > 0).length
})

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('fr-FR', { 
    day: 'numeric', 
    month: 'long', 
    year: 'numeric' 
  })
}

const handleCVUpload = (event) => {
  const file = event.target.files[0]
  if (file) {
    if (file.size > 2 * 1024 * 1024) {
      error.value = 'Le CV ne doit pas dépasser 2MB'
      return
    }
    formData.value.cv = file
    error.value = ''
  }
}

const handleDocsUpload = (event) => {
  formData.value.documents = Array.from(event.target.files)
}

const showSuccessNotification = () => {
  showSuccessAlert.value = true
  setTimeout(() => {
    showSuccessAlert.value = false
    emit('close')
  }, 5000)
}

const showErrorNotification = (title, message) => {
  errorAlertTitle.value = title
  errorAlertMessage.value = message
  showErrorAlert.value = true
  setTimeout(() => {
    showErrorAlert.value = false
  }, 5000)
}

const submitApplication = async () => {
  error.value = ''
  
  // Validation
  if (!formData.value.lettre_motivation.trim()) {
    showErrorNotification('Champ requis', 'Veuillez remplir la lettre de motivation avant de soumettre votre candidature.')
    return
  }
  
  submitting.value = true

  try {
    // Validate stage exists
    if (!props.stage || !props.stage.id_stage) {
      throw new Error('Stage information is missing')
    }

    console.log('Submitting application for stage:', props.stage.id_stage)
    
    const data = new FormData()
    data.append('lettre_motivation', formData.value.lettre_motivation)
    
    if (formData.value.cv) {
      data.append('cv', formData.value.cv)
      console.log('CV attached:', formData.value.cv.name)
    }
    
    formData.value.documents.forEach(doc => {
      data.append('documents', doc)
    })
    
    console.log('Sending request to:', `/applications/apply/${props.stage.id_stage}`)

    const response = await axios.post(`/applications/apply/${props.stage.id_stage}`, data, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    
    console.log('Application submitted successfully:', response.data)

    // Show success notification
    showSuccessNotification()
    emit('success')
  } catch (err) {
    console.error('Application error:', err)
    console.error('Error response:', err.response)
    console.error('Error data:', err.response?.data)
    
    const errorMsg = err.response?.data?.message || err.message || 'Une erreur est survenue lors de l\'envoi de la candidature'
    showErrorNotification('Erreur de soumission', errorMsg)
  } finally {
    submitting.value = false
  }
}
</script>
