<script setup>
import { onMounted, ref, watch } from 'vue';
import { Chart, registerables } from 'chart.js';
import SideMenu from '../pages/SideMenu.vue';
import { useDashboard } from '../../composables/useDashboard';

Chart.register(...registerables);

const { estatisticas, statsPorGrupo, isLoading, fetchDashboard } = useDashboard();

onMounted(fetchDashboard);

// ── Chart de barras: membros + admins por grupo ─────────────────────────────
const barCanvas = ref(null);
let barChart = null;

const buildChart = () => {
  if (!barCanvas.value || !statsPorGrupo.value?.length) return;
  if (barChart) barChart.destroy();

  const labels  = statsPorGrupo.value.map(g => g.nome_grupo);
  const membros = statsPorGrupo.value.map(g => Number(g.total_membros) || 0);
  const admins  = statsPorGrupo.value.map(g => Number(g.total_admins)  || 0);

  barChart = new Chart(barCanvas.value, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Membros',
          data: membros,
          backgroundColor: 'rgba(99, 102, 241, 0.75)',
          borderRadius: 6,
          borderSkipped: false,
        },
        {
          label: 'Admins',
          data: admins,
          backgroundColor: 'rgba(251, 191, 36, 0.75)',
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top' },
        tooltip: {
          callbacks: {
            footer: (items) => {
              const total = items.reduce((s, i) => s + i.parsed.y, 0);
              return `Total: ${total}`;
            },
          },
        },
      },
      scales: {
        x: { stacked: true, grid: { display: false }, ticks: { font: { size: 11 } } },
        y: { stacked: true, beginAtZero: true, ticks: { stepSize: 1 } },
      },
    },
  });
};

// ── Chart de rosca: total global membros vs admins ──────────────────────────
const donutCanvas = ref(null);
let donutChart = null;

