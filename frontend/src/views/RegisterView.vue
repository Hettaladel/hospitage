
<script setup>
import NavBar from '../components/NavBar.vue'
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import axios from '../utils/axios'

const router = useRouter()
const step = ref(1) // 1: Role Selection, 2: Form, 3: Success
const selectedRole = ref(null)
const loading = ref(false)
const error = ref(null)
const showPassword = ref(false)

const formData = ref({
    nom: '',
    prenom: '',
    email: '',
    mot_de_passe: '',
    // Etudiant
    matricule: '',
    niveau_etude: '',
    specialite: '',
    // Medecin
    grade: '',
    hopital: '',
    capacite_max: 5,
    // Admin
    // (none extra)
    // (none extra)
})
const hospitals = ref([])

const fetchHospitals = async () => {
    try {
        const response = await axios.get('/hopitaux')
        hospitals.value = response.data
    } catch (error) {
        console.error('Error fetching hospitals:', error)
    }
}
fetchHospitals()

const selectRole = (role) => {
    selectedRole.value = role
    step.value = 2
    error.value = null
}

const submitRegistration = async () => {
    loading.value = true
    error.value = null
    
    // Construct payload based on role
    const payload = {
        nom: formData.value.nom,
        prenom: formData.value.prenom,
        email: formData.value.email,
        mot_de_passe: formData.value.mot_de_passe
    }
    
    let endpoint = ''
    
    if (selectedRole.value === 'ETUDIANT') {
        endpoint = '/auth/register-etudiant'
        payload.matricule = formData.value.matricule
        payload.niveau_etude = formData.value.niveau_etude
        payload.specialite = formData.value.specialite
    } else if (selectedRole.value === 'MEDECIN') {
        endpoint = '/auth/register-medecin'
        payload.specialite = formData.value.specialite
        payload.grade = formData.value.grade
        payload.id_hopital = formData.value.id_hopital
        payload.capacite_max = formData.value.capacite_max
    } else if (selectedRole.value === 'ADMIN') {
        endpoint = '/auth/register-admin'
    }

    try {
        await axios.post(endpoint, payload)
        step.value = 3
    } catch (err) {
        error.value = err.response?.data?.message || 'Une erreur est survenue lors de l\'inscription.'
    } finally {
        loading.value = false
    }
}
</script>

