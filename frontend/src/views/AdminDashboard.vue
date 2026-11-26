<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import axios from '../utils/axios'
import StudentDistribution from '../components/StudentDistribution.vue'
import SupplyDemandChart from '../components/SupplyDemandChart.vue'

const router = useRouter()
const user = ref(null)
const currentView = ref('dashboard') // 'dashboard', 'users', 'stages', 'reports'
const showProfileMenu = ref(false)
const loading = ref(false)

const hospitals = ref([])
const studentsList = ref([])
const doctorsList = ref([])
const activeTab = ref('doctors') // 'doctors', 'students', 'hospitals'
const searchQuery = ref('')

const filteredDoctors = computed(() => {
    if (!searchQuery.value) return doctorsList.value
    const query = searchQuery.value.toLowerCase()
    return doctorsList.value.filter(doc => 
        String(doc.nom || '').toLowerCase().includes(query) || 
        String(doc.prenom || '').toLowerCase().includes(query) || 
        String(doc.nom_hopital || '').toLowerCase().includes(query) ||
        String(doc.specialite || '').toLowerCase().includes(query)
    )
})

const filteredStudents = computed(() => {
    if (!searchQuery.value) return studentsList.value
    const query = searchQuery.value.toLowerCase()
    return studentsList.value.filter(stu => 
        String(stu.nom || '').toLowerCase().includes(query) || 
        String(stu.prenom || '').toLowerCase().includes(query) || 
        String(stu.matricule || '').toLowerCase().includes(query) ||
        String(stu.email || '').toLowerCase().includes(query)
    )
})

const filteredHospitals = computed(() => {
    if (!searchQuery.value) return hospitals.value
    const query = searchQuery.value.toLowerCase()
    return hospitals.value.filter(h => 
        String(h.nom || '').toLowerCase().includes(query) || 
        String(h.ville || '').toLowerCase().includes(query)
    )
})

const pendingStages = computed(() => {
    return stagesList.value.filter(s => s.statut === 'EN_ATTENTE' || s.statut === 'BROUILLON').slice(0, 3)
})

// Notifications
const notification = ref({ show: false, message: '', type: 'success' })
const showNotification = (msg, type = 'success') => {
    notification.value = { show: true, message: msg, type }
    setTimeout(() => {
        notification.value.show = false
    }, 3000)
}



const showAddUserModal = ref(false)
const showDeleteModal = ref(false)
const itemToDelete = ref(null)
const deleteType = ref(null) // 'user', 'hospital'

import AlertModal from '../components/AlertModal.vue'
const alertState = ref({
    show: false,
    type: 'info',
    title: '',
    message: ''
})

const showAlert = (title, message, type = 'info') => {
    alertState.value = { show: true, title, message, type }
}

const editingUser = ref(null) // Track if we are editing
const showPassword = ref(false) // Toggle password visibility
const userForm = ref({
    id: null, // Add ID for editing
    role: 'MEDECIN',
    nom: '',
    prenom: '',
    email: '',
    password: '',
    // Medecin
    id_hopital: '',
    specialite: '',
    grade: '',
    capacite_max: 5,
    // Etudiant
    matricule: '',
    niveau_etude: ''
})

const showHospitalModal = ref(false)
const editingHospital = ref(null)
const hospitalForm = ref({ nom: '', adresse: '', ville: '' })

const showAddStageModal = ref(false)
const stageForm = ref({
    titre: '',
    id_encadrant: '',
    description: '',
    date_debut: '',
    date_fin: '',
    statut: 'PUBLIE', // Default
    nb_places: 1,
    lieu: '',
    annee_requise: null
})

const errors = ref({})

// Watcher for auto-filling based on selected doctor
import { watch } from 'vue'
watch(() => stageForm.value.id_encadrant, (newVal) => {
    if (!newVal) return
    const doc = doctorsList.value.find(d => d.id_encadrant === newVal)
    if (doc) {
        stageForm.value.lieu = doc.nom_hopital || ''
        stageForm.value.nb_places = doc.capacite_max || 1
        if(errors.value.id_encadrant) errors.value.id_encadrant = false
    }
})

// Data Refs
const stats = ref({
  totalUsers: 0,
  totalStudents: 0,
  totalDoctors: 0,
  totalAdmins: 0,
  pendingValidations: 0,
  activeHospitals: 0,
  activeWilayas: 0
})

const topSpecialties = ref([])

const showUserBreakdown = ref(false)


const usersList = ref([])
const stagesList = ref([])
const editingStage = ref(null)

const openAddStageModal = async () => {
    editingStage.value = null
    stageForm.value = {
        titre: '',
        id_encadrant: '',
        description: '',
        date_debut: '',
        date_fin: '',
        statut: 'PUBLIE',
        nb_places: 1,
        lieu: '',
        annee_requise: null
    }
    errors.value = {}
    // Ensure doctors are loaded
    await fetchUsers() 
    showAddStageModal.value = true
}

const openEditStageModal = async (stage) => {
    console.log('Editing stage:', stage);
    console.log('Stage annee_requise from list:', stage.annee_requise);
    editingStage.value = stage
    stageForm.value = {
        id_stage: stage.id_stage,
        titre: stage.titre,
        id_encadrant: stage.id_encadrant,
        description: stage.description || '',
        date_debut: stage.date_debut ? stage.date_debut.split('T')[0] : '',
        date_fin: stage.date_fin ? stage.date_fin.split('T')[0] : '',
        statut: stage.statut || 'PUBLIE',
        nb_places: stage.nb_places,
        lieu: stage.lieu || stage.nom_hopital || '',
        annee_requise: stage.annee_requise || null
    }
    console.log('Form annee_requise set to:', stageForm.value.annee_requise);
    errors.value = {}
    await fetchUsers()
    showAddStageModal.value = true
}

const saveStage = async () => {
    errors.value = {}
    let isValid = true

    if (!stageForm.value.titre) { errors.value.titre = true; isValid = false; }
    if (!stageForm.value.id_encadrant) { errors.value.id_encadrant = true; isValid = false; }
    if (!stageForm.value.date_debut) { errors.value.date_debut = true; isValid = false; }
    if (!stageForm.value.date_fin) { errors.value.date_fin = true; isValid = false; }
    if (!stageForm.value.nb_places) { errors.value.nb_places = true; isValid = false; }

    if (!isValid) return

    try {
        // Prepare the data - ensure annee_requise is integer or null
        const stageData = {
            ...stageForm.value,
            annee_requise: stageForm.value.annee_requise ? parseInt(stageForm.value.annee_requise) : null
        }
        
        console.log('Sending stage data:', stageData);
        console.log('annee_requise value:', stageData.annee_requise);
        
        if (editingStage.value) {
            // Update existing stage
            await axios.put(`/stages/${stageForm.value.id_stage}`, stageData)
            showAlert('Succès', 'Stage modifié avec succès !', 'success')
        } else {
            // Create new stage
            await axios.post('/stages', stageData)
            showAlert('Succès', 'Offre de stage créée et publiée avec succès !', 'success')
        }
        showAddStageModal.value = false
        // Wait a moment for database to update, then refresh
        await new Promise(resolve => setTimeout(resolve, 300))
        await fetchStages()
        console.log('Stages refreshed after update')
    } catch (error) {
        console.error('Error saving stage:', error)
        showAlert('Erreur', error.response?.data?.message || 'Erreur lors de la sauvegarde du stage', 'error')
    }
}

