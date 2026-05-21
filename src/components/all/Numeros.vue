<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import SideMenu from '../pages/SideMenu.vue';
import { useInstancias } from '../../composables/useInstancias';

const { instancias, carregando, fetchInstancias, criarInstancia, buscarQrCode, verificarStatus, sincronizarInstancias, deletarInstancia } = useInstancias();

const sincronizando = ref(false);
const msgSincronizar = ref('');

const sincronizar = async () => {
  sincronizando.value = true;
  msgSincronizar.value = '';
  try {
    const res = await sincronizarInstancias();
    msgSincronizar.value = `${res.sincronizadas ?? 0} instância(s) sincronizada(s) do W-API.`;
    setTimeout(() => { msgSincronizar.value = ''; }, 4000);
  } catch (e) {
    msgSincronizar.value = 'Erro ao sincronizar. Verifique o Token W-API em Configurações.';
  } finally {
    sincronizando.value = false;
  }
};

// Modal: Adicionar número
const modalAdicionar = ref(false);
const novaInst = ref({ nome: '', instance_id: '' });
const salvandoNova = ref(false);
const erroNova = ref('');

// Modal: QR Code
const modalQr = ref({ open: false, instanceId: '', nome: '', qrCode: '', status: 'aguardando', erro: '', carregando: false });
let pollingInterval = null;

onMounted(fetchInstancias);
onUnmounted(() => { if (pollingInterval) clearInterval(pollingInterval); });

const abrirModalAdicionar = () => {
  novaInst.value = { nome: '', instance_id: '' };
  erroNova.value = '';
  modalAdicionar.value = true;
};

const confirmarAdicionar = async () => {
  if (!novaInst.value.nome.trim() || !novaInst.value.instance_id.trim()) {
    erroNova.value = 'Preencha todos os campos.';
    return;
  }
  salvandoNova.value = true;
  erroNova.value = '';
  const instId = novaInst.value.instance_id.trim();
  const instNome = novaInst.value.nome.trim();
  try {
    await criarInstancia({ nome: instNome, instance_id: instId });
    modalAdicionar.value = false;

    // Verifica se já está conectado (número já tinha QR lido no W-API)
    const statusRes = await verificarStatus(instId);
    if (statusRes?.status === 'conectado') {
      // Já conectado — só atualiza a lista, sem QR
      await fetchInstancias();
    } else {
      // Não conectado — abre QR para conectar
      await abrirQrCode(instId, instNome);
    }
  } catch (e) {
    erroNova.value = e.message ?? 'Erro ao adicionar.';
    salvandoNova.value = false;
  } finally {
    salvandoNova.value = false;
  }
};

const abrirQrCode = async (instanceId, nome) => {
  if (pollingInterval) clearInterval(pollingInterval);
  modalQr.value = { open: true, instanceId, nome, qrCode: '', status: 'aguardando', erro: '', carregando: true };
  try {
    const res = await buscarQrCode(instanceId);
    modalQr.value.qrCode = res.qrCode || '';
    modalQr.value.carregando = false;
    pollingInterval = setInterval(async () => {
      const r = await verificarStatus(instanceId);
      if (r.status === 'conectado') {
        modalQr.value.status = 'conectado';
        clearInterval(pollingInterval);
        pollingInterval = null;
        setTimeout(() => { modalQr.value.open = false; }, 2000);
        await fetchInstancias();
      }
    }, 3000);
  } catch (e) {
    modalQr.value.erro = 'Não foi possível gerar o QR Code. Verifique o ID da instância.';
    modalQr.value.carregando = false;
  }
};

const fecharQrModal = () => {
  if (pollingInterval) { clearInterval(pollingInterval); pollingInterval = null; }
  modalQr.value.open = false;
};

const verificar = async (inst) => {
  await verificarStatus(inst.instance_id);
};

const remover = async (inst) => {
  if (!confirm(`Remover "${inst.nome}"?\n\nIsto não desconecta o WhatsApp — apenas remove da plataforma.`)) return;
  await deletarInstancia(inst.id);
};
</script>

