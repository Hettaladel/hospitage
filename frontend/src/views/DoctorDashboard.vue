<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import axios from '../utils/axios'

const router = useRouter()
const user = ref(null)
const doctorProfile = ref(null)
const activeTab = ref('overview') // overview, applications, messages, students
const stats = ref({
  pending_requests: 0,
  accepted_students: 0,
  active_stages: 0
})
const applications = ref([])
const stages = ref([])
const loadingApps = ref(false)
const loadingStages = ref(false)

// Messages State
const conversations = ref([])
const activeConversation = ref(null)
const messages = ref([])
const newMessage = ref('')
const loadingMessages = ref(false)
let messageInterval = null
const unreadMessagesCount = ref(0)

// Modal States
const showDetailsModal = ref(false)
const showStatusModal = ref(false)
const selectedApplication = ref(null)
const statusAction = ref(null) // 'ACCEPTEE' or 'REFUSEE'
const statusMessage = ref('')
const processingStatus = ref(false)

// Initialization
onMounted(async () => {
  const userData = localStorage.getItem('user')
  if (userData) {
    user.value = JSON.parse(userData)
    if (user.value.role !== 'MEDECIN') {
        router.push('/')
        return
    }
    await fetchDoctorProfile()
    await fetchDoctorProfile()
    fetchStats()
    fetchUnreadMessagesCount()
  } else {
    router.push('/login')
  }
})

// Fetch Data
const fetchDoctorProfile = async () => {
    try {
        const response = await axios.get('/doctor/me')
        doctorProfile.value = response.data
    } catch (error) {
        console.error('Error fetching profile:', error)
    }
}

const fetchStats = async () => {
    try {
        const response = await axios.get('/doctor/dashboard/stats')
        stats.value = response.data
    } catch (error) {
        console.error('Error fetching stats:', error)
    }
}

const fetchStages = async () => {
    loadingStages.value = true
    try {
        const response = await axios.get('/doctor/stages')
        stages.value = response.data
    } catch (error) {
        console.error('Error fetching stages:', error)
    } finally {
        loadingStages.value = false
    }
}

const fetchApplications = async () => {
    loadingApps.value = true
    try {
        const response = await axios.get('/doctor/applications')
        applications.value = response.data
    } catch (error) {
        console.error('Error fetching applications:', error)
    } finally {
        loadingApps.value = false
    }
}

// Application Actions
// Application Actions
const openStatusModal = (app, status) => {
    selectedApplication.value = app
    statusAction.value = status
    statusMessage.value = ''
    showStatusModal.value = true
}

const confirmStatusUpdate = async () => {
    if (!selectedApplication.value || !statusAction.value) return
    
    processingStatus.value = true
    try {
        await axios.put(`/doctor/applications/${selectedApplication.value.id_candidature}/status`, {
            statut: statusAction.value,
            message: statusMessage.value
        })
        
        // Refresh data
        await Promise.all([
            fetchStats(),
            fetchApplications()
        ])
        
        showStatusModal.value = false
        showDetailsModal.value = false // Close details if open
        selectedApplication.value = null
    } catch (error) {
        const msg = error.response?.data?.error || error.response?.data?.message || 'Erreur inconnue'
        alert(`Erreur lors de la mise à jour: ${msg}`)
        console.error(error)
    } finally {
        processingStatus.value = false
    }
}

// Application Details

// Application Details
const openDetails = (app) => {
    selectedApplication.value = app
    showDetailsModal.value = true
}

const closeDetailsModal = () => {
    showDetailsModal.value = false
    selectedApplication.value = null
}

const getFileUrl = (path) => {
    if (!path) return ''
    // Check if path already contains applications/
    const fullPath = path.includes('applications/') ? path : `applications/${path}`
    return `http://localhost:3000/uploads/${fullPath}`
}

const getPdfPreviewUrl = (path) => {
    const url = getFileUrl(path)
    return `${url}#toolbar=0&navpanes=0&view=Fit`
}