onMounted(async () => {
  const userData = localStorage.getItem('user')
  if (userData) {
    user.value = JSON.parse(userData)
    await fetchDashboardData()
    await fetchStages() // Fetch stages for the "Pending Validations" widget
  } else {
    router.push('/login')
  }
})

const fetchDashboardData = async () => {
    loading.value = true
    try {
        const [statsRes, hospitalsRes, specialtiesRes] = await Promise.all([
            axios.get('/admin/stats'),
            axios.get('/hopitaux'), // Assuming this exists or needed for lists
            axios.get('/admin/stats/top-specialties')
        ])

        stats.value = {
            totalUsers: statsRes.data.total_users,
            totalStudents: statsRes.data.total_students,
            totalDoctors: statsRes.data.total_doctors,
            totalAdmins: statsRes.data.total_admins,
            pendingValidations: statsRes.data.pending_validations,
            activeHospitals: statsRes.data.total_hospitals,
            activeWilayas: statsRes.data.active_wilayas
        }

        topSpecialties.value = specialtiesRes.data


    } catch (error) {
        console.error("Error fetching dashboard data:", error)
    } finally {
        loading.value = false
    }
}

// Pending Candidatures Modal Logic
const showPendingModal = ref(false)
const pendingCandidatures = ref([])
const loadingPending = ref(false)
const searchPending = ref('')

const filteredPendingCandidatures = computed(() => {
    if (!searchPending.value) return pendingCandidatures.value
    const query = searchPending.value.toLowerCase()
    return pendingCandidatures.value.filter(app => 
        app.student_nom.toLowerCase().includes(query) || 
        app.student_prenom.toLowerCase().includes(query) ||
        app.doctor_nom.toLowerCase().includes(query) ||
        app.doctor_prenom.toLowerCase().includes(query)
    )
})

const openPendingModal = async () => {
    showPendingModal.value = true
    searchPending.value = '' // Reset search
    loadingPending.value = true
    try {
        const res = await axios.get('/admin/stats/pending-candidatures')
        pendingCandidatures.value = res.data
    } catch (e) {
        console.error("Error fetching pending candidatures", e)
        showNotification("Erreur lors du chargement des candidatures", "error")
    } finally {
        loadingPending.value = false
    }
}

const fetchUsers = async () => {
    loading.value = true
    try {
        const response = await axios.get('/utilisateurs')
        usersList.value = response.data
        
        // Fetch detailed lists
        const studentsRes = await axios.get('/etudiants')
        studentsList.value = studentsRes.data

        const doctorsRes = await axios.get('/encadrants')
        // Ensure doctorsList is refreshed carefully
        doctorsList.value = doctorsRes.data

        const hospitalsRes = await axios.get('/hopitaux')
        hospitals.value = hospitalsRes.data
    } catch (error) {
        console.error("Error fetching users:", error)
    } finally {
        loading.value = false
    }
}

const fetchStages = async () => {
    loading.value = true
    try {
        // Add timestamp to prevent caching
        const response = await axios.get(`/stages?t=${new Date().getTime()}`)
        // Keep full stage data for editing
        stagesList.value = response.data
    } catch (error) {
        console.error("Error fetching stages:", error)
    } finally {
        loading.value = false
    }
}

const extractRole = (role) => {
    if (role === 'ETUDIANT') return 'Étudiant'
    if (role === 'MEDECIN') return 'Médecin'
    if (role === 'ADMIN') return 'Admin'
    return role
}

const fetchHospitals = async () => {
    try {
        const response = await axios.get('/hopitaux')
        hospitals.value = response.data
    } catch (error) {
        console.error('Error fetching hospitals:', error)
    }
}

const openAddHospitalModal = () => {
    editingHospital.value = null
    hospitalForm.value = { nom: '', adresse: '', ville: '' }
    showHospitalModal.value = true
}

const openEditHospitalModal = (hospital) => {
    editingHospital.value = hospital
    hospitalForm.value = { ...hospital }
    showHospitalModal.value = true
}

const saveHospital = async () => {
    try {
        if (editingHospital.value) {
            await axios.put(`/hopitaux/${editingHospital.value.id_hopital}`, hospitalForm.value)
        } else {
            await axios.post('/hopitaux', hospitalForm.value)
        }
        showHospitalModal.value = false
        fetchHospitals()
        // Refresh stats to update active hospitals count
        fetchDashboardData() 
        showAlert('Succès', 'Hôpital enregistré avec succès', 'success')
    } catch (error) {
        console.error('Error saving hospital:', error)
        showAlert('Erreur', "Erreur lors de l'enregistrement de l'hôpital.", 'error')
    }
}

const openDeleteModal = (item, type) => {
    itemToDelete.value = item
    deleteType.value = type
    showDeleteModal.value = true
}

const confirmDelete = async () => {
    if (!itemToDelete.value) return

    try {
        if (deleteType.value === 'hospital') {
             await axios.delete(`/hopitaux/${itemToDelete.value.id}`)
             fetchHospitals()
             showAlert('Succès', 'Hôpital supprimé avec succès', 'success')
        } else if (deleteType.value === 'user') {
             const idToDelete = itemToDelete.value.id_utilisateur
             if (!idToDelete) throw new Error('ID utilisateur manquant')
             await axios.delete(`/admin/users/${idToDelete}`)
             
             // Refresh list
             if (activeTab.value === 'students') {
                const res = await axios.get('/etudiants')
                studentsList.value = res.data
             } else {
                const res = await axios.get('/encadrants')
                doctorsList.value = res.data
             }
             showAlert('Succès', 'Utilisateur supprimé avec succès', 'success')
        } else if (deleteType.value === 'stage') {
             await axios.delete(`/stages/${itemToDelete.value.id_stage}`)
             fetchStages()
             showAlert('Succès', 'Stage supprimé avec succès', 'success')
        }
        fetchDashboardData()
    } catch (error) {
        console.error('Error deleting:', error)
        showAlert('Erreur', 'Erreur lors de la suppression', 'error')
    } finally {
        showDeleteModal.value = false
        itemToDelete.value = null
        deleteType.value = null
    }
}

const openAddUserModal = () => {
    editingUser.value = null
    userForm.value = {
        id: null,
        role: 'MEDECIN',
        nom: '',
        prenom: '',
        email: '',
        password: '',
        id_hopital: '',
        specialite: '',
        grade: '',
        capacite_max: 5,
        matricule: '',
        niveau_etude: ''
    }
    showAddUserModal.value = true
}

const openEditUserModal = (user, type) => {
    editingUser.value = true
    // Map user data to form
    const userId = user.id_utilisateur || user.id_etudiant;
    userForm.value = {
        id: userId,
        role: type === 'doctor' ? 'MEDECIN' : 'ETUDIANT',
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        password: '', // Leave empty to keep unchanged
        // Medecin
        id_hopital: user.id_hopital || '',
        specialite: user.specialite || '',
        grade: user.grade || '',
        capacite_max: user.capacite_max || 5,
        // Etudiant
        matricule: user.matricule || '',
        niveau_etude: user.niveau_etude || '',
        specialite: user.specialite || ''
    }
    
    showAddUserModal.value = true
}

