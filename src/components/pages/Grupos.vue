<script setup>
import { onMounted, ref, computed, watch } from 'vue';
import SideMenu from './SideMenu.vue'; 
import { useGrupos } from '../../composables/useGrupos';
import { useWhatsapp } from '../../composables/useWhatsapp';
import { usePadroes } from '../../composables/usePadroes';

const { grupos, fetchGrupos, criarGrupo, atualizarGrupo, isLoading, totalGrupos, page, itensPorPagina } = useGrupos();
const { buscarParticipantesStats, sincronizarParticipantes, atualizarWebhook } = useWhatsapp();
const { padroes, fetchPadroes } = usePadroes();
const savingState = ref({});
const termoBusca = ref('');
let searchTimeout = null;

onMounted(async () => {
  await Promise.all([fetchGrupos(1), fetchPadroes()]);
});

watch(termoBusca, (novoTermo) => {
  if (searchTimeout) clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    fetchGrupos(1, novoTermo);
  }, 500);
});

// ── Helpers de data ────────────────────────────────────────────────────────
// Faz parse de "YYYY-MM-DD" como horário local (evita deslocamento UTC)
const parseLocalDate = (v) => {
  const [y, m, d] = (v + '').split('T')[0].split('-').map(Number);
  return new Date(y, m - 1, d);
};

const formatarData = (v) => {
  if (!v) return '';
  const parts = (v + '').split('T')[0].split('-');
  if (parts.length !== 3) return v;
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
};

const calcularDiasRestantes = (dataFim) => {
  if (!dataFim) return null;
  const hoje = new Date(); hoje.setHours(0,0,0,0);
  const fim  = parseLocalDate(dataFim);
  return Math.ceil((fim - hoje) / 86400000);
};

const calcularProgressoDias = (grupo) => {
  if (!grupo.data_inicio || !grupo.data_fim) return 0;
  const inicio = parseLocalDate(grupo.data_inicio);
  const fim    = parseLocalDate(grupo.data_fim);
  const hoje   = new Date(); hoje.setHours(0,0,0,0);
  const total  = (fim - inicio) / 86400000;
  if (total <= 0) return 100;
  const passados = (hoje - inicio) / 86400000;
  return Math.min(100, Math.max(0, Math.round((passados / total) * 100)));
};

const handleSalvar = async (grupo) => {
  const id = grupo.id_grupo;
  savingState.value[id] = 'saving';
  const result = await atualizarGrupo(grupo);
  if (!result.success) {
    alert('Erro ao atualizar grupo.');
    savingState.value[id] = '';
    return;
  }
  savingState.value[id] = 'done';
  setTimeout(() => { savingState.value[id] = ''; }, 1500);
};

const totalPaginas = computed(() => Math.ceil(totalGrupos.value / itensPorPagina));

const mudarPagina = (novaPagina) => {
  if (novaPagina >= 1 && novaPagina <= totalPaginas.value) {
    fetchGrupos(novaPagina, termoBusca.value);
  }
};

const statusLabel = (s) => {
  const map = { aguardando: 'Aguardando', em_andamento: 'Em Andamento', encerrado: 'Encerrado', ativo: 'Ativo', inativo: 'Inativo', finalizado: 'Finalizado' };
  return map[s] || s;
};

const statusColor = (s) => {
  if (s === 'em_andamento' || s === 'ativo') return 'bg-green-100 text-green-700';
  if (s === 'encerrado' || s === 'finalizado' || s === 'inativo') return 'bg-red-100 text-red-600';
  return 'bg-yellow-100 text-yellow-700';
};

const copyLink = (link) => {
  navigator.clipboard.writeText(link).catch(() => {});
};

// ── Modal Criar Grupo ──────────────────────────────────────────────────────
const showCriarModal = ref(false);
const criarLoading   = ref(false);
const novoGrupo = ref({
  nome_grupo: '',
  descricao: '',
  wapi_instance_id: '',
  data_inicio: '',
  data_fim: '',
  dias_duracao: '',
  max_participantes: 256,
  status: 'aguardando',
});

