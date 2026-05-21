<script setup>
import { onMounted, ref } from 'vue';
import SideMenu from '../pages/SideMenu.vue';
import { useUsuarios } from '../../composables/useUsuarios';

const { usuarios, isLoading, fetchUsuarios, criarUsuario, atualizarUsuario, gerarToken } = useUsuarios();

const showModal = ref(false);
const salvando = ref(false);
const erro = ref('');
const form = ref({ nome: '', email: '', papel: 'usuario', token: '' });

onMounted(fetchUsuarios);

const abrirModal = () => {
  form.value = { nome: '', email: '', papel: 'usuario', token: gerarToken() };
  erro.value = '';
  showModal.value = true;
};

const criarConta = async () => {
  if (!form.value.nome || !form.value.email || !form.value.token) {
    erro.value = 'Preencha todos os campos.';
    return;
  }
  salvando.value = true;
  erro.value = '';
  const result = await criarUsuario(form.value);
  if (result.success) {
    showModal.value = false;
  } else {
    erro.value = result.error?.message ?? 'Erro ao criar conta.';
  }
  salvando.value = false;
};

const toggleAtivo = async (usuario) => {
  await atualizarUsuario(usuario.id, { ativo: !usuario.ativo });
};
</script>

<template>
  <div class="flex h-screen w-screen bg-gray-50">
    <SideMenu />
    <div class="flex-1 flex flex-col h-screen overflow-hidden">
      <div class="p-6 border-b border-gray-200 bg-white shrink-0 flex justify-between items-center">
        <div>
          <h1 class="text-2xl font-bold text-gray-800">Usuários</h1>
          <p class="text-gray-500 text-sm mt-1">Gestão de contas de acesso à plataforma</p>
        </div>
        <button @click="abrirModal" class="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2.5 rounded-lg text-sm transition-colors">
          + Nova Conta
        </button>
      </div>

      <div class="flex-1 overflow-y-auto p-6">
        <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table class="min-w-full divide-y divide-gray-100 text-sm">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left font-medium text-gray-500">Nome</th>
                <th class="px-4 py-3 text-left font-medium text-gray-500">Email</th>
                <th class="px-4 py-3 text-left font-medium text-gray-500">Papel</th>
                <th class="px-4 py-3 text-left font-medium text-gray-500">Último acesso</th>
                <th class="px-4 py-3 text-left font-medium text-gray-500">Status</th>
                <th class="px-4 py-3 text-left font-medium text-gray-500"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-50">
              <tr v-if="isLoading">
                <td colspan="6" class="px-4 py-8 text-center text-gray-400">Carregando...</td>
              </tr>
              <tr v-for="u in usuarios" :key="u.id" class="hover:bg-gray-50">
                <td class="px-4 py-3 font-medium text-gray-800">{{ u.nome }}</td>
                <td class="px-4 py-3 text-gray-600">{{ u.email }}</td>
                <td class="px-4 py-3">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium" :class="u.papel === 'super_admin' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-700'">
                    {{ u.papel === 'super_admin' ? 'Super Admin' : 'Usuário' }}
                  </span>
                </td>
                <td class="px-4 py-3 text-gray-500">{{ u.ultimo_acesso ? new Date(u.ultimo_acesso).toLocaleString('pt-BR') : '—' }}</td>
                <td class="px-4 py-3">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium" :class="u.ativo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'">
                    {{ u.ativo ? 'Ativo' : 'Inativo' }}
                  </span>
                </td>
                <td class="px-4 py-3">
                  <button @click="toggleAtivo(u)" class="text-xs text-indigo-600 hover:underline">
                    {{ u.ativo ? 'Desativar' : 'Ativar' }}
                  </button>
                </td>
              </tr>
              <tr v-if="!isLoading && !usuarios.length">
                <td colspan="6" class="px-4 py-8 text-center text-gray-400">Nenhum usuário cadastrado.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Modal Nova Conta -->
    <div v-if="showModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <h2 class="text-lg font-bold text-gray-800 mb-4">Nova Conta</h2>
        <form @submit.prevent="criarConta" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Nome</label>
            <input v-model="form.nome" type="text" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input v-model="form.email" type="email" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Papel</label>
            <select v-model="form.papel" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm">
              <option value="usuario">Usuário</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Token de acesso</label>
            <div class="flex gap-2">
              <input v-model="form.token" type="text" class="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm font-mono" />
              <button type="button" @click="form.token = gerarToken()" class="px-3 py-2 text-xs bg-gray-100 hover:bg-gray-200 rounded-lg border border-gray-300">Gerar</button>
            </div>
            <p class="text-xs text-gray-400 mt-1">Compartilhe este token com o usuário. Ele precisará dele para fazer login.</p>
          </div>

          <div v-if="erro" class="bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-red-700 text-sm">{{ erro }}</div>

          <div class="flex gap-3 pt-2">
            <button type="button" @click="showModal = false" class="flex-1 py-2.5 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50">Cancelar</button>
            <button type="submit" :disabled="salvando" class="flex-1 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60">
              {{ salvando ? 'Criando...' : 'Criar Conta' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