<template>
  <div class="flex h-screen w-screen bg-gray-50">
    <SideMenu />

    <div class="flex-1 flex flex-col h-screen overflow-hidden">
      <!-- Header -->
      <div class="p-6 border-b border-gray-200 bg-white shrink-0 flex justify-between items-center">
        <div>
          <h1 class="text-2xl font-bold text-gray-800">Números</h1>
          <p class="text-gray-500 text-sm mt-1">WhatsApp conectados para envio de mensagens e criação de grupos</p>
        </div>
        <div class="flex items-center gap-2">
          <span v-if="msgSincronizar" class="text-xs text-green-700 bg-green-50 border border-green-200 rounded px-2 py-1">{{ msgSincronizar }}</span>
          <button @click="sincronizar" :disabled="sincronizando" class="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors cursor-pointer disabled:opacity-50">
            <svg class="w-4 h-4" :class="{ 'animate-spin': sincronizando }" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {{ sincronizando ? 'Sincronizando...' : 'Sincronizar do W-API' }}
          </button>
          <button @click="abrirModalAdicionar" class="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Adicionar Número
          </button>
        </div>
      </div>

      <!-- Corpo -->
      <div class="flex-1 overflow-y-auto p-6">
        <div v-if="carregando" class="flex justify-center items-center py-24 text-gray-400 text-sm">
          Carregando números...
        </div>

        <div v-else-if="instancias.length === 0" class="text-center py-24">
          <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg class="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
          </div>
          <p class="text-gray-600 font-medium">Nenhum número cadastrado</p>
          <p class="text-gray-400 text-sm mt-1">Clique em "Adicionar Número" para conectar seu WhatsApp</p>
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div v-for="inst in instancias" :key="inst.id" class="bg-white rounded-xl border border-gray-200 p-5 flex flex-col gap-4 hover:shadow-sm transition-shadow">

            <!-- Status + Nome -->
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="font-semibold text-gray-800 truncate">{{ inst.nome }}</p>
                <p class="text-xs text-gray-400 font-mono mt-0.5 truncate">{{ inst.instance_id }}</p>
              </div>
              <span :class="['text-xs font-bold px-2.5 py-1 rounded-full shrink-0', inst.status === 'conectado' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600']">
                {{ inst.status === 'conectado' ? '● Conectado' : '○ Desconectado' }}
              </span>
            </div>

            <!-- Número de telefone -->
            <div v-if="inst.numero_telefone" class="flex items-center gap-2 text-sm text-gray-600">
              <svg class="w-4 h-4 text-green-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
              </svg>
              {{ inst.numero_telefone }}
            </div>
            <div v-else class="text-xs text-gray-400 italic">Número não identificado</div>

            <!-- Ações -->
            <div class="flex gap-2 mt-auto pt-3 border-t border-gray-100">
              <button
                v-if="inst.status !== 'conectado'"
                @click="abrirQrCode(inst.instance_id, inst.nome)"
                class="flex-1 py-2 text-xs font-semibold bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors cursor-pointer"
              >Conectar</button>
              <button
                @click="verificar(inst)"
                class="flex-1 py-2 text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition-colors cursor-pointer"
              >Verificar</button>
              <button
                @click="remover(inst)"
                class="py-2 px-3 text-xs font-medium bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors cursor-pointer"
              >Remover</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== Modal: Adicionar Número ===== -->
    <div v-if="modalAdicionar" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="modalAdicionar = false">
      <div class="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <h2 class="text-lg font-bold text-gray-800 mb-1">Adicionar Número</h2>
        <p class="text-sm text-gray-500 mb-5">Informe o ID da instância do W-API. Se o número já estiver conectado, ele aparece imediatamente. Se não, você verá o QR Code para conectar.</p>

        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
            <input v-model="novaInst.nome" type="text" placeholder="Ex: WhatsApp Principal" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:outline-none" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">ID da Instância (W-API) *</label>
            <input v-model="novaInst.instance_id" type="text" placeholder="Ex: inst_xxxxxxxxxxx" class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:ring-2 focus:ring-green-500 focus:outline-none" />
            <p class="text-xs text-gray-400 mt-1">Encontre o ID no painel do W-API (geralmente começa com "inst_").</p>
          </div>
          <div v-if="erroNova" class="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{{ erroNova }}</div>
        </div>

        <div class="flex gap-3 mt-6">
          <button @click="modalAdicionar = false" class="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 cursor-pointer">Cancelar</button>
          <button @click="confirmarAdicionar" :disabled="salvandoNova" class="flex-1 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold disabled:opacity-60 cursor-pointer">
            {{ salvandoNova ? 'Salvando...' : 'Salvar e Conectar' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ===== Modal: QR Code ===== -->
    <div v-if="modalQr.open" class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 text-center">

        <!-- Conectado -->
        <div v-if="modalQr.status === 'conectado'" class="py-6">
          <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg class="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p class="text-lg font-bold text-green-700">Conectado!</p>
          <p class="text-sm text-gray-500 mt-1">{{ modalQr.nome }}</p>
        </div>

        <!-- QR Code -->
        <template v-else>
          <h2 class="text-lg font-bold text-gray-800 mb-1">Conectar {{ modalQr.nome }}</h2>

          <div v-if="modalQr.carregando" class="py-16 text-gray-400 text-sm">Gerando QR Code...</div>

          <div v-else-if="modalQr.erro" class="py-8 text-red-600 text-sm bg-red-50 rounded-xl">{{ modalQr.erro }}</div>

          <template v-else>
            <p class="text-sm text-gray-500 mt-1 mb-4">Abra o WhatsApp → <strong>Aparelhos conectados</strong> → <strong>Conectar um aparelho</strong></p>
            <img :src="modalQr.qrCode" alt="QR Code WhatsApp" class="mx-auto w-52 h-52 rounded-xl border border-gray-200" />
            <div class="mt-4 flex items-center justify-center gap-2 text-xs text-gray-400">
              <svg class="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              Aguardando leitura do QR code...
            </div>
          </template>

          <button @click="fecharQrModal" class="mt-5 w-full py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 cursor-pointer">Fechar</button>
        </template>
      </div>
    </div>
  </div>
</template>