const aplicarPadrao = (padrao) => {
  if (!padrao) return;
  novoGrupo.value.nome_grupo       = padrao.nome_grupo    || novoGrupo.value.nome_grupo;
  novoGrupo.value.descricao        = padrao.descricao     || novoGrupo.value.descricao;
  novoGrupo.value.dias_duracao     = padrao.dias_duracao  || '';
  novoGrupo.value.max_participantes = padrao.max_participantes || 256;
  recalcularDataFim();
};

const recalcularDataFim = () => {
  if (novoGrupo.value.data_inicio && novoGrupo.value.dias_duracao) {
    const inicio = new Date(novoGrupo.value.data_inicio);
    inicio.setDate(inicio.getDate() + Number(novoGrupo.value.dias_duracao) - 1);
    novoGrupo.value.data_fim = inicio.toISOString().split('T')[0];
  }
};

watch(() => novoGrupo.value.data_inicio, recalcularDataFim);
watch(() => novoGrupo.value.dias_duracao, recalcularDataFim);

const abrirCriarModal = () => {
  novoGrupo.value = { nome_grupo: '', descricao: '', wapi_instance_id: '', data_inicio: '', data_fim: '', dias_duracao: '', max_participantes: 256, status: 'aguardando' };
  showCriarModal.value = true;
};

const salvarNovoGrupo = async () => {
  if (!novoGrupo.value.nome_grupo.trim()) return alert('Informe o nome do grupo.');
  if (!novoGrupo.value.data_inicio)       return alert('Informe a data de início.');
  if (!novoGrupo.value.data_fim)          return alert('Informe a data de finalização.');
  criarLoading.value = true;
  try {
    const res = await criarGrupo({ ...novoGrupo.value });
    if (res.success) { showCriarModal.value = false; }
    else alert('Erro ao criar grupo.');
  } catch (e) {
    alert('Erro: ' + e.message);
  } finally {
    criarLoading.value = false;
  }
};

// ── Modal de Configurações ──────────────────────────────────────────────────
const modalGrupo = ref(null);
const modalTab   = ref('participantes');

// Participantes
const statsLoading = ref(false);
const statsData    = ref(null);
const statsError   = ref('');
const syncLoading  = ref(false);
const syncMsg      = ref('');

// Webhooks
const webhookTypes = [
  { tipo: 'connected',      label: 'Conectado'          },
  { tipo: 'disconnected',   label: 'Desconectado'        },
  { tipo: 'delivery',       label: 'Entrega'             },
  { tipo: 'received',       label: 'Recebido'            },
  { tipo: 'message-status', label: 'Status da Mensagem'  },
  { tipo: 'chat-presence',  label: 'Presença no Chat'    },
];
const webhookUrls   = ref({});
const webhookSaving = ref({});
const webhookSaved  = ref({});

const abrirModal = (grupo) => {
  modalGrupo.value = grupo;
  modalTab.value   = 'participantes';
  statsData.value  = null;
  statsError.value = '';  syncMsg.value    = '';  const urls = {}; const saving = {}; const saved = {};
  webhookTypes.forEach(({ tipo }) => { urls[tipo] = ''; saving[tipo] = false; saved[tipo] = false; });
  webhookUrls.value   = urls;
  webhookSaving.value = saving;
  webhookSaved.value  = saved;
};

const fecharModal = () => { modalGrupo.value = null; };

const buscarStats = async () => {
  if (!modalGrupo.value?.wapi_instance_id || !modalGrupo.value?.whatsapp_group_id) {
    statsError.value = 'Grupo sem instância ou ID do WhatsApp configurado.';
    return;
  }
  statsLoading.value = true;
  statsError.value   = '';
  statsData.value    = null;
  syncMsg.value      = '';
  try {
    statsData.value = await buscarParticipantesStats({
      instanceId: modalGrupo.value.wapi_instance_id,
      groupId:    modalGrupo.value.whatsapp_group_id,
    });
  } catch (e) {
    statsError.value = e.message || 'Erro ao buscar participantes.';
  } finally {
    statsLoading.value = false;
  }
};

