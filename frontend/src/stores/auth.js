import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from '../utils/axios'

export const useAuthStore = defineStore('auth', () => {
    const user = ref(JSON.parse(localStorage.getItem('user')) || null)
    const token = ref(localStorage.getItem('token') || null)

    const isAuthenticated = computed(() => !!token.value)
    const isAdmin = computed(() => user.value?.role === 'ADMIN')
    const isDoctor = computed(() => user.value?.role === 'MEDECIN')
    const isStudent = computed(() => user.value?.role === 'ETUDIANT')

    function login(userData, authToken) {
        user.value = userData
        token.value = authToken
        localStorage.setItem('user', JSON.stringify(userData))
        localStorage.setItem('token', authToken)
    }

    function logout() {
        user.value = null
        token.value = null
        localStorage.removeItem('user')
        localStorage.removeItem('token')
    }

    // Optional: Function to refresh user data from backend
    async function refreshUser() {
        if (!token.value) return;
        try {
            // Assuming there's a /me endpoint or similar, adjust if needed
            // For now, this is a placeholder for future enhancement
        } catch (err) {
            console.error("Failed to refresh user", err);
        }
    }

    return {
        user,
        token,
        isAuthenticated,
        isAdmin,
        isDoctor,
        isStudent,
        login,
        logout
    }
})
