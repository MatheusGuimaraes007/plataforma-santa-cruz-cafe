<script setup>
import { onMounted } from 'vue'
import SideMenu from '../pages/SideMenu.vue'
import { useDashboard } from '../../composables/useDashboard'

const { estatisticas, gruposRecentes, isLoading, fetchDashboard } = useDashboard()

onMounted(fetchDashboard)

const statusLabel = (s) => ({ aguardando: 'Aguardando', em_andamento: 'Em andamento', encerrado: 'Encerrado' }[s] ?? s)
const statusClass = (s) => ({
  aguardando:   'bg-yellow-100 text-yellow-800',
  em_andamento: 'bg-green-100 text-green-800',
  encerrado:    'bg-gray-100 text-gray-600',
}[s] ?? 'bg-gray-100 text-gray-600')
</script>

<template>
  <div class="flex h-screen w-screen bg-gray-50">
    <SideMenu />
    <div class="flex-1 flex flex-col h-screen overflow-hidden">

      <!-- Header -->
      <div class="px-6 py-5 border-b border-gray-200 bg-white shrink-0">
        <h1 class="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p class="text-gray-500 text-sm mt-1">Visão geral da plataforma</p>
      </div>

      <div class="flex-1 overflow-y-auto p-6 space-y-6">

        <!-- Alerta próxima abertura -->
        <div
          v-if="estatisticas.proxima_abertura"
          class="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3 flex items-center gap-3 text-sm text-indigo-800"
        >
          <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span>Próxima abertura de grupo prevista para <strong>{{ estatisticas.proxima_abertura.split('T')[0].split('-').reverse().join('/') }}</strong></span>
        </div>

        <!-- Cards -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white rounded-xl border border-gray-200 p-4">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wide">Grupos Ativos</p>
            <p class="text-3xl font-bold text-green-600 mt-1">{{ isLoading ? '—' : estatisticas.grupos_ativos ?? 0 }}</p>
          </div>
          <div class="bg-white rounded-xl border border-gray-200 p-4">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wide">Aguardando</p>
            <p class="text-3xl font-bold text-yellow-500 mt-1">{{ isLoading ? '—' : estatisticas.grupos_aguardando ?? 0 }}</p>
          </div>
          <div class="bg-white rounded-xl border border-gray-200 p-4">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wide">Encerrados</p>
            <p class="text-3xl font-bold text-gray-500 mt-1">{{ isLoading ? '—' : estatisticas.grupos_encerrados ?? 0 }}</p>
          </div>
          <div class="bg-white rounded-xl border border-gray-200 p-4">
            <p class="text-xs font-medium text-gray-500 uppercase tracking-wide">Participantes</p>
            <p class="text-3xl font-bold text-indigo-600 mt-1">{{ isLoading ? '—' : estatisticas.total_participantes ?? 0 }}</p>
          </div>
        </div>

        <!-- Envios hoje -->
        <div class="grid grid-cols-2 gap-4">
          <div class="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4">
            <div class="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
              <svg class="w-5 h-5 text-green-600" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p class="text-xs text-gray-500 font-medium">Envios hoje</p>
              <p class="text-2xl font-bold text-gray-800">{{ isLoading ? '—' : estatisticas.envios_hoje ?? 0 }}</p>
            </div>
          </div>
          <div class="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4">
            <div class="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
              <svg class="w-5 h-5 text-red-500" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <div>
              <p class="text-xs text-gray-500 font-medium">Falhas hoje</p>
              <p class="text-2xl font-bold text-red-600">{{ isLoading ? '—' : estatisticas.falhas_hoje ?? 0 }}</p>
            </div>
          </div>
        </div>

        <!-- Grupos recentes -->
        <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div class="px-4 py-3 border-b border-gray-100">
            <h2 class="text-sm font-semibold text-gray-700">Grupos Recentes</h2>
          </div>
          <table class="min-w-full divide-y divide-gray-50 text-sm">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left font-medium text-gray-500">Nome</th>
                <th class="px-4 py-3 text-left font-medium text-gray-500">Status</th>
                <th class="px-4 py-3 text-left font-medium text-gray-500">Dia atual</th>
                <th class="px-4 py-3 text-left font-medium text-gray-500">Participantes</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr v-if="isLoading">
                <td colspan="4" class="px-4 py-8 text-center text-gray-400">Carregando...</td>
              </tr>
              <tr v-for="g in gruposRecentes" :key="g.id_grupo" class="hover:bg-gray-50">
                <td class="px-4 py-3 font-medium text-gray-800">{{ g.nome_grupo }}</td>
                <td class="px-4 py-3">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium" :class="statusClass(g.status)">
                    {{ statusLabel(g.status) }}
                  </span>
                </td>
                <td class="px-4 py-3 text-gray-600">{{ g.dia_atual }}</td>
                <td class="px-4 py-3 text-gray-600">{{ g.total_participantes ?? 0 }}</td>
              </tr>
              <tr v-if="!isLoading && !gruposRecentes?.length">
                <td colspan="4" class="px-4 py-8 text-center text-gray-400">Nenhum grupo cadastrado ainda.</td>
              </tr>
            </tbody>
          </table>
        </div>

      </div>
    </div>
  </div>
</template>
