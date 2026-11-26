<script setup>
import { useRouter } from 'vue-router'

const props = defineProps({
  show: Boolean
})

const emit = defineEmits(['close'])
const router = useRouter()

const navigateToLogin = () => {
  emit('close')
  router.push('/login')
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="ease-out duration-300"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="ease-in duration-200"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="show" class="fixed inset-0 z-[2147483647] overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
        <div class="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
          
          <!-- Blurred Backdrop -->
          <div 
            class="fixed inset-0 bg-black/30 backdrop-blur-md transition-opacity" 
            aria-hidden="true" 
            @click="$emit('close')"
          ></div>

          <span class="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

          <!-- Modal Panel -->
          <div class="inline-block align-bottom bg-white rounded-2xl px-4 pt-5 pb-4 text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-md sm:w-full sm:p-8 relative border border-gray-100">
            
            <!-- Close Button (Absolute) -->
            <button @click="$emit('close')" class="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-5 h-5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>

            <div>
              <div class="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-emerald-50 mb-6">
                <svg class="h-8 w-8 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <div class="mt-2 text-center">
                <h3 class="text-2xl leading-8 font-bold text-gray-900" id="modal-title">
                  Connexion requise
                </h3>
                <div class="mt-3">
                  <p class="text-base text-gray-500 leading-relaxed">
                    Pour postuler à ce stage ou accéder à plus de détails, vous devez être connecté à votre compte étudiant.
                  </p>
                </div>
              </div>
            </div>
            
            <div class="mt-8 flex flex-col gap-3 sm:flex-row-reverse">
              <button 
                type="button" 
                class="w-full inline-flex justify-center rounded-xl border border-transparent shadow-lg shadow-emerald-200 px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-base font-bold text-white hover:from-emerald-600 hover:to-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-all transform hover:scale-[1.02] sm:text-sm" 
                @click="navigateToLogin"
              >
                Se connecter
              </button>
              <button 
                type="button" 
                class="mt-3 w-full inline-flex justify-center rounded-xl border border-gray-200 shadow-sm px-6 py-3 bg-white text-base font-semibold text-gray-700 hover:bg-gray-50 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors sm:mt-0 sm:text-sm" 
                @click="$emit('close')"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