const buildDonut = () => {
  if (!donutCanvas.value) return;
  if (donutChart) donutChart.destroy();

  const totalMembros = Number(estatisticas.value?.total_membros) || 0;
  const totalAdmins  = Number(estatisticas.value?.total_admins)  || 0;

  donutChart = new Chart(donutCanvas.value, {
    type: 'doughnut',
    data: {
      labels: ['Membros', 'Admins'],
      datasets: [{
        data: [totalMembros, totalAdmins],
        backgroundColor: ['rgba(99,102,241,0.8)', 'rgba(251,191,36,0.8)'],
        borderWidth: 0,
        hoverOffset: 8,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: { legend: { position: 'bottom' } },
    },
  });
};

watch(statsPorGrupo,  () => buildChart(),  { flush: 'post' });
watch(estatisticas,   () => buildDonut(),  { flush: 'post' });

// ── Sincronizar participantes de um grupo manualmente ────────────────────────
const statusLabel = (s) => ({
  aguardando: 'Aguardando', em_andamento: 'Em Andamento', encerrado: 'Encerrado',
}[s] ?? s);
const statusColor = (s) => {
  if (s === 'em_andamento') return 'bg-green-100 text-green-700';
  if (s === 'encerrado') return 'bg-red-100 text-red-600';
  return 'bg-yellow-100 text-yellow-700';
};
</script>

<template>
  <div class="flex h-screen w-screen bg-gray-50">
    <SideMenu />
    <div class="flex-1 flex flex-col h-screen overflow-hidden">

      <!-- Header -->
      <div class="px-6 py-5 border-b border-gray-200 bg-white shrink-0 flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-gray-800">Dashboard de Participantes</h1>
          <p class="text-gray-500 text-sm mt-1">Totais sincronizados do banco de dados</p>
        </div>
        <button
          @click="fetchDashboard"
          :disabled="isLoading"
          class="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          <svg :class="['w-4 h-4', isLoading && 'animate-spin']" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
          Atualizar
        </button>
      </div>

      <div class="flex-1 overflow-y-auto p-6 space-y-6">

        <!-- Cards totais globais -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="bg-white rounded-xl border border-gray-200 p-5">
            <p class="text-xs font-semibold text-gray-400 uppercase tracking-wide">Total de Participantes</p>
            <p class="text-4xl font-extrabold text-indigo-600 mt-2">{{ isLoading ? '—' : (Number(estatisticas.total_participantes) || 0) }}</p>
            <p class="text-xs text-gray-400 mt-1">em todos os grupos</p>
          </div>
          <div class="bg-white rounded-xl border border-gray-200 p-5">
            <p class="text-xs font-semibold text-gray-400 uppercase tracking-wide">Membros</p>
            <p class="text-4xl font-extrabold text-indigo-500 mt-2">{{ isLoading ? '—' : (Number(estatisticas.total_membros) || 0) }}</p>
            <p class="text-xs text-gray-400 mt-1">excluindo admins</p>
          </div>
          <div class="bg-white rounded-xl border border-gray-200 p-5">
            <p class="text-xs font-semibold text-gray-400 uppercase tracking-wide">Admins</p>
            <p class="text-4xl font-extrabold text-amber-500 mt-2">{{ isLoading ? '—' : (Number(estatisticas.total_admins) || 0) }}</p>
            <p class="text-xs text-gray-400 mt-1">em todos os grupos</p>
          </div>
        </div>

        <!-- Gráficos -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

          <!-- Barra: membros + admins por grupo -->
          <div class="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-5">
            <h2 class="text-sm font-semibold text-gray-700 mb-4">Participantes por Grupo</h2>
            <div class="relative" style="height: 280px;">
              <div v-if="isLoading || !statsPorGrupo?.length" class="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
                {{ isLoading ? 'Carregando...' : 'Nenhum dado disponível. Sincronize os grupos.' }}
              </div>
              <canvas v-show="!isLoading && statsPorGrupo?.length" ref="barCanvas"></canvas>
            </div>
          </div>

          <!-- Rosca: membros vs admins global -->
          <div class="bg-white rounded-xl border border-gray-200 p-5 flex flex-col items-center">
            <h2 class="text-sm font-semibold text-gray-700 mb-4 self-start">Distribuição Global</h2>
            <div class="relative w-full flex-1" style="min-height: 220px;">
              <div v-if="isLoading || (!Number(estatisticas.total_participantes))" class="absolute inset-0 flex items-center justify-center text-gray-400 text-sm text-center px-4">
                {{ isLoading ? 'Carregando...' : 'Sem participantes no banco.' }}
              </div>
              <canvas v-show="!isLoading && Number(estatisticas.total_participantes)" ref="donutCanvas"></canvas>
            </div>
          </div>
        </div>

        <!-- Tabela por grupo -->
        <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div class="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 class="text-sm font-semibold text-gray-700">Detalhe por Grupo</h2>
            <p class="text-xs text-gray-400">Dados sincronizados via aba "Configurações → Participantes" em cada grupo</p>
          </div>

          <div v-if="isLoading" class="py-10 text-center text-gray-400 text-sm">Carregando...</div>
          <div v-else-if="!statsPorGrupo?.length" class="py-10 text-center text-gray-400 text-sm">
            Nenhum participante sincronizado. Abra um grupo, clique em ⚙ → Participantes → Buscar do WhatsApp.
          </div>

          <table v-else class="min-w-full text-sm">
            <thead class="bg-gray-50 border-b border-gray-100">
              <tr>
                <th class="px-5 py-3 text-left font-semibold text-gray-500 text-xs uppercase">Grupo</th>
                <th class="px-5 py-3 text-left font-semibold text-gray-500 text-xs uppercase">Status</th>
                <th class="px-5 py-3 text-center font-semibold text-gray-500 text-xs uppercase">Total</th>
                <th class="px-5 py-3 text-center font-semibold text-indigo-400 text-xs uppercase">Membros</th>
                <th class="px-5 py-3 text-center font-semibold text-amber-400 text-xs uppercase">Admins</th>
                <th class="px-5 py-3 text-center font-semibold text-gray-500 text-xs uppercase">% Membros</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr v-for="g in statsPorGrupo" :key="g.id_grupo" class="hover:bg-gray-50 transition-colors">
                <td class="px-5 py-3 font-medium text-gray-800">{{ g.nome_grupo }}</td>
                <td class="px-5 py-3">
                  <span :class="['text-xs font-semibold px-2.5 py-1 rounded-full', statusColor(g.status)]">
                    {{ statusLabel(g.status) }}
                  </span>
                </td>
                <td class="px-5 py-3 text-center font-bold text-gray-700">{{ Number(g.total) || 0 }}</td>
                <td class="px-5 py-3 text-center font-semibold text-indigo-600">{{ Number(g.total_membros) || 0 }}</td>
                <td class="px-5 py-3 text-center font-semibold text-amber-600">{{ Number(g.total_admins) || 0 }}</td>
                <td class="px-5 py-3 text-center">
                  <div class="flex items-center justify-center gap-2">
                    <div class="w-20 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        class="h-2 bg-indigo-500 rounded-full"
                        :style="{ width: Number(g.total) > 0 ? ((Number(g.total_membros) / Number(g.total)) * 100).toFixed(0) + '%' : '0%' }"
                      ></div>
                    </div>
                    <span class="text-xs text-gray-500 w-8 text-right">
                      {{ Number(g.total) > 0 ? ((Number(g.total_membros) / Number(g.total)) * 100).toFixed(0) : 0 }}%
                    </span>
                  </div>
                </td>
              </tr>
            </tbody>
            <tfoot class="bg-gray-50 border-t border-gray-200">
              <tr>
                <td colspan="2" class="px-5 py-3 text-xs font-bold text-gray-500 uppercase">Total Geral</td>
                <td class="px-5 py-3 text-center font-bold text-gray-800">{{ Number(estatisticas.total_participantes) || 0 }}</td>
                <td class="px-5 py-3 text-center font-bold text-indigo-600">{{ Number(estatisticas.total_membros) || 0 }}</td>
                <td class="px-5 py-3 text-center font-bold text-amber-600">{{ Number(estatisticas.total_admins) || 0 }}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

      </div>
    </div>
  </div>
</template>
