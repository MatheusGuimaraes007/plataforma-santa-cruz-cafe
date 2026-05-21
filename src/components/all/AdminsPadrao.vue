<script setup>
import { ref, onMounted } from 'vue';
import SideMenu from '../pages/SideMenu.vue';
import { useAdminsPadrao } from '../../composables/useAdminsPadrao';

const { adminsPadrao, carregando, fetchAdminsPadrao, criarAdmin, toggleAdmin, removerAdmin } = useAdminsPadrao();

const modalAdicionar = ref(false);
const novoAdmin = ref({ telefone: '', nome: '' });
const salvando = ref(false);
const erroModal = ref('');

onMounted(fetchAdminsPadrao);

const abrirModal = () => {
  novoAdmin.value = { telefone: '', nome: '' };
  erroModal.value = '';
  modalAdicionar.value = true;
};

const confirmarAdicionar = async () => {
  const tel = novoAdmin.value.telefone.trim().replace(/\D/g, '');
  if (tel.length < 10) { erroModal.value = 'Informe um número válido (com DDI + DDD).'; return; }
  salvando.value = true;
  erroModal.value = '';
  try {
    await criarAdmin({ telefone: tel, nome: novoAdmin.value.nome.trim() });
    modalAdicionar.value = false;
  } catch (e) {
    erroModal.value = e.message ?? 'Erro ao adicionar.';
  } finally {
    salvando.value = false;
  }
};

const toggleAtivo = async (admin) => {
  await toggleAdmin(admin.id, !admin.ativo);
};

const remover = async (admin) => {
  if (!confirm(`Remover ${admin.nome || admin.telefone} dos admins padrão?`)) return;
  await removerAdmin(admin.id);
};
</script>

<template>
  <div class="flex h-screen w-screen bg-gray-50">
    <SideMenu />

    <div class="flex-1 flex flex-col h-screen overflow-hidden">
      <!-- Header -->
      <div class="p-6 border-b border-gray-200 bg-white shrink-0 flex justify-between items-center">
        <div>
          <h1 class="text-2xl font-bold text-gray-800">Admins Padrão</h1>
          <p class="text-gray-500 text-sm mt-1">Estes números são automaticamente promovidos a admin em todo grupo criado</p>
        </div>
        <button @click="abrirModal" class="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Adicionar Admin
        </button>
      </div>

      <!-- Corpo -->
      <div class="flex-1 overflow-y-auto p-6">
        <div class="bg-blue-50 border border-blue-200 rounded-xl px-5 py-4 text-blue-700 text-sm mb-6">
          <strong>Como funciona:</strong> ao criar qualquer grupo via W-API, estes números são incluídos como participantes e imediatamente promovidos a administrador, independentemente dos admins definidos no formulário.
        </div>

        <div v-if="carregando" class="text-center py-16 text-gray-400 text-sm">Carregando...</div>

        <div v-else-if="adminsPadrao.length === 0" class="text-center py-16">
          <div class="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg class="w-7 h-7 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <p class="text-gray-600 font-medium">Nenhum admin padrão cadastrado</p>
          <p class="text-gray-400 text-sm mt-1">Adicione números que devem ser admin em todos os grupos</p>
        </div>

        <div v-else class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <div v-for="admin in adminsPadrao" :key="admin.id"
               class="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between gap-3"
               :class="admin.ativo ? '' : 'opacity-50'">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
                <svg class="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div class="min-w-0">
                <p class="text-sm font-semibold text-gray-800 truncate">{{ admin.nome || '—' }}</p>
                <p class="text-xs text-gray-400 font-mono">{{ admin.telefone }}</p>
                <span :class="admin.ativo ? 'text-green-700 bg-green-50' : 'text-gray-500 bg-gray-100'"
                      class="text-xs font-medium px-2 py-0.5 rounded-full">
                  {{ admin.ativo ? 'Ativo' : 'Inativo' }}
                </span>
              </div>
            </div>
            <div class="flex gap-1 shrink-0">
              <button @click="toggleAtivo(admin)" :title="admin.ativo ? 'Desativar' : 'Ativar'"
                      class="p-2 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer transition-colors">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" :d="admin.ativo ? 'M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636' : 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z'" />
                </svg>
              </button>
              <button @click="remover(admin)" title="Remover"
                      class="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 cursor-pointer transition-colors">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Adicionar -->
    <div v-if="modalAdicionar" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" @click.self="modalAdicionar = false">
      <div class="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
        <h2 class="text-lg font-bold text-gray-800 mb-1">Adicionar Admin Padrão</h2>
        <p class="text-sm text-gray-500 mb-5">Este número será promovido a admin automaticamente em todos os grupos criados.</p>

        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Número (com DDI)</label>
            <input v-model="novoAdmin.telefone" type="tel" placeholder="55119999999999"
                   class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono" />
            <p class="text-xs text-gray-400 mt-1">Formato: DDI + DDD + número. Ex: 5519998569167</p>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Nome (opcional)</label>
            <input v-model="novoAdmin.nome" type="text" placeholder="Ex: João Silva"
                   class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
          </div>
        </div>

        <p v-if="erroModal" class="text-red-600 text-sm mt-3">{{ erroModal }}</p>

        <div class="flex gap-3 mt-6">
          <button @click="modalAdicionar = false" class="flex-1 py-2.5 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 cursor-pointer">Cancelar</button>
          <button @click="confirmarAdicionar" :disabled="salvando" class="flex-1 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer">
            {{ salvando ? 'Salvando...' : 'Adicionar' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
