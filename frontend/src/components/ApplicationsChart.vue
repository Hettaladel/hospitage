<template>
  <div class="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
    <div class="flex items-center justify-between mb-4">
        <h3 class="text-sm font-bold text-gray-500 uppercase tracking-wider">Activité - Candidatures</h3>
        <span class="text-emerald-600 bg-emerald-50 px-2 py-1 rounded text-xs font-bold">14 Derniers Jours</span>
    </div>
    <div class="h-64 relative w-full">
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
    legend: { display: false },
    tooltip: {
        backgroundColor: '#10B981',
        titleColor: '#fff',
        bodyColor: '#fff',
        padding: 10,
        cornerRadius: 8,
        displayColors: false
    }
  },
  scales: {
    x: {
        grid: { display: false },
        ticks: { font: { size: 10 }, color: '#9CA3AF' }
    },
    y: {
        beginAtZero: true,
        grid: { color: '#F3F4F6', borderDash: [5, 5] },
        ticks: { stepSize: 1, font: { size: 10 }, color: '#9CA3AF' }
    }
  },
  elements: {
    line: { tension: 0.4 }, // Curve
    point: { radius: 3, hoverRadius: 6, hitRadius: 10 } // Points
  }
}

onMounted(async () => {
    try {
        const res = await axios.get('/admin/stats/applications-graph')
        const data = res.data

        // Format dates to DD/MM
        const labels = data.map(d => {
            const date = new Date(d.date)
            return `${date.getDate()}/${date.getMonth() + 1}`
        })
        const counts = data.map(d => d.count)

        chartData.value = {
            labels: labels,
            datasets: [
                {
                    label: 'Candidatures',
                    borderColor: '#10B981', // Emerald 500
                    backgroundColor: (ctx) => {
                        const canvas = ctx.chart.ctx;
                        const gradient = canvas.createLinearGradient(0, 0, 0, 300);
                        gradient.addColorStop(0, 'rgba(16, 185, 129, 0.4)'); // Emerald with opacity
                        gradient.addColorStop(1, 'rgba(16, 185, 129, 0)');
                        return gradient;
                    },
                    pointBackgroundColor: '#fff',
                    pointBorderColor: '#10B981',
                    pointBorderWidth: 2,
                    data: counts,
                    fill: true
                }
            ]
        }
        loaded.value = true
    } catch (e) {
        console.error("Error loading graph data", e)
    }
})
</script>