// Contact Student Logic
const contactStudent = async (app) => {
    closeDetailsModal()
    
    // Switch to messages tab
    activeTab.value = 'messages'
    
    // Try to find existing conversation
    if (!conversations.value.length) {
        await fetchConversations()
    }
    
    // The student's ID comes from the application object
    // CANDIDATURES table has id_etudiant, but that is the KEY to the etudiants table.
    // The messages table links users (utilisateurs).
    // The application object returned by the backend (join query) likely has the student's USER ID or we need to derive it.
    // Let's check the SQL query in doctor.routes.js to be sure which ID we have.
    // Assuming we have 'id_etudiant' (student profile id) inside 'app'.
    // Wait, the conversation logic needs 'id_utilisateur' (user id).
    // I need to be sure the application object provides the student's user_id.
    
    // Checking previous file content of 'DoctorDashboard.vue', the 'app' object in 'pendingApplications' has:
    // app.etudiant_nom, app.etudiant_prenom, app.etudiant_specialite...
    
    // We now have app.etudiant_user_id from the backend update.
    const targetUserId = app.etudiant_user_id
    
    // 1. Check if conversation exists
    const existingConv = conversations.value.find(c => c.other_user_id === targetUserId)
    
    if (existingConv) {
        activeConversation.value = existingConv
        fetchMessages()
    } else {
        // 2. If not, create a temporary conversation object to start the chat
        activeConversation.value = {
            other_user_id: targetUserId,
            nom: app.etudiant_nom,
            prenom: app.etudiant_prenom,
            unread_count: 0
        }
        // Clears messages as it's new
        messages.value = []
        }
}

const deleteMessage = async (msgId) => {
    if (!confirm('Supprimer ce message ?')) return;
    try {
        await axios.put(`/messages/${msgId}/delete`, { currentUserId: user.value.id_utilisateur });
        
        // Remove from list immediately
        messages.value = messages.value.filter(m => m.id_message !== msgId);
        
        // Update last message in convo list if needed (optional optimization)
        fetchConversations();
    } catch (err) {
        console.error('Error deleting message:', err);
    }
}

const reactToMessage = async (msgId, reaction) => {
    // If clicking same reaction, toggle off (null)
    const msg = messages.value.find(m => m.id_message === msgId);
    const newReaction = msg.reaction === reaction ? null : reaction;
    
    // Optimistic update
    msg.reaction = newReaction;
    
    try {
        await axios.put(`/messages/${msgId}/react`, { reaction: newReaction });
    } catch (err) {
        console.error('Error reacting:', err);
        // Revert on error
        msg.reaction = msg.reaction === reaction ? null : reaction; 
    }
}



// Computed
const filteredApplications = computed(() => {
    // Determine filter based on some internal state if needed, or just show all sorted
    // Let's split by status groups if we want, but for now just returning all or filtering by active tab logic if we had sub-tabs
    return applications.value
})

const pendingApplications = computed(() => applications.value.filter(a => a.statut === 'EN_ATTENTE'))
const processedApplications = computed(() => applications.value.filter(a => a.statut !== 'EN_ATTENTE'))


// --- Messaging Logic ---

const fetchConversations = async () => {
  if (!user.value) return
  try {
    const response = await axios.get(`/messages/conversations/${user.value.id_utilisateur}`)
    conversations.value = response.data
    
    // Update unread count
    const totalUnread = conversations.value.reduce((sum, conv) => sum + conv.unread_count, 0)
    unreadMessagesCount.value = totalUnread
  } catch (error) {
    console.error('Error fetching conversations:', error)
  }
}

const fetchUnreadMessagesCount = async () => {
  if (!user.value) return
  try {
    const response = await axios.get(`/messages/unread-count/${user.value.id_utilisateur}`)
    unreadMessagesCount.value = response.data.count
  } catch (error) {
    console.error('Error fetching unread messages count:', error)
  }
}

const fetchMessages = async () => {
  if (!activeConversation.value) return
  try {
    const response = await axios.get(
      `/messages/conversation/${activeConversation.value.other_user_id}`,
      { params: { currentUserId: user.value.id_utilisateur } }
    )
    messages.value = response.data
    
    // Mark as read
    await axios.put(
      `/messages/mark-read-from/${activeConversation.value.other_user_id}`,
      null,
      { params: { currentUserId: user.value.id_utilisateur } }
    )
    
    setTimeout(scrollToBottom, 100)
  } catch (error) {
    console.error('Error fetching messages:', error)
  }
}