const saveUser = async () => {
    try {
        if (editingUser.value) {
             if (!userForm.value.id) {
                 showAlert('Erreur', 'Impossible de modifier : ID utilisateur manquant.', 'error');
                 return;
             }
             await axios.put(`/admin/users/${userForm.value.id}`, userForm.value)
             showAlert('Succès', `${userForm.value.role === 'MEDECIN' ? 'Médecin' : 'Étudiant'} modifié avec succès`, 'success')
        } else {
             await axios.post('/admin/users', userForm.value)
             showAlert('Succès', `${userForm.value.role === 'MEDECIN' ? 'Médecin' : 'Étudiant'} créé avec succès`, 'success')
        }
        
        showAddUserModal.value = false
        // Refresh lists
        fetchDashboardData()
        const studentsRes = await axios.get('/etudiants')
        studentsList.value = studentsRes.data
        const doctorsRes = await axios.get('/encadrants')
        doctorsList.value = doctorsRes.data
    } catch (error) {
        console.error('Error saving user:', error)
        showAlert('Erreur', error.response?.data?.message || 'Erreur lors de la sauvegarde', 'error')
    }
}

const deleteUser = async (user) => {
    openDeleteModal(user, 'user')
}

const switchView = (view) => {
    currentView.value = view
    if (view === 'hospitals') {
        fetchHospitals()
    }
    if (view === 'users') {
        fetchHospitals() // Ensure hospitals are loaded for the dropdown
    }
    if (view === 'dashboard') fetchDashboardData()
    if (view === 'users') fetchUsers()
    if (view === 'stages') fetchStages()
}

const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  router.push('/')
}




const exportData = () => {
    // Determine data to export (default to users if current view is not clear, but let's do users + stages)
    // For simplicity, let's export usersList
    const csvContent = "data:text/csv;charset=utf-8," 
        + "ID,Nom,Prenom,Email,Role,Hopital,Specialite\n"
        + usersList.value.map(user => {
            const role = user.role
            const extra = user.id_hopital ? (hospitals.value.find(h => h.id_hopital === user.id_hopital)?.nom || '') : ''
            const spec = user.specialite || ''
            return `${user.id_utilisateur || user.id_etudiant},${user.nom},${user.prenom},${user.email},${role},${extra},${spec}`
        }).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "hospitage_users_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showAlert('Export Commencé', 'Le téléchargement du fichier CSV a démarré.', 'success')
}

const sendReminders = async () => {
     // Mock functionality - in a real app this would call an API
     // For demo purposes, we show a success message
     showAlert('Envoi en cours', 'Envoi des rappels aux étudiants en retard...', 'info')
     setTimeout(() => {
         showAlert('Succès', 'Rappels envoyés avec succès à 3 étudiants.', 'success')
     }, 1500)
}

const highlightMatch = (text, query) => {
    if (!text) return ''
    if (!query) return text
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`(${escapedQuery})`, 'gi')
    return String(text).replace(regex, '<span class="bg-yellow-200 text-yellow-900 font-bold">$1</span>')
}
</script>

