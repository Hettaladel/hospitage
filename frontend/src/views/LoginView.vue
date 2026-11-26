<script setup>
import NavBar from '../components/NavBar.vue'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import axios from '../utils/axios'

const router = useRouter()
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const error = ref(null)

const handleLogin = async () => {
  if (!email.value || !password.value) {
    error.value = 'Veuillez remplir tous les champs'
    return
  }

  loading.value = true
  error.value = null

  try {
    const response = await axios.post('/auth/login', {
      email: email.value,
      mot_de_passe: password.value
    })

    // Store token and user info
    localStorage.setItem('token', response.data.token)
    localStorage.setItem('user', JSON.stringify(response.data.utilisateur))
    localStorage.setItem('showWelcome', 'true')

    // Redirect based on role
    const role = response.data.utilisateur.role
    if (role === 'ETUDIANT') {
      router.push('/dashboard/student')
    } else if (role === 'MEDECIN') {
      router.push('/dashboard/doctor')
    } else if (role === 'ADMIN') {
      router.push('/dashboard/admin')
    }
  } catch (err) {
    error.value = err.response?.data?.message || 'Identifiants invalides'
  } finally {
    loading.value = false
  }
}
</script>

<template>
<div class="min-h-screen bg-gradient-to-br from-emerald-50 to-white font-sans">
  <NavBar />

  <div class="container mx-auto px-4 py-16">
    <div class="max-w-md mx-auto">
      
      <div class="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
        <div class="text-center mb-8">
          <h2 class="text-3xl font-bold text-gray-900 mb-2">Connexion</h2>
          <p class="text-gray-600">Accédez à votre espace personnel</p>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-5">
          
          <div class="space-y-1">
            <label class="text-sm font-medium text-gray-700">Email</label>
            <input
              v-model="email"
              type="email"
              required
              class="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
              placeholder="votre.email@exemple.com"
            />
          </div>

            <div class="mb-6">
              <label class="block text-gray-700 text-sm font-bold mb-2">Mot de passe</label>
              <div class="relative">
                <input v-model="password" :type="showPassword ? 'text' : 'password'" required
                    class="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all pl-10 pr-10"
                    placeholder="Votre mot de passe">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                </div>
                <button type="button" @click="showPassword = !showPassword" class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none">
                  <svg v-if="showPassword" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                  <svg v-else class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                </button>
              </div>
            </div>

          <div v-if="error" class="p-4 bg-red-50 text-red-600 rounded-lg text-sm">
            {{ error }}
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span v-if="loading">Connexion en cours...</span>
            <span v-else>Se connecter</span>
          </button>
        </form>

        <div class="mt-6 text-center">
          <p class="text-gray-600 text-sm">
            Pas encore de compte ? 
            <RouterLink to="/register" class="text-emerald-600 hover:text-emerald-700 font-semibold">
              S'inscrire
            </RouterLink>
          </p>
        </div>
      </div>

    </div>
  </div>
</div>
</template>
