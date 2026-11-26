<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { RouterLink, useRouter, useRoute } from 'vue-router'
import axios from '../utils/axios'

const router = useRouter()
const route = useRoute()
const menuItems = [
  { name: 'Accueil', path: '/' },
  { name: 'Trouver un stage', path: '/stages' },
  { name: 'Hôpitaux', path: '/hospitals' },
  { name: 'A propos', path: '/about' },
]

const isLoggedIn = ref(false)
const user = ref(null)
const studentInfo = ref(null)
const showProfileDropdown = ref(false)

// Function to check and load user data
const checkUserAuth = async () => {
  const token = localStorage.getItem('token')
  const userData = localStorage.getItem('user')
  
  if (token && userData) {
    isLoggedIn.value = true
    user.value = JSON.parse(userData)
    
    // Fetch student details if user is a student
    if (user.value.role === 'ETUDIANT') {
      try {
        const response = await axios.get('/etudiants/me')
        studentInfo.value = response.data
      } catch (error) {
        console.error('Error fetching student info:', error)
      }
    }
  } else {
    // Clear user data if no token
    isLoggedIn.value = false
    user.value = null
    studentInfo.value = null
  }
}

// Check if user is logged in on mount
onMounted(() => {
  checkUserAuth()
})

// Watch for route changes to update user state
watch(() => route.path, () => {
  checkUserAuth()
})

// Get user initials for avatar
const userInitials = computed(() => {
  if (!user.value) return 'U'
  const firstInitial = user.value.prenom?.charAt(0) || ''
  const lastInitial = user.value.nom?.charAt(0) || ''
  return (firstInitial + lastInitial).toUpperCase()
})

// Toggle profile dropdown
const toggleProfileDropdown = () => {
  showProfileDropdown.value = !showProfileDropdown.value
}

// Close dropdown when clicking outside
const closeDropdown = () => {
  showProfileDropdown.value = false
}

// Logout function
const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  isLoggedIn.value = false
  user.value = null
  studentInfo.value = null
  showProfileDropdown.value = false
  router.push('/')
}
</script>

<template>
  <nav class="flex items-center justify-between px-8 pt-4 pb-5 bg-white shadow-sm font-sans relative z-50">
    <!-- Logo -->
    <RouterLink to="/" class="flex items-center">
      <img src="/logo.png" alt="Hospitage Logo" class="h-24 w-auto object-contain" />
    </RouterLink>

    <!-- Navigation Links -->
    <div class="hidden md:flex items-center gap-8">
      <RouterLink 
        v-for="item in menuItems" 
        :key="item.name" 
        :to="item.path"
        class="relative text-gray-600 hover:text-gray-900 font-medium transition-colors group"
      >
        {{ item.name }}
        <span class="absolute -bottom-1 left-0 w-0 h-1 bg-emerald-600 transition-all duration-300 group-hover:w-full"></span>
      </RouterLink>
    </div>

    <!-- Auth Actions / Profile -->
    <div class="flex items-center gap-4">
      <!-- Not logged in -->
      <template v-if="!isLoggedIn">
        <RouterLink to="/login" class="text-gray-900 font-semibold hover:text-emerald-600 transition-colors">Connexion</RouterLink>
        <RouterLink to="/register" class="px-5 py-2.5 bg-emerald-800 border border-emerald-800 rounded-lg text-white font-medium hover:bg-emerald-900 hover:scale-105 transition-all cursor-pointer">
          S'inscrire
        </RouterLink>
      </template>

      <!-- Logged in - Profile Button -->
      <div v-else class="relative">
        <button 
          @click="toggleProfileDropdown"
          class="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors"
        >
          <div class="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-sm">
            {{ userInitials }}
          </div>
          <div class="hidden md:block text-left">
            <div class="text-sm font-semibold text-gray-900">{{ user.prenom }} {{ user.nom }}</div>
            <div class="text-xs text-gray-500">{{ user.role === 'ETUDIANT' ? 'Étudiant' : user.role }}</div>
          </div>
          <svg class="w-4 h-4 text-gray-400 transition-transform" :class="{'rotate-180': showProfileDropdown}" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/>
          </svg>
        </button>

        <!-- Profile Dropdown -->
        <div 
          v-if="showProfileDropdown"
          @click.stop
          class="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden animate-fade-in-down z-50"
        >
          <!-- Header -->
          <div class="bg-gradient-to-br from-emerald-600 to-emerald-700 px-6 py-4">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white font-bold text-lg border-2 border-white/30">
                {{ userInitials }}
              </div>
              <div>
                <div class="text-white font-bold text-lg">{{ user.prenom }} {{ user.nom }}</div>
                <div class="text-emerald-100 text-sm">{{ user.email }}</div>
              </div>
            </div>
          </div>

          <!-- Student Info (if student) -->
          <div v-if="user.role === 'ETUDIANT' && studentInfo" class="px-6 py-4 bg-gray-50 border-b border-gray-100">
            <div class="space-y-3">
              <!-- Matricule -->
              <div class="flex items-center gap-3">
                <div class="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <svg class="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"/>
                  </svg>
                </div>
                <div class="flex-1 min-w-0">
                  <div class="text-xs text-gray-500 font-medium uppercase tracking-wider">Matricule</div>
                  <div class="text-sm font-semibold text-gray-900 truncate">{{ studentInfo.matricule }}</div>
                </div>
              </div>

              <!-- Année d'études -->
              <div class="flex items-center gap-3">
                <div class="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                  <svg class="w-4 h-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>
                  </svg>
                </div>
                <div class="flex-1 min-w-0">
                  <div class="text-xs text-gray-500 font-medium uppercase tracking-wider">Année d'études</div>
                  <div class="text-sm font-semibold text-gray-900 truncate">{{ studentInfo.niveau_etude }}</div>
                </div>
              </div>

              <!-- Spécialité -->
              <div class="flex items-center gap-3">
                <div class="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <svg class="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/>
                  </svg>
                </div>
                <div class="flex-1 min-w-0">
                  <div class="text-xs text-gray-500 font-medium uppercase tracking-wider">Spécialité</div>
                  <div class="text-sm font-semibold text-gray-900 truncate">{{ studentInfo.specialite || 'Non spécifié' }}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Actions -->
          <div class="px-4 py-3">
            <button 
              @click="logout"
              class="w-full flex items-center gap-3 px-4 py-2.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium"
            >
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
              </svg>
              Déconnexion
            </button>
          </div>
        </div>

        <!-- Backdrop to close dropdown -->
        <div 
          v-if="showProfileDropdown"
          @click="closeDropdown"
          class="fixed inset-0 z-40"
        ></div>
      </div>
    </div>
  </nav>
</template>

<style scoped>
@keyframes fade-in-down {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in-down {
  animation: fade-in-down 0.2s ease-out;
}
</style>