<template>
<div class="min-h-screen bg-gray-50 flex font-sans text-gray-800">
    
    <!-- Sidebar -->
    <aside class="w-64 bg-white border-r border-gray-200 fixed h-full z-10 hidden lg:flex flex-col">
        <div class="p-6 border-b border-gray-100">
            <div class="flex flex-col items-center gap-2">
                <img src="/logo.png" alt="Hospitage Logo" class="h-20 w-auto object-contain" />
                <p class="text-xs text-gray-400 uppercase tracking-wider font-semibold text-center">Administration</p>
            </div>
        </div>

        <nav class="flex-1 overflow-y-auto py-4">
            <div class="px-4 mb-2">
                <p class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Menu Navigation</p>
                <ul class="space-y-1">
                    <li>
                        <button @click="switchView('dashboard')" :class="currentView === 'dashboard' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'" class="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors font-medium">
                            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/></svg>
                            Dashboard
                        </button>
                    </li>
                    <li>
                        <button @click="switchView('users')" :class="currentView === 'users' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'" class="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors font-medium">
                            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                            Gestion des Comptes
                        </button>
                    </li>

                    <li>
                        <button @click="switchView('stages')" :class="currentView === 'stages' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'" class="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors font-medium">
                             <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                            Stages / Offres
                        </button>
                    </li>
                     <!-- Removed Rapports & Stats -->
                </ul>
            </div>
        </nav>

        <div class="px-6 py-4 border-t border-gray-100">
             <button @click="logout" class="w-full flex items-center gap-3 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
                Déconnexion
            </button>
        </div>
    </aside>

    <!-- Main Content -->
    <main class="flex-1 ml-0 lg:ml-64 transition-all w-full">
        
        <!-- Top Bar -->
        <header class="bg-white border-b border-gray-200 px-8 py-4 sticky top-0 z-20 flex justify-between items-center">
            <div class="relative w-96">
                <svg class="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                <input v-model="searchQuery" type="text" placeholder="Rechercher Étudiant, Hôpital, ID..." class="w-full bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all">
            </div>

            <div class="flex items-center gap-6">
                <button class="relative text-gray-400 hover:text-gray-600">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
                    <span class="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
                </button>
                
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm">A</div>
                    <span class="font-medium text-sm text-gray-700">Admin Profile</span>
                     <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
                </div>
            </div>
        </header>

        <!-- Content Area -->
        <div class="p-8">
            
            <!-- Dashboard Overview View -->
            <div v-if="currentView === 'dashboard'" class="space-y-8 animate-fade-in">
                
                <div class="flex justify-between items-end mb-2">
                    <h2 class="text-2xl font-bold text-gray-900">Dashboard Overview</h2>
                    <span class="text-xs text-gray-500">Dernière mise à jour: Aujourd'hui, 10:30 AM</span>
                </div>

                <!-- Stats Cards -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div @click="showUserBreakdown = !showUserBreakdown" class="bg-white p-6 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all cursor-pointer relative overflow-hidden group">
                        <div class="flex justify-between items-start">
                            <div>
                                <h3 class="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Total Utilisateurs</h3>
                                <div class="text-3xl font-extrabold text-gray-900 mb-2">{{ stats.totalUsers.toLocaleString() }}</div>
                            </div>
                            <div class="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 transition-transform duration-300" :class="showUserBreakdown ? 'rotate-180' : ''">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" /></svg>
                            </div>
                        </div>

                         <div v-if="showUserBreakdown" class="mt-4 space-y-3 border-t border-gray-100 pt-3 animate-fade-in-down">
                             <div class="flex justify-between text-sm items-center">
                                <div class="flex items-center gap-2">
                                    <div class="w-2 h-2 rounded-full bg-indigo-500"></div>
                                    <span class="text-gray-600">Étudiants</span>
                                </div>
                                <span class="font-bold text-gray-900">{{ stats.totalStudents }}</span>
                            </div>
                            <div class="flex justify-between text-sm items-center">
                                <div class="flex items-center gap-2">
                                    <div class="w-2 h-2 rounded-full bg-blue-500"></div>
                                    <span class="text-gray-600">Médecins</span>
                                </div>
                                <span class="font-bold text-gray-900">{{ stats.totalDoctors }}</span>
                            </div>
                            <div class="flex justify-between text-sm items-center">
                                <div class="flex items-center gap-2">
                                    <div class="w-2 h-2 rounded-full bg-purple-500"></div>
                                    <span class="text-gray-600">Admins</span>
                                </div>
                                <span class="font-bold text-gray-900">{{ stats.totalAdmins }}</span>
                            </div>
                        </div>
                        <div v-else>
                            <span class="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">
                                Cliquez pour voir détails
                            </span>
                        </div>
                    </div>

                     <div @click="openPendingModal" class="bg-white p-6 rounded-xl border-l-4 border-red-500 shadow-sm hover:shadow-md transition-shadow relative cursor-pointer group">
                        <div class="flex justify-between items-start">
                            <div>
                                <h3 class="text-xs font-bold text-red-500 uppercase tracking-wider mb-2">Candidatures en attente</h3>
                                <div class="text-3xl font-extrabold text-gray-900 mb-2 group-hover:text-red-600 transition-colors">{{ stats.pendingValidations }}</div>
                                <button class="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1">
                                    Voir détails →
                                </button>
                            </div>
                            <div class="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center text-red-500 group-hover:bg-red-200 transition-colors">
                                !
                            </div>
                        </div>
                    </div>

                     <div class="bg-white p-6 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                        <h3 class="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Hôpitaux Actifs</h3>
                        <div class="text-3xl font-extrabold text-gray-900 mb-2">{{ stats.activeHospitals }}</div>
                        <span class="text-xs text-gray-500">Sur {{ stats.activeWilayas }} Wilayas</span>
                    </div>
                </div>

                <!-- Distribution Chart/List -->
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <SupplyDemandChart />
                    <StudentDistribution />
                </div>

                <!-- Bottom Section: Pending & Quick Actions -->
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <!-- Top Specialties List -->
                    <div class="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                        <div class="flex justify-between items-center mb-4">
                             <h3 class="font-bold text-gray-900">Top Spécialités Demandées</h3>
                        </div>
                       
                        <div v-if="topSpecialties.length > 0" class="space-y-5">
                            <div v-for="(spec, index) in topSpecialties" :key="index">
                                <div class="flex justify-between text-sm mb-1">
                                    <span class="font-bold text-gray-800">{{ spec.nom_service }}</span>
                                    <span class="font-bold text-gray-900">{{ spec.count }} étudiants</span>
                                </div>
                                <div class="w-full bg-gray-100 rounded-full h-2.5">
                                    <div class="bg-blue-600 h-2.5 rounded-full" :style="{ width: Math.min((spec.count / topSpecialties[0].count) * 100, 100) + '%' }"></div>
                                </div>
                            </div>
                        </div>
                        <div v-else class="text-center py-6 text-gray-400 text-sm italic">
                            Aucune donnée disponible.
                        </div>
                    </div>

                    <!-- Quick Actions -->
                    <div class="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                        <h3 class="font-bold text-gray-900 mb-4">Actions Rapides</h3>
                        <div class="grid grid-cols-2 gap-4">
                             <button @click="openAddStageModal" class="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg flex flex-col items-center justify-center gap-2 transition-colors">
                                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>
                                <span class="text-xs">Nouveau Stage</span>
                            </button>
                            <button @click="openAddUserModal" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg flex flex-col items-center justify-center gap-2 transition-colors">
                                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/></svg>
                                <span class="text-xs">Nouvel Utilisateur</span>
                            </button>
                            <button @click="exportData" class="bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold py-3 rounded-lg flex flex-col items-center justify-center gap-2 transition-colors">
                                <svg class="w-6 h-6 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                                <span class="text-xs">Exporter Données</span>
                            </button>
                             <button @click="sendReminders" class="bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-bold py-3 rounded-lg flex flex-col items-center justify-center gap-2 transition-colors">
                                <svg class="w-6 h-6 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
                                <span class="text-xs">Envoyer Rappels</span>
                            </button>
                        </div>
                    </div>
                </div>

            </div>

            <!-- Gestion des Comptes View (Unified) -->
            <div v-if="currentView === 'users'" class="animate-fade-in space-y-8">
                
                <!-- Header Stats -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div class="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                        <div>
                            <p class="text-xs font-bold text-gray-500 uppercase">Total Étudiants</p>
                            <p class="text-3xl font-extrabold text-gray-900">{{ studentsList.length }}</p>
                        </div>
                        <div class="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                           <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/></svg>
                        </div>
                    </div>
                    <div class="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                         <div>
                            <p class="text-xs font-bold text-gray-500 uppercase">Encadrants Actifs</p>
                            <p class="text-3xl font-extrabold text-gray-900">{{ doctorsList.length }}</p>
                        </div>
                         <div class="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                           <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                        </div>
                    </div>
                    <div class="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                         <div>
                            <p class="text-xs font-bold text-gray-500 uppercase">Hôpitaux</p>
                            <p class="text-3xl font-extrabold text-gray-900">{{ hospitals.length }}</p>
                        </div>
                         <div class="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-purple-600">
                           <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                        </div>
                    </div>
                </div>

                <div class="flex justify-between items-center">
                    <div class="flex space-x-1 bg-gray-100 p-1 rounded-lg">
                        <button @click="activeTab = 'doctors'" :class="activeTab === 'doctors' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'" class="px-4 py-2 text-sm font-bold rounded-md transition-all flex items-center gap-2">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                            Médecins / Encadrants
                            <span v-if="searchQuery" class="ml-1 bg-gray-200 text-gray-700 py-0.5 px-2 rounded-full text-xs">{{ filteredDoctors.length }}</span>
                        </button>
                        <button @click="activeTab = 'students'" :class="activeTab === 'students' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'" class="px-4 py-2 text-sm font-bold rounded-md transition-all flex items-center gap-2">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/></svg>
                            Étudiants
                            <span v-if="searchQuery" class="ml-1 bg-gray-200 text-gray-700 py-0.5 px-2 rounded-full text-xs">{{ filteredStudents.length }}</span>
                        </button>
                        <button @click="activeTab = 'hospitals'" :class="activeTab === 'hospitals' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'" class="px-4 py-2 text-sm font-bold rounded-md transition-all flex items-center gap-2">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                            Hôpitaux
                            <span v-if="searchQuery" class="ml-1 bg-gray-200 text-gray-700 py-0.5 px-2 rounded-full text-xs">{{ filteredHospitals.length }}</span>
                        </button>
                    </div>
                    <button v-if="activeTab === 'hospitals'" @click="openAddHospitalModal" class="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700">
                        + Nouveau Hôpital
                    </button>
                     <button v-else @click="openAddUserModal" class="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700">
                        + Nouveau Compte
                    </button>
                </div>

                <div v-if="activeTab === 'doctors'" class="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm animate-fade-in">
                    <table class="w-full text-left text-sm">
                        <thead class="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase">
                            <tr>
                                <th class="px-6 py-4 font-bold">Docteur</th>
                                <th class="px-6 py-4 font-bold">Hôpital</th>
                                <th class="px-6 py-4 font-bold">Spécialité</th>
                                <th class="px-6 py-4 font-bold">Grade</th>
                                <th class="px-6 py-4 font-bold">Capacité</th>
                                <th class="px-6 py-4 font-bold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                             <tr v-if="filteredDoctors.length === 0">
                                <td colspan="6" class="px-6 py-8 text-center text-gray-500">Aucun médecin trouvé.</td>
                            </tr>
                            <tr v-for="doc in filteredDoctors" :key="doc.id_encadrant" class="hover:bg-gray-50">
                                <td class="px-6 py-4">
                                    <div class="flex items-center gap-3">
                                        <div class="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                                            {{ doc.prenom.charAt(0) }}{{ doc.nom.charAt(0) }}
                                        </div>
                                        <div>
                                            <div class="font-bold text-gray-900">Dr. <span v-html="highlightMatch(doc.nom + ' ' + doc.prenom, searchQuery)"></span></div>
                                        </div>
                                    </div>
                                </td>
                                <td class="px-6 py-4 text-gray-600">
                                    <span v-if="doc.nom_hopital" v-html="highlightMatch(doc.nom_hopital, searchQuery)"></span>
                                    <span v-else class="text-gray-400 italic text-sm">Aucun hôpital</span>
                                </td>
                                <td class="px-6 py-4">
                                    <span class="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-bold" v-html="highlightMatch(doc.specialite, searchQuery)"></span>
                                </td>
                                <td class="px-6 py-4 text-gray-500">{{ doc.grade }}</td>
                                <td class="px-6 py-4">
                                    <div class="w-24 bg-gray-100 rounded-full h-1.5 mt-1">
                                        <div class="bg-emerald-500 h-1.5 rounded-full" :style="{ width: Math.min((doc.nombre_etudiants_acceptes / doc.capacite_max) * 100, 100) + '%' }"></div>
                                    </div>
                                    <span class="text-xs text-gray-400 mt-1 block">{{ doc.nombre_etudiants_acceptes || 0 }} / {{ doc.capacite_max }} Étudiants</span>
                                </td>
                                <td class="px-6 py-4 text-right">
                                    <div class="flex items-center justify-end gap-2">
                                        <button @click="openEditUserModal(doc, 'doctor')" class="flex items-center gap-1 bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors">
                                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                                            Modifier
                                        </button>
                                        <button @click="openDeleteModal(doc, 'doctor')" class="flex items-center gap-1 bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors">
                                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                            Supprimer
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- Students Tab -->
                <div v-if="activeTab === 'students'" class="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm animate-fade-in">
                    <table class="w-full text-left text-sm">
                        <thead class="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase">
                            <tr>
                                <th class="px-6 py-4 font-bold">Étudiant</th>
                                <th class="px-6 py-4 font-bold">Matricule</th>
                                <th class="px-6 py-4 font-bold">Niveau</th>
                                <th class="px-6 py-4 font-bold">Spécialité</th>
                                <th class="px-6 py-4 font-bold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            <tr v-if="filteredStudents.length === 0">
                                <td colspan="5" class="px-6 py-8 text-center text-gray-500">Aucun étudiant trouvé.</td>
                            </tr>
                            <tr v-for="stu in filteredStudents" :key="stu.id_etudiant" class="hover:bg-gray-50">
                                <td class="px-6 py-4">
                                    <div class="font-bold text-gray-900" v-html="highlightMatch(stu.nom + ' ' + stu.prenom, searchQuery)"></div>
                                    <div class="text-xs text-gray-500" v-html="highlightMatch(stu.email, searchQuery)"></div>
                                </td>
                                <td class="px-6 py-4 font-mono text-gray-600" v-html="highlightMatch(stu.matricule, searchQuery)"></td>
                                <td class="px-6 py-4 font-bold text-gray-800">{{ stu.niveau_etude }}</td>
                                 <td class="px-6 py-4">
                                     <span v-if="stu.specialite" class="bg-indigo-50 text-indigo-700 px-2 py-1 rounded text-xs font-bold">{{ stu.specialite }}</span>
                                     <span v-else class="text-gray-400">-</span>
                                </td>
                                <td class="px-6 py-4 text-right">
                                    <div class="flex items-center justify-end gap-2">
                                        <button @click="openEditUserModal(stu, 'student')" class="flex items-center gap-1 bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors">
                                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                                            Modifier
                                        </button>
                                        <button @click="openDeleteModal(stu, 'user')" class="flex items-center gap-1 bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors">
                                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                            Supprimer
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- Hospitals Tab -->
                 <div v-if="activeTab === 'hospitals'" class="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm animate-fade-in">
                    <table class="w-full text-left text-sm">
                        <thead class="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase">
                            <tr>
                                <th class="px-6 py-4 font-bold">Nom de l'Hôpital</th>
                                <th class="px-6 py-4 font-bold">Ville</th>
                                <th class="px-6 py-4 font-bold">Adresse</th>
                                <th class="px-6 py-4 font-bold text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                             <tr v-if="filteredHospitals.length === 0">
                                <td colspan="4" class="px-6 py-8 text-center text-gray-500">Aucun hôpital trouvé.</td>
                            </tr>
                            <tr v-for="h in filteredHospitals" :key="h.id_hopital" class="hover:bg-gray-50">
                                <td class="px-6 py-4 font-bold text-gray-900" v-html="highlightMatch(h.nom, searchQuery)"></td>
                                <td class="px-6 py-4" v-html="highlightMatch(h.ville, searchQuery)"></td>
                                <td class="px-6 py-4 text-gray-500">{{ h.adresse }}</td>
                                <td class="px-6 py-4 text-right">
                                    <div class="flex items-center justify-end gap-2">
                                        <button @click="openEditHospitalModal(h)" class="flex items-center gap-1 bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors">
                                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                                            Modifier
                                        </button>
                                        <button @click="openDeleteModal(h, 'hospital')" class="flex items-center gap-1 bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors">
                                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                            Supprimer
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

            </div>

            <!-- Stages Management View -->
            <div v-if="currentView === 'stages'" class="animate-fade-in">
                <div class="flex justify-end items-center mb-6">
                    <button @click="openAddStageModal" class="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-emerald-700">Créer un Stage</button>
                </div>

                <!-- Add Stage Modal -->
                <Transition
                    enter-active-class="transition ease-out duration-300"
                    enter-from-class="opacity-0"
                    enter-to-class="opacity-100"
                    leave-active-class="transition ease-in duration-200"
                    leave-from-class="opacity-100"
                    leave-to-class="opacity-0"
                >
                    <div v-if="showAddStageModal" class="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-start justify-center pt-24 z-50">
                        <div class="bg-white rounded-xl p-8 max-w-2xl w-full mx-4 shadow-2xl relative transform transition-all" @click.stop>
                            <h3 class="text-2xl font-bold text-gray-900 mb-6">{{ editingStage ? 'Modifier l\'offre de stage' : 'Créer une nouvelle offre de stage' }}</h3>
                            <form @submit.prevent="saveStage" class="space-y-4">
                                <!-- Title -->
                                <div class="relative">
                                    <label class="block text-sm font-medium text-gray-700 mb-1">Titre du stage</label>
                                    <input v-model="stageForm.titre" :class="{'border-red-500 ring-2 ring-red-200': errors.titre, 'border-gray-200': !errors.titre}" type="text" class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none transition-all" placeholder="Ex: Stage Cardiologie Interne">
                                    <div v-if="errors.titre" class="absolute -top-2 right-0 bg-red-500 text-white text-[10px] uppercase font-bold px-2 py-0.5 rounded shadow-sm animate-bounce">Requis !</div>
                                </div>

                                <!-- Encadrant Selection -->
                                <div class="grid grid-cols-2 gap-4">
                                    <div class="relative">
                                        <label class="block text-sm font-medium text-gray-700 mb-1">Médecin Encadrant</label>
                                        <select v-model="stageForm.id_encadrant" :class="{'border-red-500 ring-2 ring-red-200': errors.id_encadrant, 'border-gray-200': !errors.id_encadrant}" class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none max-h-48 transition-all">
                                            <option value="">Choisir un médecin</option>
                                            <option v-for="doc in doctorsList" :key="doc.id_encadrant" :value="doc.id_encadrant">
                                                Dr. {{ doc.nom }} {{ doc.prenom }}
                                            </option>
                                        </select>
                                        <div v-if="errors.id_encadrant" class="absolute -top-2 right-0 bg-red-500 text-white text-[10px] uppercase font-bold px-2 py-0.5 rounded shadow-sm animate-bounce">Requis !</div>
                                    </div>
                                    <div>
                                        <label class="block text-sm font-medium text-gray-700 mb-1">Lieu (Hôpital)</label>
                                        <input v-model="stageForm.lieu" type="text" class="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none transition-all placeholder-gray-400" placeholder="Nom de l'hôpital">
                                    </div>
                                </div>
                                
                                <!-- Dates & Places -->
                                <div class="grid grid-cols-3 gap-4">
                                    <div class="relative">
                                        <label class="block text-sm font-medium text-gray-700 mb-1">Date Début</label>
                                        <input v-model="stageForm.date_debut" :class="{'border-red-500 ring-2 ring-red-200': errors.date_debut, 'border-gray-200': !errors.date_debut}" type="date" class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none transition-all">
                                        <div v-if="errors.date_debut" class="absolute -top-2 right-0 bg-red-500 text-white text-[10px] uppercase font-bold px-2 py-0.5 rounded shadow-sm animate-bounce">Requis !</div>
                                    </div>
                                    <div class="relative">
                                        <label class="block text-sm font-medium text-gray-700 mb-1">Date Fin</label>
                                        <input v-model="stageForm.date_fin" :class="{'border-red-500 ring-2 ring-red-200': errors.date_fin, 'border-gray-200': !errors.date_fin}" type="date" class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none transition-all">
                                        <div v-if="errors.date_fin" class="absolute -top-2 right-0 bg-red-500 text-white text-[10px] uppercase font-bold px-2 py-0.5 rounded shadow-sm animate-bounce">Requis !</div>
                                    </div>
                                    <div class="relative">
                                        <label class="block text-sm font-medium text-gray-700 mb-1">Nb Places</label>
                                        <input v-model="stageForm.nb_places" :class="{'border-red-500 ring-2 ring-red-200': errors.nb_places, 'border-gray-200': !errors.nb_places}" type="number" min="1" class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none transition-all">
                                        <div v-if="errors.nb_places" class="absolute -top-2 right-0 bg-red-500 text-white text-[10px] uppercase font-bold px-2 py-0.5 rounded shadow-sm animate-bounce">Requis !</div>
                                        <div class="text-xs text-gray-400 mt-1">Lié à la capacité max</div>
                                    </div>
                                </div>

                                <!-- Description -->
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                    <textarea v-model="stageForm.description" rows="3" class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" placeholder="Détails du stage..."></textarea>
                                </div>

                                 <!-- Status -->
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">Statut / Tag</label>
                                    <select v-model="stageForm.statut" class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none">
                                        <option value="PUBLIE">Publié (Standard)</option>
                                        <option value="RECOMMANDE">Recommandé</option>
                                        <option value="PLACES_LIMITEES">Places Limitées</option>
                                        <option value="NOUVEAU">Nouveau</option>
                                        <option value="ARCHIVE">Archivé</option>
                                    </select>
                                </div>

                                <!-- Year Requirement -->
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">Année requise</label>
                                    <select v-model="stageForm.annee_requise" class="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none">
                                        <option :value="null">Toutes années</option>
                                        <option :value="1">1ère année</option>
                                        <option :value="2">2ème année</option>
                                        <option :value="3">3ème année</option>
                                        <option :value="4">4ème année</option>
                                        <option :value="5">5ème année</option>
                                        <option :value="6">6ème année</option>
                                    </select>
                                    <div class="text-xs text-gray-500 mt-1">Sélectionnez l'année d'études requise pour ce stage</div>
                                </div>

                                <div class="flex justify-end gap-3 mt-6">
                                    <button type="button" @click="showAddStageModal = false" class="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium">Annuler</button>
                                    <button type="submit" class="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg font-bold">{{ editingStage ? 'Modifier' : 'Publier' }}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                </Transition>

                 <div class="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                     <table class="w-full text-left">
                                <thead class="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Titre</th>
                                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Encadrant</th>
                                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Lieu</th>
                                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Année</th>
                                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date Début</th>
                                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Places</th>
                                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                         <tbody class="divide-y divide-gray-100">
                             <tr v-for="stage in stagesList" :key="stage.id_stage" class="hover:bg-gray-50 transition-colors">
                                 <td class="px-6 py-5">
                                     <div class="font-semibold text-gray-900">{{ stage.titre }}</div>
                                 </td>
                                 <td class="px-6 py-5">
                                     <div class="text-sm text-gray-700">Dr. {{ stage.encadrant_nom }} {{ stage.encadrant_prenom }}</div>
                                 </td>
                                 <td class="px-6 py-5">
                                     <div class="text-sm text-gray-700">{{ stage.lieu }}</div>
                                 </td>
                                 <td class="px-6 py-5">
                                     
                                     <span v-if="stage.annee_requise" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                         {{ stage.annee_requise }}ème
                                     </span>
                                     <span v-else class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                                         Toutes
                                     </span>
                                 </td>
                                 <td class="px-6 py-5">
                                     <div class="text-sm text-gray-700">{{ new Date(stage.date_debut).toLocaleDateString('fr-FR') }}</div>
                                 </td>
                                 <td class="px-6 py-5">
                                     <div class="text-sm text-gray-700">{{ stage.nb_places }}</div>
                                 </td>
                                 <td class="px-6 py-5">
                                     <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium" :class="{
                                         'bg-green-100 text-green-800': stage.statut === 'PUBLIE',
                                         'bg-yellow-100 text-yellow-800': stage.statut === 'BROUILLON',
                                         'bg-gray-100 text-gray-800': stage.statut === 'ARCHIVE'
                                     }">
                                         {{ stage.statut }}
                                     </span>
                                 </td>
                                 <td class="px-6 py-5 text-right">
                                     <div class="flex items-center justify-end gap-2">
                                         <button @click="openEditStageModal(stage)" class="flex items-center gap-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-2 rounded-lg text-xs font-bold transition-all hover:shadow-sm">
                                             <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
                                             Modifier
                                         </button>
                                         <button @click="openDeleteModal(stage, 'stage')" class="flex items-center gap-1.5 bg-red-50 text-red-700 hover:bg-red-100 px-3 py-2 rounded-lg text-xs font-bold transition-all hover:shadow-sm">
                                             <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                             Supprimer
                                         </button>
                                     </div>
                                 </td>
                             </tr>
                         </tbody>
                     </table>
                 </div>
            </div>

            <!-- Placeholder for other views -->
            <div v-if="currentView === 'reports'" class="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-gray-200">
                <div class="bg-blue-50 p-4 rounded-full mb-4">
                    <svg class="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
                </div>
                <h3 class="text-xl font-bold text-gray-900">Rapports & Statistiques</h3>
                <p class="text-gray-500 mt-2">Section en cours de développement...</p>
            </div>

        </div>
    </main>
    <!-- Hospital Modal -->
    <div v-if="showHospitalModal" class="fixed inset-0 backdrop-blur-sm bg-gray-900/30 flex items-center justify-center z-50">
        <div class="bg-white rounded-xl shadow-xl w-full max-w-md p-6 animate-fade-in-up">
            <h3 class="text-xl font-bold text-gray-900 mb-6">{{ editingHospital ? 'Modifier Hôpital' : 'Ajouter Hôpital' }}</h3>
            
            <form @submit.prevent="saveHospital" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Nom de l'Hôpital</label>
                    <input v-model="hospitalForm.nom" type="text" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all">
                </div>

                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Ville</label>
                    <input v-model="hospitalForm.ville" type="text" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all">
                </div>

                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Adresse</label>
                    <textarea v-model="hospitalForm.adresse" rows="3" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"></textarea>
                </div>

                <div class="flex justify-end gap-3 mt-6">
                    <button type="button" @click="showHospitalModal = false" class="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors">Annuler</button>
                    <button type="submit" class="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition-colors">
                        {{ editingHospital ? 'Mettre à jour' : 'Ajouter' }}
                    </button>
                </div>
            </form>
        </div>
    </div>

    <!-- Add User Modal -->
    <div v-if="showAddUserModal" class="fixed inset-0 backdrop-blur-sm bg-gray-900/30 flex items-center justify-center z-50">
        <div class="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6 animate-fade-in-up max-h-[90vh] overflow-y-auto">
            <h3 class="text-xl font-bold text-gray-900 mb-6">{{ editingUser ? 'Modifier le Compte' : 'Créer un Nouveau Compte' }}</h3>
            
            <form @submit.prevent="saveUser" class="space-y-4">
                
                <!-- Role Selection (Disabled in Edit Mode) -->
                <div class="grid grid-cols-3 gap-4 mb-6">
                    <label class="cursor-pointer border rounded-lg p-3 text-center transition-all" :class="[userForm.role === 'MEDECIN' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 hover:bg-gray-50', editingUser ? 'opacity-50 pointer-events-none' : '']">
                        <input type="radio" v-model="userForm.role" value="MEDECIN" class="hidden" :disabled="editingUser">
                        <div class="font-bold">Médecin / Encadrant</div>
                    </label>
                    <label class="cursor-pointer border rounded-lg p-3 text-center transition-all" :class="[userForm.role === 'ETUDIANT' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 hover:bg-gray-50', editingUser ? 'opacity-50 pointer-events-none' : '']">
                        <input type="radio" v-model="userForm.role" value="ETUDIANT" class="hidden" :disabled="editingUser">
                        <div class="font-bold">Étudiant</div>
                    </label>
                     <label class="cursor-pointer border rounded-lg p-3 text-center transition-all" :class="[userForm.role === 'ADMIN' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 hover:bg-gray-50', editingUser ? 'opacity-50 pointer-events-none' : '']">
                        <input type="radio" v-model="userForm.role" value="ADMIN" class="hidden" :disabled="editingUser">
                        <div class="font-bold">Administrateur</div>
                    </label>
                </div>

                <!-- Common Fields -->
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Nom</label>
                        <input v-model="userForm.nom" type="text" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Prénom</label>
                        <input v-model="userForm.prenom" type="text" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                    </div>
                </div>

                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input v-model="userForm.email" type="email" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Mot de passe <span v-if="editingUser" class="text-xs text-gray-400 font-normal">(Laisser vide pour ne pas changer)</span></label>
                    <div class="relative">
                        <input v-model="userForm.password" :type="showPassword ? 'text' : 'password'" :required="!editingUser" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                        <button type="button" @click="showPassword = !showPassword" class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none">
                            <svg v-if="showPassword" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                            <svg v-else class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                        </button>
                    </div>
                </div>

                <hr class="border-gray-100 my-4" v-if="userForm.role !== 'ADMIN'">

                <!-- Medecin Fields -->
                <div v-if="userForm.role === 'MEDECIN'" class="space-y-4 animate-fade-in">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-1">Hôpital d'affectation</label>
                        <select v-model="userForm.id_hopital" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white">
                            <option value="">Sélectionner un hôpital...</option>
                            <option v-for="h in hospitals" :key="h.id_hopital" :value="h.id_hopital">{{ h.nom }} ({{ h.ville }})</option>
                        </select>
                    </div>
                     <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Spécialité</label>
                            <input v-model="userForm.specialite" type="text" placeholder="ex: Cardiologie" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Grade</label>
                            <select v-model="userForm.grade" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white">
                                <option value="Assistant">Assistant</option>
                                <option value="Maître Assistant">Maître Assistant</option>
                                <option value="Maître de Conférences">Maître de Conférences</option>
                                <option value="Professeur">Professeur</option>
                            </select>
                        </div>
                    </div>
                </div>

                <!-- Etudiant Fields -->
                <div v-if="userForm.role === 'ETUDIANT'" class="space-y-4 animate-fade-in">
                     <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Matricule</label>
                            <input v-model="userForm.matricule" type="text" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                        </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Niveau</label>
                            <select v-model="userForm.niveau_etude" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white">
                                <option value="4ème Année">4ème Année</option>
                                <option value="5ème Année">5ème Année</option>
                                <option value="6ème Année">6ème Année</option>
                                <option value="7ème Année">7ème Année</option>
                            </select>
                        </div>
                    </div>
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-1">Spécialité</label>
                            <input v-model="userForm.specialite" type="text" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" placeholder="ex: Cardiologie, ou laisser vide">
                        </div>
                    </div>

                <div class="flex justify-end gap-3 mt-8">
                    <button type="button" @click="showAddUserModal = false" class="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors">Annuler</button>
                    <button type="submit" class="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition-colors">
                        {{ editingUser ? 'Sauvegarder les modifications' : 'Créer le Compte' }}
                    </button>
                </div>
            </form>
        </div>
    </div>
    
    <!-- Add/Edit Stage Modal -->
    <div v-if="showAddStageModal" class="fixed inset-0 backdrop-blur-sm bg-gray-900/30 flex items-center justify-center z-50">
        <div class="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6 animate-fade-in-up max-h-[90vh] overflow-y-auto">
            <h3 class="text-xl font-bold text-gray-900 mb-6">{{ editingStage ? 'Modifier le Stage' : 'Publier une Nouvelle Offre' }}</h3>
            
            <form @submit.prevent="saveStage" class="space-y-4">
                <div>
                     <label class="block text-sm font-medium text-gray-700 mb-1">Titre du Stage</label>
                     <input v-model="stageForm.titre" type="text" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" placeholder="ex: Cardiologie Interventionnelle">
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div>
                         <label class="block text-sm font-medium text-gray-700 mb-1">Encadrant Responsable</label>
                         <select v-model="stageForm.id_encadrant" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white">
                            <option value="">Choisir un médecin...</option>
                            <option v-for="doc in doctorsList" :key="doc.id_encadrant" :value="doc.id_encadrant">{{ doc.nom }} {{ doc.prenom }} ({{ doc.specialite }})</option>
                        </select>
                    </div>
                     <div>
                         <label class="block text-sm font-medium text-gray-700 mb-1">Année Requise (Ciblage)</label>
                         <select v-model="stageForm.annee_requise" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white">
                            <option :value="null">Toutes les années</option>
                            <option value="4">4ème Année</option>
                            <option value="5">5ème Année</option>
                            <option value="6">6ème Année</option>
                            <option value="7">7ème Année</option>
                        </select>
                    </div>
                </div>

                <div>
                     <label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
                     <textarea v-model="stageForm.description" rows="3" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"></textarea>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div>
                         <label class="block text-sm font-medium text-gray-700 mb-1">Date Début</label>
                         <input v-model="stageForm.date_debut" type="date" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                    </div>
                     <div>
                         <label class="block text-sm font-medium text-gray-700 mb-1">Date Fin</label>
                         <input v-model="stageForm.date_fin" type="date" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                    </div>
                </div>

                 <div class="grid grid-cols-2 gap-4">
                    <div>
                         <label class="block text-sm font-medium text-gray-700 mb-1">Hôpital / Lieu</label>
                         <input v-model="stageForm.lieu" type="text" class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-gray-50" readonly placeholder="Auto-rempli selon l'encadrant">
                    </div>
                     <div>
                         <label class="block text-sm font-medium text-gray-700 mb-1">Nombre de places</label>
                         <input v-model="stageForm.nb_places" type="number" min="1" required class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none">
                    </div>
                </div>

                <div class="flex justify-end gap-3 mt-8">
                    <button type="button" @click="showAddStageModal = false" class="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors">Annuler</button>
                    <button type="submit" class="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition-colors">
                        {{ editingStage ? 'Sauvegarder' : 'Publier le Stage' }}
                    </button>
                </div>
            </form>
        </div>
    </div>
    
    <!-- Delete Confirmation Modal -->
    <div v-if="showDeleteModal" class="fixed inset-0 backdrop-blur-sm bg-gray-900/30 flex items-center justify-center z-50">
        <div class="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 animate-fade-in-up">
            <div class="text-center">
                <div class="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg class="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                </div>
                <h3 class="text-lg font-bold text-gray-900 mb-2">Confirmer la suppression</h3>
                <p class="text-gray-500 text-sm mb-6">Êtes-vous sûr de vouloir supprimer cet élément ? Cette action est irréversible et effacera toutes les données associées.</p>
                <div class="flex justify-center gap-3">
                    <button @click="showDeleteModal = false" class="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors">Annuler</button>
                    <button @click="confirmDelete" class="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold transition-colors">Supprimer</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Toast Notification -->
    <div v-if="notification.show" class="fixed bottom-6 right-6 z-50 animate-fade-in-up">
        <div class="bg-gray-900/90 backdrop-blur text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3">
            <svg v-if="notification.type === 'success'" class="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
            <svg v-else class="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
            <span class="font-medium">{{ notification.message }}</span>
        </div>
    </div>

    <!-- Global Alert Modal -->
    <AlertModal 
        :show="alertState.show" 
        :type="alertState.type" 
        :title="alertState.title" 
        :message="alertState.message" 
        @close="alertState.show = false" 
    />

    <!-- Pending Candidatures Modal -->
    <div v-if="showPendingModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
        <div class="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[80vh] flex flex-col overflow-hidden animate-fade-in-down">
            <!-- Header -->
            <div class="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                        <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                    <div>
                        <h3 class="text-xl font-bold text-gray-900">Candidatures en Attente</h3>
                        <p class="text-sm text-gray-500">Liste des étudiants attendant une validation par leur encadrant.</p>
                    </div>
                </div>
                <button @click="showPendingModal = false" class="text-gray-400 hover:text-gray-600 transition-colors">
                    <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>

            <!-- Search Bar -->
            <div class="px-6 py-4 bg-white border-b border-gray-100">
                <div class="relative">
                    <span class="absolute inset-y-0 left-0 flex items-center pl-3">
                         <svg class="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                    </span>
                    <input 
                        v-model="searchPending" 
                        type="text" 
                        placeholder="Rechercher un étudiant ou un docteur..." 
                        class="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-red-100 focus:border-red-400 transition-all text-sm outline-none"
                    >
                </div>
            </div>

            <!-- Body -->
            <div class="p-6 overflow-y-auto custom-scrollbar">
                <div v-if="loadingPending" class="flex justify-center py-10">
                    <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-red-600"></div>
                </div>
                
                <div v-else-if="filteredPendingCandidatures.length === 0" class="text-center py-10 text-gray-500">
                    <svg v-if="pendingCandidatures.length === 0" class="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <svg v-else class="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                    
                    <p v-if="pendingCandidatures.length === 0" class="text-lg font-medium">Aucune candidature en attente !</p>
                    <p v-else class="text-lg font-medium">Aucun résultat trouvé.</p>
                </div>

                <div v-else class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="text-xs font-bold text-gray-500 uppercase tracking-wider border-b border-gray-100">
                                <th class="pb-3 pl-2">Étudiant</th>
                                <th class="pb-3">Stage Demandé</th>
                                <th class="pb-3">Docteur Responsable</th>
                                <th class="pb-3 text-right pr-2">Depuis le</th>
                            </tr>
                        </thead>
                        <tbody class="text-sm divide-y divide-gray-50">
                            <tr v-for="app in filteredPendingCandidatures" :key="app.id_candidature" class="hover:bg-gray-50 transition-colors">
                                <td class="py-3 pl-2">
                                    <div class="font-bold text-gray-900">{{ app.student_nom }} {{ app.student_prenom }}</div>
                                </td>
                                <td class="py-3">
                                    <div class="font-medium text-gray-800">{{ app.stage_titre }}</div>
                                    <div class="text-xs text-gray-500">Début: {{ new Date(app.date_debut).toLocaleDateString() }}</div>
                                </td>
                                <td class="py-3">
                                    <div class="flex items-center gap-2">
                                        <div class="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                                            DR
                                        </div>
                                        <div>
                                            <div class="font-bold text-gray-900">{{ app.doctor_nom }} {{ app.doctor_prenom }}</div>
                                            <!-- <div class="text-xs text-blue-600 cursor-pointer hover:underline">Envoyer rappel</div> -->
                                        </div>
                                    </div>
                                </td>
                                <td class="py-3 text-right pr-2 text-gray-500 font-medium">
                                    {{ new Date(app.date_candidature).toLocaleDateString() }}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Footer -->
            <div class="p-6 border-t border-gray-100 bg-gray-50 flex justify-end">
                <button @click="showPendingModal = false" class="px-6 py-2 bg-white border border-gray-200 text-gray-700 font-bold rounded-lg hover:bg-gray-100 transition-colors">
                    Fermer
                </button>
            </div>
        </div>
    </div>

</div>
</template>

<style scoped>
/* Simple Fade In Animation */
@keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
}

@keyframes fadeInDown {
    from { opacity: 0; transform: translateY(-5px); }
    to { opacity: 1; transform: translateY(0); }
}

.animate-fade-in {
    animation: fadeIn 0.4s ease-out forwards;
}

.animate-fade-in-down {
    animation: fadeInDown 0.3s ease-out forwards;
}
</style>