const salvarParticipantesNoBanco = async () => {
  if (!modalGrupo.value?.wapi_instance_id || !modalGrupo.value?.whatsapp_group_id) {
    statsError.value = 'Grupo sem instância ou ID do WhatsApp configurado.';
    return;
  }
  syncLoading.value = true;
  syncMsg.value     = '';
  try {
    const res = await sincronizarParticipantes({
      id_grupo:   modalGrupo.value.id_grupo,
      instanceId: modalGrupo.value.wapi_instance_id,
      groupId:    modalGrupo.value.whatsapp_group_id,
    });
    syncMsg.value = `✓ ${res.total} participantes salvos (${res.total_membros} membros, ${res.total_admins} admins)`;
    await fetchGrupos(page.value, termoBusca.value);
  } catch (e) {
    syncMsg.value = `Erro: ${e.message}`;
  } finally {
    syncLoading.value = false;
  }
};

const salvarWebhook = async (tipo) => {
  webhookSaving.value[tipo] = true;
  webhookSaved.value[tipo]  = false;
  try {
    await atualizarWebhook({
      instanceId: modalGrupo.value.wapi_instance_id,
      tipo,
      url: webhookUrls.value[tipo],
    });
    webhookSaved.value[tipo] = true;
    setTimeout(() => { webhookSaved.value[tipo] = false; }, 2000);
  } catch (e) {
    alert(`Erro ao salvar webhook "${tipo}": ${e.message}`);
  } finally {
    webhookSaving.value[tipo] = false;
  }
};
</script>