const sendMessage = async () => {
  if (!newMessage.value.trim() || !activeConversation.value) return
  
  try {
    await axios.post('/messages', {
      id_expediteur: user.value.id_utilisateur,
      id_destinataire: activeConversation.value.other_user_id,
      contenu: newMessage.value
    })
    
    newMessage.value = ''
    await fetchMessages()
    await fetchConversations() // update last message
  } catch (error) {
    console.error('Error sending message:', error)
  }
}

const scrollToBottom = () => {
  const container = document.getElementById('chat-container')
  if (container) {
    container.scrollTop = container.scrollHeight
  }
}

// Watchers for tab switching
watch(activeTab, (newTab) => {
    if (newTab === 'applications') {
        fetchApplications()
    }
    if (newTab === 'stages') {
        fetchStages()
    }
    if (newTab === 'messages') {
        fetchConversations()
        messageInterval = setInterval(() => {
            fetchConversations()
            if (activeConversation.value) fetchMessages()
        }, 5000)
    } else {
        if (messageInterval) clearInterval(messageInterval)
    }
})

const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  router.push('/')
}
</script>

<template>
<div class="min-h-screen bg-gray-50 font-sans flex text-gray-800">
    
    <!-- Sidebar -->
    <aside class="w-64 bg-white border-r border-gray-200 flex flex-col fixed h-full z-20">
        <div class="p-6 border-b border-gray-100">
            <div class="flex flex-col items-center gap-2">
                <img src="/logo.png" alt="Hospitage Logo" class="h-20 w-auto object-contain" />
                <p class="text-xs text-gray-400 uppercase tracking-wider font-semibold text-center">Espace Médecin</p>
            </div>
        </div>

        <nav class="flex-1 p-4 space-y-1">
            <button 
                @click="activeTab = 'overview'" 
                :class="activeTab === 'overview' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'"
                class="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all"
            >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/></svg>
                Vue d'ensemble
            </button>

            <button 
                @click="activeTab = 'applications'" 
                :class="activeTab === 'applications' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'"
                class="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all"
            >
                <div class="relative">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                    <span v-if="stats.pending_requests > 0" class="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
                </div>
                Candidatures
                <span v-if="stats.pending_requests > 0" class="ml-auto bg-red-100 text-red-600 px-2 py-0.5 rounded-full text-xs font-bold">{{ stats.pending_requests }}</span>
            </button>

            <button 
                @click="activeTab = 'messages'" 
                :class="activeTab === 'messages' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'"
                class="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all"
            >
                <div class="relative">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                    <span v-if="unreadMessagesCount > 0" class="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white">
                        {{ unreadMessagesCount }}
                    </span>
                </div>
                Messagerie
            </button>

            <button 
                @click="activeTab = 'stages'" 
                :class="activeTab === 'stages' ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'"
                class="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all"
            >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg>
                Mes Stages
            </button>
        </nav>

        <div class="p-4 border-t border-gray-100">
            <div class="flex items-center gap-3 mb-4 px-2">
                <div class="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                    {{ user?.prenom?.[0] }}{{ user?.nom?.[0] }}
                </div>
                <div class="overflow-hidden">
                    <p class="text-sm font-bold truncate">Dr. {{ user?.nom }}</p>
                    <p class="text-xs text-gray-500 truncate">{{ doctorProfile?.specialite || 'Médecin' }}</p>
                </div>
            </div>
            <button @click="logout" class="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-200 hover:bg-red-50 hover:text-red-600 hover:border-red-100 rounded-lg text-sm transition-all text-gray-600">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
                Déconnexion
            </button>
        </div>
    </aside>

    <!-- Main Content -->
    <main class="ml-64 flex-1 p-8">
        
        <!-- Tab: Overview -->
        <div v-if="activeTab === 'overview'" class="space-y-8 animate-in fade-in duration-500">
            <div>
                <h2 class="text-3xl font-bold text-gray-900">Tableau de bord</h2>
                <p class="text-gray-500 mt-1">Bienvenue, voici un aperçu de vos activités.</p>
            </div>

            <!-- Stats Grid -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div>
                        <p class="text-sm font-medium text-gray-500 mb-1">Candidatures en attente</p>
                        <h3 class="text-3xl font-bold text-amber-500">{{ stats.pending_requests }}</h3>
                    </div>
                    <div class="p-3 bg-amber-50 text-amber-500 rounded-xl">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    </div>
                </div>

                <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div>
                        <p class="text-sm font-medium text-gray-500 mb-1">Étudiants acceptés</p>
                        <h3 class="text-3xl font-bold text-emerald-600">{{ stats.accepted_students }}</h3>
                    </div>
                    <div class="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
                    </div>
                </div>

                <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between">
                    <div>
                        <p class="text-sm font-medium text-gray-500 mb-1">Stages actifs</p>
                        <h3 class="text-3xl font-bold text-blue-600">{{ stats.active_stages }}</h3>
                    </div>
                    <div class="p-3 bg-blue-50 text-blue-600 rounded-xl">
                         <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
                    </div>
                </div>
            </div>

            <!-- Quick Actions or Activity Feed could go here -->
        </div>

        <!-- Tab: Applications -->
        <div v-if="activeTab === 'applications'" class="space-y-6 animate-in fade-in duration-500">
            <div>
                <h2 class="text-2xl font-bold text-gray-900">Gestion des candidatures</h2>
                <p class="text-gray-500">Gérez les demandes de stage entrantes.</p>
            </div>

            <!-- Pending Section -->
            <div v-if="pendingApplications.length > 0" class="space-y-4">
                <h3 class="font-semibold text-gray-700 flex items-center gap-2">
                    <span class="w-2 h-2 rounded-full bg-amber-500"></span>
                    En attente ({{ pendingApplications.length }})
                </h3>
                <div class="grid gap-4">
                    <div v-for="app in pendingApplications" :key="app.id_candidature" class="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-6">
                        <div class="flex-1">
                            <div class="flex items-start justify-between">
                                <div>
                                    <h4 class="text-lg font-bold text-gray-900">{{ app.etudiant_nom }} {{ app.etudiant_prenom }}</h4>
                                    <p class="text-sm text-gray-500">{{ app.etudiant_specialite }} • {{ app.niveau_etude }}</p>
                                    <p class="text-xs text-gray-400 mt-1">Matricule: {{ app.matricule }}</p>
                                </div>
                                <span class="bg-amber-50 text-amber-600 text-xs px-2 py-1 rounded font-medium">Reçu le {{ new Date(app.date_candidature).toLocaleDateString() }}</span>
                            </div>
                            <!-- Motivation Letter Highlight -->
                            <div class="mt-4 bg-amber-50 p-4 rounded-lg border border-amber-100 relative group">
                                <p class="text-xs font-bold text-amber-800 uppercase tracking-wide mb-2">Lettre de motivation</p>
                                <p class="text-sm text-gray-800 italic leading-relaxed line-clamp-3">
                                    "{{ app.message_motivation || 'Aucun message de motivation.' }}"
                                </p>
                                <button @click="openDetails(app)" class="mt-2 text-xs font-bold text-amber-700 hover:text-amber-900 underline">Voir tout le dossier</button>
                            </div>
                            <p class="mt-3 text-sm font-medium text-gray-900">Pour le stage : <span class="text-blue-600">{{ app.stage_titre }}</span></p>
                        </div>
                        <div class="flex flex-col justify-center gap-3 min-w-[150px]">
                            <button @click="openDetails(app)" class="w-full bg-blue-100 hover:bg-blue-200 text-blue-700 py-2 rounded-lg font-medium transition-colors mb-2">
                                Voir Détails
                            </button>
                            <button @click="openStatusModal(app, 'ACCEPTEE')" class="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                                Accepter
                            </button>
                            <button @click="openStatusModal(app, 'REFUSEE')" class="w-full bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 py-2 rounded-lg font-medium transition-colors">
                                Refuser
                            </button>
                        </div>
                    </div>
                </div>
            </div>
             <div v-else class="bg-gray-50 rounded-xl p-8 text-center text-gray-500 border border-dashed border-gray-200">
                <p>Aucune nouvelle demande en attente.</p>
            </div>

            <!-- History Section -->
             <div v-if="processedApplications.length > 0" class="pt-8">
                <h3 class="font-semibold text-gray-700 flex items-center gap-2 mb-4">
                    <span class="w-2 h-2 rounded-full bg-gray-300"></span>
                    Historique
                </h3>
                <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <table class="w-full text-left text-sm">
                        <thead class="bg-gray-50 text-gray-500 font-medium border-b border-gray-200">
                            <tr>
                                <th class="px-6 py-3">Étudiant</th>
                                <th class="px-6 py-3">Stage</th>
                                <th class="px-6 py-3">Date</th>
                                <th class="px-6 py-3">Statut</th>
                                <th class="px-6 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            <tr v-for="app in processedApplications" :key="app.id_candidature" class="hover:bg-gray-50">
                                <td class="px-6 py-4 font-medium text-gray-900">{{ app.etudiant_nom }} {{ app.etudiant_prenom }}</td>
                                <td class="px-6 py-4 text-gray-600">{{ app.stage_titre }}</td>
                                <td class="px-6 py-4 text-gray-500">{{ new Date(app.date_candidature).toLocaleDateString() }}</td>
                                <td class="px-6 py-4">
                                    <span v-if="app.statut === 'ACCEPTEE'" class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">Acceptée</span>
                                    <span v-else class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800">Refusée</span>
                                </td>
                                <td class="px-6 py-4 text-right flex items-center justify-end gap-2">
                                    <button @click="openDetails(app)" title="Voir le dossier" class="p-1 text-gray-400 hover:text-blue-600 transition-colors">
                                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                                    </button>
                                    <button @click="contactStudent(app)" title="Contacter l'étudiant" class="p-1 text-gray-400 hover:text-emerald-600 transition-colors">
                                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                                    </button>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
             </div>
        </div>


        <!-- Tab: Messages -->
        <div v-if="activeTab === 'messages'" class="h-[calc(100vh-8rem)] bg-white rounded-2xl shadow-sm border border-gray-200 flex overflow-hidden animate-in fade-in duration-500">
             <!-- Conversations List -->
            <div class="w-1/3 border-r border-gray-100 flex flex-col bg-gray-50">
                <div class="p-4 border-b border-gray-200 bg-white">
                    <h3 class="font-bold text-gray-900">Discussions</h3>
                </div>
                <div class="flex-1 overflow-y-auto">
                    <div v-if="conversations.length === 0" class="p-6 text-center text-gray-400 text-sm">
                        Aucune conversation active.
                    </div>
                    <button 
                        v-for="conv in conversations" 
                        :key="conv.other_user_id"
                        @click="activeConversation = conv; fetchMessages()"
                        class="w-full text-left p-4 hover:bg-white border-b border-gray-100 transition-colors focus:outline-none"
                        :class="activeConversation?.other_user_id === conv.other_user_id ? 'bg-white border-l-4 border-l-blue-500 shadow-sm' : 'border-l-4 border-l-transparent'"
                    >
                        <div class="flex justify-between items-start mb-1">
                            <span class="font-bold text-gray-900">{{ conv.nom }} {{ conv.prenom }}</span>
                            <span v-if="conv.unread_count > 0" class="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">{{ conv.unread_count }}</span>
                        </div>
                        <p class="text-xs text-gray-500 truncate">{{ conv.last_message }}</p>
                    </button>
                </div>
            </div>

            <!-- Chat Area -->
            <div class="flex-1 flex flex-col bg-white">
                <div v-if="!activeConversation" class="flex-1 flex flex-col items-center justify-center text-gray-400">
                    <svg class="w-16 h-16 mb-4 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                    <p>Sélectionnez un étudiant pour discuter</p>
                </div>
                <template v-else>
                     <div class="p-4 border-b border-gray-100 flex items-center gap-3">
                         <div class="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                             {{ activeConversation.prenom[0] }}{{ activeConversation.nom[0] }}
                         </div>
                         <div>
                             <h4 class="font-bold text-gray-900">{{ activeConversation.nom }} {{ activeConversation.prenom }}</h4>
                             <p class="text-xs text-gray-400">Étudiant</p>
                         </div>
                     </div>

                     <div id="chat-container" class="flex-1 overflow-y-auto p-4 space-y-6 bg-gray-50/50">
                        <div 
                           v-for="msg in messages" 
                           :key="msg.id_message"
                           class="flex group/msg w-full"
                           :class="msg.id_expediteur === user.id_utilisateur ? 'justify-end' : 'justify-start'"
                        >
                           <div class="flex items-end gap-2 max-w-[70%]" :class="msg.id_expediteur === user.id_utilisateur ? 'flex-row-reverse' : ''">
                               <!-- Message Bubble Container -->
                               <div class="flex flex-col items-end">
                                   <div 
                                      class="px-4 py-2 shadow-sm text-sm relative transition-all duration-200"
                                      :class="[
                                        msg.id_expediteur === user.id_utilisateur 
                                          ? 'bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-2xl rounded-tr-none' 
                                          : 'bg-white text-gray-800 border border-gray-100 rounded-2xl rounded-tl-none hover:shadow-md'
                                      ]"
                                   >
                                       <p class="leading-relaxed">{{ msg.contenu }}</p>
                                       
                                       <div class="flex items-center justify-end mt-1 select-none">
                                           <span class="text-[10px] opacity-70">{{ new Date(msg.date_envoi).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) }}</span>
                                       </div>
                                       
                                       <!-- Reactions Badge -->
                                       <div 
                                         v-if="msg.reaction" 
                                         class="absolute -bottom-2 bg-white rounded-full p-0.5 shadow-sm text-sm border border-gray-100 transform scale-110 z-10"
                                         :class="msg.id_expediteur === user.id_utilisateur ? '-left-2' : '-right-2'"
                                       >
                                           {{ msg.reaction }}
                                       </div>
                                   </div>

                                  <!-- Read Status (Outside & Below) -->
                                  <div v-if="msg.id_expediteur === user.id_utilisateur && msg.lu" class="text-[10px] font-medium text-gray-400 mt-1 mr-1">
                                      Vu
                                  </div>
                               </div>

                               <!-- Actions -->
                               <div class="opacity-0 group-hover/msg:opacity-100 transition-opacity flex gap-1 items-center bg-white rounded-full shadow-sm border border-gray-100 px-1 py-0.5 transform scale-90">
                                   <!-- Delete (Only Sender) -->
                                   <button 
                                     v-if="msg.id_expediteur === user.id_utilisateur"
                                     @click="deleteMessage(msg.id_message)"
                                     class="p-1 hover:bg-gray-100 rounded-full text-gray-400 hover:text-red-500 transition-colors"
                                     title="Supprimer"
                                   >
                                       <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                                   </button>

                                   <!-- React (Both) -->
                                   <button 
                                     @click="reactToMessage(msg.id_message, '❤️')"
                                     class="p-1 hover:bg-gray-100 rounded-full transition-colors"
                                     :class="msg.reaction === '❤️' ? 'text-red-500' : 'text-gray-400 hover:text-red-500'"
                                     title="J'aime"
                                   >
                                       <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clip-rule="evenodd"/></svg>
                                   </button>
                                   <button 
                                     @click="reactToMessage(msg.id_message, '👍')"
                                     class="p-1 hover:bg-gray-100 rounded-full transition-colors"
                                     :class="msg.reaction === '👍' ? 'text-blue-500' : 'text-gray-400 hover:text-blue-500'"
                                     title="Pouce bleu"
                                   >
                                       <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z"/></svg>
                                   </button>
                               </div>
                           </div>
                        </div>
                     </div>

                     <div class="p-4 bg-white border-t border-gray-100">
                         <form @submit.prevent="sendMessage" class="flex gap-2">
                             <input 
                                v-model="newMessage" 
                                type="text" 
                                placeholder="Écrivez votre message..." 
                                class="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                             >
                             <button type="submit" class="bg-blue-600 hover:bg-blue-700 text-white p-2.5 rounded-xl transition-colors">
                                 <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
                             </button>
                         </form>
                     </div>
                </template>
            </div>
        </div>

        <!-- Tab: Stages -->
        <div v-if="activeTab === 'stages'" class="space-y-6 animate-in fade-in duration-500">
             <div>
                <h2 class="text-2xl font-bold text-gray-900">Mes Stages</h2>
                <p class="text-gray-500">Les stages dont vous êtes responsable.</p>
            </div>

            <div v-if="loadingStages" class="text-center py-10">
                 <div class="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div>
            </div>

            <div v-else-if="stages.length === 0" class="bg-white rounded-xl p-8 text-center text-gray-500 border border-gray-200 shadow-sm">
                Aucun stage assigné pour le moment.
            </div>

            <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div v-for="stage in stages" :key="stage.id_stage" class="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                    <div class="h-2 bg-blue-500"></div>
                    <div class="p-6">
                        <h3 class="font-bold text-lg text-gray-900 mb-2 truncate" :title="stage.titre">{{ stage.titre }}</h3>
                        <p class="text-sm text-gray-500 mb-4 line-clamp-2">{{ stage.description }}</p>
                        
                        <div class="space-y-2 text-sm text-gray-600">
                            <div class="flex items-center gap-2">
                                <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                                <span>{{ new Date(stage.date_debut).toLocaleDateString() }} - {{ new Date(stage.date_fin).toLocaleDateString() }}</span>
                            </div>
                            <div class="flex items-center gap-2">
                                <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                                <span>{{ stage.nom_hopital }}</span>
                            </div>
                             <div class="flex items-center gap-2">
                                <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                                <span>{{ stage.nb_places }} places disponibles</span>
                            </div>
                        </div>
                    </div>
                     <div class="bg-gray-50 px-6 py-3 border-t border-gray-100 flex justify-between items-center">
                         <span class="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded uppercase tracking-wide">{{ stage.statut }}</span>
                         <button @click="activeTab = 'applications'" class="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors">
                             Voir candidatures &rarr;
                         </button>
                    </div>
                </div>
            </div>
        </div>

    </main>

    <!-- Details Modal -->
    <div v-if="showDetailsModal && selectedApplication" class="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200" @click.self="showDetailsModal = false">
        <div class="bg-white rounded-2xl shadow-2xl w-[95vw] h-[95vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
            <!-- Modal Header -->
            <div class="p-6 border-b border-gray-100 flex justify-between items-start bg-gray-50">
                <div>
                    <h2 class="text-2xl font-bold text-gray-900">{{ selectedApplication.etudiant_nom }} {{ selectedApplication.etudiant_prenom }}</h2>
                    <p class="text-sm text-gray-500">{{ selectedApplication.etudiant_specialite }} • {{ selectedApplication.niveau_etude }} • {{ selectedApplication.matricule }}</p>
                    <div class="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                        Candidature pour : {{ selectedApplication.stage_titre }}
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <button @click="contactStudent(selectedApplication)" class="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors shadow-sm">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                        Contacter
                    </button>
                    <button @click="closeDetailsModal()" class="text-gray-400 hover:text-gray-600 bg-white p-2 rounded-full hover:bg-gray-100 transition-colors">
                        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                </div>
            </div>

            <!-- Modal Content -->
            <div class="flex-1 overflow-hidden flex flex-col md:flex-row">
                <!-- Left: Info & Motivation -->
                <div class="w-full md:w-96 flex-shrink-0 p-6 overflow-y-auto border-r border-gray-100 bg-white">
                    <h3 class="font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <svg class="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"/></svg>
                        Lettre de motivation
                    </h3>
                    <div class="bg-gray-50 p-4 rounded-xl border border-gray-100 text-sm leading-relaxed text-gray-700 whitespace-pre-wrap">
                        {{ selectedApplication.message_motivation || "Aucun message fourni." }}
                    </div>

                    <div class="mt-8 space-y-3">
                        <h3 class="font-bold text-gray-900">Documents</h3>
                        <a v-if="selectedApplication.cv_path" :href="getFileUrl(selectedApplication.cv_path)" target="_blank" class="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors group">
                            <div class="w-10 h-10 bg-red-50 text-red-500 rounded-lg flex items-center justify-center group-hover:bg-red-100 transition-colors">
                                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 2H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
                            </div>
                            <div>
                                <p class="text-sm font-medium text-gray-900">CV.pdf</p>
                                <p class="text-xs text-blue-600 font-semibold group-hover:underline">Télécharger</p>
                            </div>
                        </a>
                        <div v-else class="text-sm text-gray-400 italic">Aucun CV joint.</div>
                    </div>
                </div>

                <!-- Right: PDF Preview -->
                <div class="flex-1 bg-gray-100 flex flex-col relative group">
                    <!-- PDF Toolbar -->
                    <div class="h-14 bg-white border-b border-gray-200 flex justify-between items-center px-6 shadow-sm z-10">
                        <div class="flex items-center gap-3">
                            <div class="p-2 bg-red-50 text-red-500 rounded-lg">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 2H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
                            </div>
                            <span class="text-sm font-bold text-gray-700">Previsualisation du CV</span>
                        </div>
                        <div class="flex items-center gap-2">
                             <a v-if="selectedApplication.cv_path" :href="getFileUrl(selectedApplication.cv_path)" target="_blank" class="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-600 hover:text-blue-600 hover:bg-gray-50 rounded-lg transition-colors" title="Ouvrir dans un nouvel onglet">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                                <span>Ouvrir</span>
                            </a>
                            <a v-if="selectedApplication.cv_path" :href="getFileUrl(selectedApplication.cv_path)" download class="flex items-center gap-2 px-4 py-1.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-all hover:shadow-md">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
                                Télécharger
                            </a>
                        </div>
                    </div>

                    <!-- PDF Container -->
                    <div class="flex-1 bg-gray-50 relative p-4 flex items-center justify-center overflow-hidden">
                        <div class="w-full h-full bg-white shadow-lg rounded-xl overflow-hidden border border-gray-200">
                            <iframe 
                                v-if="selectedApplication.cv_path"
                                :src="getPdfPreviewUrl(selectedApplication.cv_path)" 
                                class="w-full h-full"
                                frameborder="0"
                            ></iframe>
                            <div v-else class="flex flex-col items-center justify-center h-full text-gray-400">
                                <svg class="w-16 h-16 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                                <p>Aucun document à prévisualiser</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Modal Footer -->
            <div class="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                 <button @click="openStatusModal(selectedApplication, 'REFUSEE')" class="px-6 py-2 bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg font-medium transition-colors">
                    Refuser
                </button>
                <button @click="openStatusModal(selectedApplication, 'ACCEPTEE')" class="px-6 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium transition-colors shadow-sm">
                    Accepter la candidature
                </button>
            </div>
        </div>
    </div>

    <!-- Status Confirmation Modal -->
    <div v-if="showStatusModal && selectedApplication" class="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200" @click.self="showStatusModal = false">
        <div class="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
             <div class="p-6">
                <div class="w-12 h-12 rounded-full flex items-center justify-center mb-4 mx-auto" :class="statusAction === 'ACCEPTEE' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'">
                    <svg v-if="statusAction === 'ACCEPTEE'" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>
                    <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </div>
                
                <h3 class="text-xl font-bold text-center text-gray-900 mb-2">
                    {{ statusAction === 'ACCEPTEE' ? 'Accepter la candidature ?' : 'Refuser la candidature ?' }}
                </h3>
                <p class="text-center text-gray-500 text-sm mb-6">
                    Vous êtes sur le point de {{ statusAction === 'ACCEPTEE' ? 'accepter' : 'refuser' }} la demande de <strong>{{ selectedApplication.etudiant_nom }} {{ selectedApplication.etudiant_prenom }}</strong>.
                </p>

                <div class="space-y-3">
                    <label class="block text-sm font-medium text-gray-700">
                        {{ statusAction === 'ACCEPTEE' ? 'Message de bienvenue (Optionnel)' : 'Motif du refus (Optionnel)' }}
                    </label>
                    <textarea 
                        v-model="statusMessage" 
                        rows="4" 
                        class="w-full px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all resize-none text-sm"
                        :placeholder="statusAction === 'ACCEPTEE' ? 'Ex: Félicitations, nous sommes ravis de vous accueillir...' : 'Ex: Malheureusement, nous n\'avons plus de places disponibles...'"
                    ></textarea>
                </div>
             </div>
             <div class="p-4 bg-gray-50 flex gap-3">
                 <button @click="showStatusModal = false" class="flex-1 py-2.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl font-medium transition-colors">
                     Annuler
                 </button>
                 <button 
                    @click="confirmStatusUpdate" 
                    :disabled="processingStatus"
                    class="flex-1 py-2.5 text-white rounded-xl font-bold shadow-sm transition-all hover:shadow-md disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    :class="statusAction === 'ACCEPTEE' ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-rose-500 hover:bg-rose-600'"
                 >
                     <svg v-if="processingStatus" class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                     </svg>
                     {{ statusAction === 'ACCEPTEE' ? 'Confirmer l\'acceptation' : 'Confirmer le refus' }}
                 </button>
             </div>
        </div>
    </div>

</div>
</template>

<style scoped>
/* Custom Scrollbar for chat */
#chat-container::-webkit-scrollbar {
  width: 6px;
}
#chat-container::-webkit-scrollbar-track {
  background: transparent;
}
#chat-container::-webkit-scrollbar-thumb {
  background-color: rgba(0, 0, 0, 0.1);
  border-radius: 20px;
}
</style>