<template>
<div class="min-h-screen bg-gray-50 font-sans">
    <NavBar />

    <div class="container mx-auto px-4 py-12">
        <div class="max-w-4xl mx-auto">
            
            <!-- Step 1: Role Selection -->
            <div v-if="step === 1" class="space-y-8">
                <div class="text-center space-y-4">
                    <h2 class="text-3xl font-bold text-gray-900">Bienvenue sur Hospitage</h2>
                    <p class="text-gray-600 text-lg">Choisissez votre type de compte pour commencer</p>
                </div>

                <div class="grid md:grid-cols-3 gap-6">
                    <!-- Medecin Card -->
                    <div 
                        @click="selectRole('MEDECIN')"
                        class="bg-white p-8 rounded-2xl shadow-sm border-2 border-transparent hover:border-emerald-500 hover:shadow-md cursor-pointer transition-all group text-center space-y-4"
                    >
                        <div class="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
                            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900">Médecin / Superviseur</h3>
                        <p class="text-sm text-gray-500">Pour les médecins encadrants les stagiaires.</p>
                    </div>

                    <!-- Etudiant Card -->
                    <div 
                        @click="selectRole('ETUDIANT')"
                        class="bg-white p-8 rounded-2xl shadow-sm border-2 border-transparent hover:border-emerald-500 hover:shadow-md cursor-pointer transition-all group text-center space-y-4"
                    >
                        <div class="w-16 h-16 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center mx-auto group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
                           <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /></svg>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900">Étudiant</h3>
                        <p class="text-sm text-gray-500">Pour les étudiants en médecine à la recherche de stages.</p>
                    </div>

                    <!-- Admin Card -->
                    <div 
                        @click="selectRole('ADMIN')"
                        class="bg-white p-8 rounded-2xl shadow-sm border-2 border-transparent hover:border-emerald-500 hover:shadow-md cursor-pointer transition-all group text-center space-y-4"
                    >
                        <div class="w-16 h-16 bg-gray-50 text-gray-600 rounded-full flex items-center justify-center mx-auto group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
                            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                        </div>
                        <h3 class="text-xl font-bold text-gray-900">Administration</h3>
                        <p class="text-sm text-gray-500">Pour les gestionnaires de l'université ou hôpital.</p>
                    </div>
                </div>
            </div>

            <!-- Step 2: Form -->
            <div v-if="step === 2" class="max-w-2xl mx-auto bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                <button @click="step = 1" class="text-sm text-gray-500 hover:text-emerald-600 mb-6 flex items-center gap-1">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" /></svg>
                    Retour au choix
                </button>

                <h2 class="text-2xl font-bold text-gray-900 mb-6">Inscription {{ selectedRole === 'MEDECIN' ? 'Médecin' : selectedRole === 'ETUDIANT' ? 'Étudiant' : 'Administrateur' }}</h2>

                <form @submit.prevent="submitRegistration" class="space-y-5">
                    
                    <!-- Common Fields -->
                    <div class="grid grid-cols-2 gap-4">
                        <div class="space-y-1">
                            <label class="text-sm font-medium text-gray-700">Nom</label>
                            <input v-model="formData.nom" type="text" required class="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all" />
                        </div>
                        <div class="space-y-1">
                            <label class="text-sm font-medium text-gray-700">Prénom</label>
                            <input v-model="formData.prenom" type="text" required class="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all" />
                        </div>
                    </div>

                    <div class="space-y-1">
                        <label class="text-sm font-medium text-gray-700">Email</label>
                        <input v-model="formData.email" type="email" required class="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all" />
                    </div>

                        <div>
                            <label class="block text-sm font-bold text-gray-700 mb-2">Mot de passe</label>
                            <div class="relative">
                                <input v-model="formData.mot_de_passe" :type="showPassword ? 'text' : 'password'" required class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all" placeholder="Choissisez un mot de passe sécurisé">
                                 <button type="button" @click="showPassword = !showPassword" class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none">
                                    <svg v-if="showPassword" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                                    <svg v-else class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                </button>
                            </div>
                        </div>

                    <!-- Student Specific -->
                    <div v-if="selectedRole === 'ETUDIANT'" class="space-y-5 pt-2">
                        <div class="space-y-1">
                            <label class="text-sm font-medium text-gray-700">Matricule</label>
                            <input v-model="formData.matricule" type="text" required class="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all" />
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div class="space-y-1">
                                <label class="text-sm font-medium text-gray-700">Niveau d'étude</label>
                                <select v-model="formData.niveau_etude" class="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all">
                                    <option value="1ere année">1ère année</option>
                                    <option value="2eme année">2ème année</option>
                                    <option value="3eme année">3ème année</option>
                                    <option value="4eme année">4ème année</option>
                                    <option value="5eme année">5ème année</option>
                                    <option value="6eme année">6ème année</option>
                                    <option value="Interne">Interne</option>
                                    <option value="Resident">Résident</option>
                                </select>
                            </div>
                            <div class="space-y-1">
                                <label class="text-sm font-medium text-gray-700">Spécialité (si applicable)</label>
                                <input v-model="formData.specialite" type="text" class="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all" placeholder="Ex: Cardiologie" />
                            </div>
                        </div>
                    </div>

                    <!-- Medecin Specific -->
                    <div v-if="selectedRole === 'MEDECIN'" class="space-y-5 pt-2">
                        <div class="grid grid-cols-2 gap-4">
                            <div class="space-y-1">
                                <label class="text-sm font-medium text-gray-700">Spécialité</label>
                                <input v-model="formData.specialite" type="text" required class="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all" />
                            </div>
                            <div class="space-y-1">
                                <label class="text-sm font-medium text-gray-700">Grade</label>
                                <select v-model="formData.grade" class="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all">
                                    <option value="Assistant">Assistant</option>
                                    <option value="Maitre Assistant">Maître Assistant</option>
                                    <option value="Professeur">Professeur</option>
                                    <option value="Chef de Service">Chef de Service</option>
                                </select>
                            </div>
                            <div class="col-span-2 space-y-1">
                                <label class="text-sm font-medium text-gray-700">Hôpital de rattachement</label>
                                <select v-model="formData.id_hopital" class="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all">
                                    <option value="" disabled selected>Sélectionnez un hôpital</option>
                                    <option v-for="h in hospitals" :key="h.id_hopital" :value="h.id_hopital">
                                        {{ h.nom }} ({{ h.ville }})
                                    </option>
                                </select>
                            </div>
                             <div class="col-span-2 space-y-1">
                                <label class="text-sm font-medium text-gray-700">Capacité d'accueil max</label>
                                <input v-model="formData.capacite_max" type="number" min="1" max="20" class="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all" />
                            </div>
                        </div>
                    </div>

                    <!-- Error Message -->
                    <div v-if="error" class="p-4 bg-red-50 text-red-600 rounded-lg text-sm">
                        {{ error }}
                    </div>

                    <button 
                        type="submit" 
                        :disabled="loading"
                        class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-lg transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mt-4"
                    >
                        <span v-if="loading">Inscription en cours...</span>
                        <span v-else>Confirmer inscription</span>
                    </button>
                </form>
            </div>

            <!-- Step 3: Success -->
            <div v-if="step === 3" class="max-w-md mx-auto text-center bg-white p-12 rounded-2xl shadow-sm border border-gray-100">
                <div class="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
                    <svg class="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
                </div>
                <h2 class="text-2xl font-bold text-gray-900 mb-2">Inscription réussie !</h2>
                <p class="text-gray-600 mb-8">Votre compte a été créé avec succès. Vous pouvez maintenant vous connecter.</p>
                <div class="space-y-3">
                    <button @click="router.push('/login')" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 rounded-lg transition-colors">
                        Se connecter
                    </button>
                    <button @click="router.push('/')" class="w-full bg-gray-50 hover:bg-gray-100 text-gray-700 font-medium py-2.5 rounded-lg transition-colors">
                        Retour à l'accueil
                    </button>
                </div>
            </div>

        </div>
    </div>
</div>
</template>