<template>
  <div class="flex h-screen w-screen bg-gray-50">
    <SideMenu />
    
    <div class="flex-1 flex flex-col h-screen overflow-hidden">
      
      <!-- Header -->
      <div class="p-6 border-b border-gray-200 bg-white shrink-0 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-800">Gerenciamento de Grupos</h1>
          <p class="text-gray-500 text-sm mt-1">{{ totalGrupos }} grupos cadastrados</p>
        </div>
        
        <div class="flex items-center gap-3 w-full md:w-auto">
          <div class="relative w-full md:w-64">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg class="h-4 w-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd" />
              </svg>
            </div>
            <input 
              v-model="termoBusca"
              type="text" 
              placeholder="Buscar por nome..." 
              class="block w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <button @click="fetchGrupos(page, termoBusca)" class="text-gray-400 hover:text-blue-600 transition-colors p-2 cursor-pointer" title="Atualizar">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
          </button>
          <button
            @click="abrirCriarModal"
            class="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer active:scale-95"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-4 h-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Novo Grupo
          </button>
        </div>
      </div>

      <!-- Conteúdo -->
      <div class="flex-1 overflow-y-auto p-6">

        <!-- Loading -->
        <div v-if="isLoading" class="flex justify-center items-center py-24 text-gray-400 text-sm gap-2">
          <svg class="animate-spin h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
          </svg>
          Carregando grupos...
        </div>

        <!-- Vazio -->
        <div v-else-if="grupos.length === 0" class="text-center py-24">
          <div class="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg class="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p class="text-gray-600 font-medium">
            <span v-if="termoBusca">Nenhum grupo encontrado para "<strong>{{ termoBusca }}</strong>"</span>
            <span v-else>Nenhum grupo cadastrado</span>
          </p>
        </div>

        <!-- Grid de Cards -->
        <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div
            v-for="grupo in grupos"
            :key="grupo.id_grupo"
            class="bg-white rounded-xl border border-gray-200 p-5 flex flex-col gap-4 hover:shadow-sm transition-shadow"
          >

            <!-- Topo: Nome + Status + Config -->
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="font-semibold text-gray-800 leading-tight">{{ grupo.nome_grupo }}</p>
                <p class="text-xs text-gray-400 font-mono mt-0.5 truncate">{{ grupo.id_grupo }}</p>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span :class="['text-xs font-bold px-2.5 py-1 rounded-full', statusColor(grupo.status)]">
                  {{ statusLabel(grupo.status) }}
                </span>
                <button
                  @click="abrirModal(grupo)"
                  class="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                  title="Configurações"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  </svg>
                </button>
              </div>
            </div>

            <!-- Foto (se existir) -->
            <div v-if="grupo.foto_perfil_url" class="flex justify-center">
              <img :src="grupo.foto_perfil_url" alt="Foto do grupo" class="w-16 h-16 rounded-full object-cover border border-gray-200" />
            </div>

            <!-- Wpp + Link -->
            <div class="space-y-1.5">
              <div class="flex items-center gap-2 text-sm text-gray-600">
                <svg class="w-4 h-4 text-green-500 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.534 5.862L.054 23.25a.75.75 0 00.916.916l5.388-1.48A11.943 11.943 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22.5c-2.021 0-3.909-.534-5.537-1.466l-.397-.234-4.124 1.134 1.134-4.124-.234-.397A10.462 10.462 0 011.5 12C1.5 6.21 6.21 1.5 12 1.5S22.5 6.21 22.5 12 17.79 22.5 12 22.5z"/>
                </svg>
                <span class="text-xs truncate font-mono">{{ grupo.whatsapp_group_id || 'Sem Wpp ID' }}</span>
              </div>

              <div>
                <a
                  v-if="grupo.invite_link"
                  :href="grupo.invite_link"
                  target="_blank"
                  class="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-3 h-3">
                    <path d="M12.232 4.232a2.5 2.5 0 0 1 3.536 3.536l-1.225 1.224a.75.75 0 0 0 1.061 1.06l1.224-1.224a4 4 0 0 0-5.656-5.656l-3 3a4 4 0 0 0 .225 5.865.75.75 0 0 0 .977-1.138 2.5 2.5 0 0 1-.142-3.667l3-3Z" />
                    <path d="M11.603 7.963a.75.75 0 0 0-.977 1.138 2.5 2.5 0 0 1 .142 3.667l-3 3a2.5 2.5 0 0 1-3.536-3.536l1.225-1.224a.75.75 0 0 0-1.061-1.06l-1.224 1.224a4 4 0 1 0 5.656 5.656l3-3a4 4 0 0 0-.225-5.865Z" />
                  </svg>
                  Link do Grupo
                  <button @click.prevent="copyLink(grupo.invite_link)" class="ml-1 text-gray-400 hover:text-blue-600 cursor-pointer" title="Copiar link">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-3 h-3">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184" />
                    </svg>
                  </button>
                </a>
                <span v-else class="inline-flex items-center gap-1 text-xs text-gray-400 italic">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-3 h-3">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M18.364 18.364A9 9 0 0 0 5.636 5.636m12.728 12.728A9 9 0 0 1 5.636 5.636m12.728 12.728L5.636 5.636" />
                  </svg>
                  Sem Link
                </span>
              </div>
            </div>

            <!-- Membros -->
            <div class="flex items-center gap-2">
              <div class="flex items-center gap-1.5 bg-gray-50 border border-gray-100 rounded-lg px-3 py-1.5">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                </svg>
                <span class="text-xs font-medium text-gray-700">{{ grupo.total_participantes ?? grupo.quantidade_pessoa ?? 0 }} membros</span>
              </div>
            </div>

            <!-- Campos editáveis -->
            <div class="space-y-2 border-t border-gray-100 pt-3">
              <div>
                <label class="block text-[10px] font-semibold text-gray-400 uppercase mb-1">Status</label>
                <select
                  v-model="grupo.status"
                  class="w-full text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white cursor-pointer"
                >
                  <option value="aguardando">Aguardando</option>
                  <option value="em_andamento">Em Andamento</option>
                  <option value="encerrado">Encerrado</option>
                </select>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="block text-[10px] font-semibold text-gray-400 uppercase mb-1">Início</label>
                  <input
                    type="date"
                    v-model="grupo.data_inicio"
                    class="w-full text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label class="block text-[10px] font-semibold text-gray-400 uppercase mb-1">Término</label>
                  <input
                    type="date"
                    v-model="grupo.data_fim"
                    class="w-full text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label class="block text-[10px] font-semibold text-gray-400 uppercase mb-1">Dia Atual</label>
                <input
                  type="number"
                  v-model="grupo.dia_atual"
                  class="w-full text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 text-center font-bold text-blue-600"
                />
              </div>

              <!-- Barra de progresso de dias -->
              <div v-if="grupo.data_inicio && grupo.data_fim" class="pt-1">
                <div class="flex justify-between items-center mb-1">
                  <span class="text-[10px] font-semibold text-gray-400 uppercase">Progresso</span>
                  <span class="text-[10px] font-bold" :class="[
                    calcularDiasRestantes(grupo.data_fim) < 0  ? 'text-red-500' :
                    calcularDiasRestantes(grupo.data_fim) <= 3 ? 'text-orange-500' : 'text-gray-500'
                  ]">
                    <template v-if="calcularDiasRestantes(grupo.data_fim) < 0">Encerrado</template>
                    <template v-else-if="calcularDiasRestantes(grupo.data_fim) === 0">Último dia</template>
                    <template v-else>{{ calcularDiasRestantes(grupo.data_fim) }} dias restantes</template>
                  </span>
                </div>
                <div class="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all"
                    :class="[
                      calcularDiasRestantes(grupo.data_fim) < 0  ? 'bg-red-400' :
                      calcularDiasRestantes(grupo.data_fim) <= 3 ? 'bg-orange-400' : 'bg-blue-500'
                    ]"
                    :style="{ width: calcularProgressoDias(grupo) + '%' }"
                  ></div>
                </div>
                <div class="flex justify-between mt-1">
                  <span class="text-[9px] text-gray-400">{{ formatarData(grupo.data_inicio) }}</span>
                  <span class="text-[9px] text-gray-400">{{ formatarData(grupo.data_fim) }}</span>
                </div>
              </div>
            </div>

            <!-- Botão Salvar -->
            <button
              @click="handleSalvar(grupo)"
              :disabled="savingState[grupo.id_grupo] === 'saving'"
              :class="[
                'mt-auto w-full py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer',
                savingState[grupo.id_grupo] === 'saving' ? 'bg-gray-300 text-gray-500 cursor-not-allowed' :
                savingState[grupo.id_grupo] === 'done' ? 'bg-green-500 text-white' :
                'bg-blue-600 hover:bg-blue-700 text-white active:scale-95'
              ]"
            >
              <span v-if="savingState[grupo.id_grupo] === 'saving'">Salvando...</span>
              <span v-else-if="savingState[grupo.id_grupo] === 'done'">✓ Salvo</span>
              <span v-else>Salvar</span>
            </button>

          </div>
        </div>
      </div>

      <!-- Paginação -->
      <div v-if="totalGrupos > itensPorPagina" class="bg-white border-t border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
        <p class="text-sm text-gray-600">
          Mostrando <span class="font-medium">{{ (page - 1) * itensPorPagina + 1 }}</span>–<span class="font-medium">{{ Math.min(page * itensPorPagina, totalGrupos) }}</span> de <span class="font-medium">{{ totalGrupos }}</span>
        </p>
        <nav class="flex gap-1">
          <button
            @click="mudarPagina(page - 1)"
            :disabled="page === 1"
            class="px-3 py-1.5 text-sm border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >Anterior</button>
          <span class="px-3 py-1.5 text-sm border border-gray-200 rounded-lg bg-blue-50 text-blue-700 font-medium">
            {{ page }} / {{ totalPaginas }}
          </span>
          <button
            @click="mudarPagina(page + 1)"
            :disabled="page === totalPaginas"
            class="px-3 py-1.5 text-sm border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >Próximo</button>
        </nav>
      </div>

    </div>
  </div>

  <!-- ── Modal Criar Grupo ──────────────────────────────────────────── -->
  <Teleport to="body">
    <div
      v-if="showCriarModal"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      @click.self="showCriarModal = false"
    >
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[92vh]">

        <!-- Header -->
        <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
          <h2 class="font-bold text-gray-800 text-lg">Novo Grupo</h2>
          <button @click="showCriarModal = false" class="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="overflow-y-auto flex-1 px-6 py-5 space-y-4">

          <!-- Aplicar padrão -->
          <div v-if="padroes.length > 0">
            <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Aplicar Padrão</label>
            <select
              class="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white cursor-pointer"
              @change="e => aplicarPadrao(padroes.find(p => p.id === e.target.value))"
            >
              <option value="">— Selecione um padrão (opcional) —</option>
              <option v-for="p in padroes" :key="p.id" :value="p.id">{{ p.nome_padrao }}</option>
            </select>
          </div>

          <!-- Nome -->
          <div>
            <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Nome do Grupo <span class="text-red-500">*</span></label>
            <input
              v-model="novoGrupo.nome_grupo"
              type="text"
              placeholder="Ex: Desafio 21 Dias — Turma A"
              class="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <!-- Descrição -->
          <div>
            <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Descrição</label>
            <textarea
              v-model="novoGrupo.descricao"
              rows="2"
              placeholder="Descrição do grupo..."
              class="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
            ></textarea>
          </div>

          <!-- Datas -->
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Data de Início <span class="text-red-500">*</span></label>
              <input
                v-model="novoGrupo.data_inicio"
                type="date"
                class="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Data de Término <span class="text-red-500">*</span></label>
              <input
                v-model="novoGrupo.data_fim"
                type="date"
                class="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          <!-- Duração automática -->
          <div>
            <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Duração (dias) — preenche término automaticamente</label>
            <input
              v-model="novoGrupo.dias_duracao"
              type="number"
              min="1"
              placeholder="Ex: 21"
              class="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <!-- Instância + Max -->
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Instância W-API</label>
              <input
                v-model="novoGrupo.wapi_instance_id"
                type="text"
                placeholder="instance_id"
                class="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Máx. Participantes</label>
              <input
                v-model="novoGrupo.max_participantes"
                type="number"
                min="1"
                class="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          <!-- Status inicial -->
          <div>
            <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">Status Inicial</label>
            <select
              v-model="novoGrupo.status"
              class="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white cursor-pointer"
            >
              <option value="aguardando">Aguardando</option>
              <option value="em_andamento">Em Andamento</option>
            </select>
          </div>
        </div>

        <!-- Footer -->
        <div class="px-6 py-4 border-t border-gray-100 flex gap-3 shrink-0">
          <button
            @click="showCriarModal = false"
            class="flex-1 py-2.5 border border-gray-200 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
          >Cancelar</button>
          <button
            @click="salvarNovoGrupo"
            :disabled="criarLoading"
            class="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <svg v-if="criarLoading" class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
            </svg>
            {{ criarLoading ? 'Criando...' : 'Criar Grupo' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>

  <!-- ── Modal Configurações ─────────────────────────────────────────── -->
  <Teleport to="body">
    <div
      v-if="modalGrupo"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      @click.self="fecharModal"
    >
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh]">

        <!-- Header do modal -->
        <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
          <div>
            <h2 class="font-bold text-gray-800 text-lg leading-tight">Configurações</h2>
            <p class="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{{ modalGrupo.nome_grupo }}</p>
          </div>
          <button @click="fecharModal" class="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Tabs -->
        <div class="flex gap-1 px-6 pt-4 shrink-0">
          <button
            @click="modalTab = 'participantes'"
            :class="['px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer',
              modalTab === 'participantes'
                ? 'bg-indigo-600 text-white'
                : 'text-gray-500 hover:bg-gray-100']"
          >Participantes</button>
          <button
            @click="modalTab = 'webhooks'"
            :class="['px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer',
              modalTab === 'webhooks'
                ? 'bg-indigo-600 text-white'
                : 'text-gray-500 hover:bg-gray-100']"
          >Webhooks</button>
        </div>

        <!-- Conteúdo das tabs -->
        <div class="overflow-y-auto flex-1 px-6 py-4">

          <!-- TAB: Participantes -->
          <div v-if="modalTab === 'participantes'" class="space-y-4">
            <p class="text-xs text-gray-400">
              Busca ao vivo os participantes direto do WhatsApp via W-API.
              Apenas membros são contados (admins excluídos).
            </p>

            <button
              @click="buscarStats"
              :disabled="statsLoading"
              class="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <svg v-if="statsLoading" class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              {{ statsLoading ? 'Buscando...' : 'Buscar do WhatsApp' }}
            </button>

            <p v-if="statsError" class="text-sm text-red-500 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">{{ statsError }}</p>

            <div v-if="statsData" class="grid grid-cols-3 gap-3">
              <div class="bg-gray-50 border border-gray-100 rounded-xl p-4 text-center">
                <p class="text-2xl font-bold text-gray-800">{{ statsData.total }}</p>
                <p class="text-xs font-semibold text-gray-400 uppercase mt-1">Total</p>
              </div>
              <div class="bg-green-50 border border-green-100 rounded-xl p-4 text-center">
                <p class="text-2xl font-bold text-green-700">{{ statsData.total_membros }}</p>
                <p class="text-xs font-semibold text-green-500 uppercase mt-1">Membros</p>
              </div>
              <div class="bg-amber-50 border border-amber-100 rounded-xl p-4 text-center">
                <p class="text-2xl font-bold text-amber-700">{{ statsData.total_admins }}</p>
                <p class="text-xs font-semibold text-amber-500 uppercase mt-1">Admins</p>
              </div>
            </div>

            <!-- Salvar no banco -->
            <div v-if="statsData" class="border-t border-gray-100 pt-3 space-y-2">
              <button
                @click="salvarParticipantesNoBanco"
                :disabled="syncLoading"
                class="w-full py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <svg v-if="syncLoading" class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                </svg>
                <svg v-else xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-4 h-4">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125" />
                </svg>
                {{ syncLoading ? 'Salvando...' : 'Sincronizar com o Banco' }}
              </button>
              <p v-if="syncMsg" :class="['text-xs text-center px-2 py-1 rounded-lg', syncMsg.startsWith('Erro') ? 'text-red-600 bg-red-50' : 'text-green-700 bg-green-50']">{{ syncMsg }}</p>
            </div>
          </div>

          <!-- TAB: Webhooks -->
          <div v-if="modalTab === 'webhooks'" class="space-y-3">
            <p class="text-xs text-gray-400">
              Configure os URLs de webhook para a instância
              <span class="font-mono font-semibold text-gray-600">{{ modalGrupo.wapi_instance_id }}</span>.
              As alterações afetam todos os grupos dessa instância.
            </p>

            <div v-for="wh in webhookTypes" :key="wh.tipo" class="flex items-center gap-2">
              <div class="flex-1 min-w-0">
                <label class="block text-[10px] font-bold text-gray-400 uppercase mb-1">{{ wh.label }}</label>
                <input
                  type="url"
                  v-model="webhookUrls[wh.tipo]"
                  placeholder="https://..."
                  class="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              <button
                @click="salvarWebhook(wh.tipo)"
                :disabled="webhookSaving[wh.tipo]"
                :class="[
                  'mt-4 px-3 py-2 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer',
                  webhookSaved[wh.tipo]   ? 'bg-green-500 text-white' :
                  webhookSaving[wh.tipo]  ? 'bg-gray-200 text-gray-400 cursor-not-allowed' :
                                            'bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95'
                ]"
              >
                <span v-if="webhookSaved[wh.tipo]">✓</span>
                <span v-else-if="webhookSaving[wh.tipo]">...</span>
                <span v-else>Salvar</span>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  </Teleport>

</template>
