<template>
  <div class="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col h-[400px]">
    <div class="flex items-center justify-between mb-4">
        <h3 class="text-sm font-bold text-gray-500 uppercase tracking-wider">Offre vs Demande</h3>
        <span class="text-gray-400 text-xs">Par Année d'étude</span>
    </div>
    <div class="flex-1 relative w-full min-h-[300px]">
        <div v-if="!loaded" class="flex items-center justify-center h-full text-gray-400">Loading...</div>
        <Line v-if="loaded" :data="chartData" :options="chartOptions" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Line } from 'vue-chartjs'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js'
import axios from '../utils/axios'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

const loaded = ref(false)
const chartData = ref({
  labels: [],
  datasets: []
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { 
        position: 'top',
        align: 'end',
        labels: {
            boxWidth: 8,
            usePointStyle: true,
            font: { size: 10 }
        }
    },
    tooltip: {
        backgroundColor: '#1F2937',
        padding: 10,
        cornerRadius: 8,
        displayColors: true,
        mode: 'index',
        intersect: false,
    }
  },
  scales: {
    x: {
        grid: { display: false },
        ticks: { font: { size: 11 }, color: '#6B7280' }
    },
    y: {
        beginAtZero: true,
        grid: { color: '#F3F4F6', borderDash: [5, 5] },
        ticks: { stepSize: 5, font: { size: 10 }, color: '#9CA3AF' }
    }
  },
  elements: {
    line: { tension: 0.4 },
    point: { radius: 4, hoverRadius: 6 }
  },
  interaction: {
      mode: 'nearest',
      axis: 'x',
      intersect: false
  }
}

onMounted(async () => {
    try {
        const res = await axios.get('/admin/stats/supply-demand')
        const data = res.data

        if (!data || !data.labels) return

        chartData.value = {
            labels: data.labels,
            datasets: [
                {
                    label: 'Demande (Étudiants)',
                    borderColor: '#6366F1', // Indigo 500
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    data: data.students,
                    fill: true
                },
                {
                    label: 'Offre (Stages)',
                    borderColor: '#10B981', // Emerald 500
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    data: data.stages,
                    fill: true
                }
            ]
        }
        loaded.value = true
    } catch (e) {
        console.error("Error loading supply/demand graph", e)
    }
})
</script>
