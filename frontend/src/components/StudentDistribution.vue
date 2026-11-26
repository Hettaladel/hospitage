<script setup>
import { ref, onMounted, computed } from 'vue'
import axios from '../utils/axios'

const distribution = ref([])
const loading = ref(true)
const expandedHospitalId = ref(null)

// Palette of colors for variety
const colors = [
    { bg: 'bg-blue-600', light: 'bg-blue-50', ring: 'ring-blue-100' },
    { bg: 'bg-emerald-500', light: 'bg-emerald-50', ring: 'ring-emerald-100' },
    { bg: 'bg-violet-600', light: 'bg-violet-50', ring: 'ring-violet-100' },
    { bg: 'bg-amber-500', light: 'bg-amber-50', ring: 'ring-amber-100' },
    { bg: 'bg-rose-500', light: 'bg-rose-50', ring: 'ring-rose-100' },
    { bg: 'bg-cyan-500', light: 'bg-cyan-50', ring: 'ring-cyan-100' },
    { bg: 'bg-indigo-600', light: 'bg-indigo-50', ring: 'ring-indigo-100' },
    { bg: 'bg-fuchsia-500', light: 'bg-fuchsia-50', ring: 'ring-fuchsia-100' },
]

const toggleExpand = (id) => {
    if (expandedHospitalId.value === id) {
        expandedHospitalId.value = null
    } else {
        expandedHospitalId.value = id
    }
}

const maxStudents = computed(() => {
    if (distribution.value.length === 0) return 0
    return Math.max(...distribution.value.map(h => h.total_students))
})

const getHospitalStyle = (index) => {
    const color = colors[index % colors.length]
    return color
}

const fetchDistribution = async () => {
    try {
        // Use the configured axios instance instead of raw axios if possible, or relative path
        const response = await axios.get('/admin/distribution')
        distribution.value = response.data
    } catch (error) {
        console.error('Error fetching student distribution:', error)
    } finally {
        loading.value = false
    }
}

onMounted(() => {
    fetchDistribution()
})
</script>

<template>
    <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col h-[400px]"> <!-- Fixed Height -->
        <div class="flex items-center justify-between mb-6">
            <h3 class="font-bold text-gray-800">Répartition des Étudiants par Hôpital</h3>
            <button @click="router.push('/admin/hospitals')" class="text-sm text-blue-600 font-medium hover:text-blue-700">
                Voir détails
            </button>
        </div>

        <div v-if="loading" class="flex justify-center items-center h-40">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>

        <div v-else class="space-y-4 overflow-y-auto pr-2 custom-scrollbar flex-1"> <!-- Scrollable Area -->
            <div v-for="(hospital, index) in distribution" :key="hospital.id_hopital" 
                class="border border-gray-100 rounded-xl overflow-hidden transition-all duration-300"
                :class="expandedHospitalId === hospital.id_hopital ? `shadow-md ring-1 ${getHospitalStyle(index).ring} ${getHospitalStyle(index).light}` : 'hover:bg-gray-50'">
                
                <!-- Header / Main Row -->
                <div @click="toggleExpand(hospital.id_hopital)" 
                    class="p-4 cursor-pointer flex items-center justify-between gap-4">
                    
                    <div class="flex-1">
                        <div class="flex items-center gap-3 mb-2">
                             <!-- Number Badge Removed -->

                            <h4 class="font-bold text-gray-900">{{ hospital.hospital_name }}</h4>
                            <span class="px-2 py-0.5 rounded text-xs font-semibold bg-white border border-gray-100 text-gray-600 shadow-sm">
                                {{ hospital.total_students }} étudiants
                            </span>
                        </div>
                        
                        <!-- Main Progress Bar -->
                        <div class="h-2 w-full bg-gray-100 rounded-full overflow-hidden mt-2">
                             <!-- Width based on maxStudents -->
                            <div class="h-full rounded-full transition-all duration-1000 ease-out"
                                :class="getHospitalStyle(index).bg"
                                :style="{ width: (hospital.total_students / maxStudents * 100) + '%' }"></div>
                        </div>
                    </div>

                    <div class="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-gray-200 text-gray-400 transition-transform duration-300"
                        :class="expandedHospitalId === hospital.id_hopital ? `rotate-180 ${getHospitalStyle(index).light} text-gray-800` : ''">
                        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                        </svg>
                    </div>
                </div>

                <!-- Expanded Content: Specialties -->
                <div v-show="expandedHospitalId === hospital.id_hopital"
                    class="border-t border-gray-100 bg-white/50 p-4 space-y-3">
                    
                    <div v-for="specialty in hospital.specialties" :key="specialty.name" 
                        class="flex items-center gap-4 text-sm">
                        <span class="text-gray-600 w-1/3 truncate font-medium">{{ specialty.name }}</span>
                        
                        <div class="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div class="h-full rounded-full opacity-75"
                                :class="getHospitalStyle(index).bg"
                                :style="{ width: (specialty.count / hospital.total_students * 100) + '%' }"></div>
                        </div>
                        
                        <span class="text-gray-900 font-bold w-8 text-right">{{ specialty.count }}</span>
                    </div>
                </div>
            </div>

            <!-- Empty State -->
            <div v-if="distribution.length === 0" class="text-center py-8 text-gray-500">
                Aucune donnée de répartition disponible.
            </div>
        </div>
    </div>
</template>
