// composables/useInstancias.js
import { ref } from 'vue';
import { supabase } from './useSupabase';
import { api } from './useApi'; // mantido para operações W-API via n8n

let _pollTimer = null;

const instancias = ref([]);
const carregando = ref(false);

export function useInstancias() {
  async function fetchInstancias() {
    carregando.value = true;
    try {
      const { data, error } = await supabase
        .from('instancias')
        .select('*')
        .order('criado_em', { ascending: true });
      if (error) throw error;
      instancias.value = data || [];
    } catch (e) {
      console.error('Erro ao buscar instâncias:', e);
    } finally {
      carregando.value = false;
    }
  }

  async function criarInstancia({ nome, instance_id }) {
    const { data, error } = await supabase
      .from('instancias')
      .insert({ nome, instance_id })
      .select()
      .single();
    if (error) throw error;
    await fetchInstancias();
    return data;
  }

  async function deletarInstancia(id) {
    const { error } = await supabase
      .from('instancias')
      .delete()
      .eq('id', id);
    if (error) throw error;
    instancias.value = instancias.value.filter(i => i.id !== id);
  }

  // W-API via n8n
  async function buscarQrCode(instanceId) {
    return api.get(`instancias/qrcode?instanceId=${encodeURIComponent(instanceId)}`);
  }

  async function verificarStatus(instanceId) {
    const res = await api.post('instancias/verificar', { instanceId });
    const idx = instancias.value.findIndex(i => i.instance_id === instanceId);
    if (idx !== -1) {
      if (res.status) instancias.value[idx].status = res.status;
      if (res.numero_telefone) instancias.value[idx].numero_telefone = res.numero_telefone;
    }
    return res;
  }

  async function sincronizarInstancias() {
    carregando.value = true;
    try {
      const res = await api.get('instancias/sincronizar');
      await fetchInstancias();
      return res;
    } finally {
      carregando.value = false;
    }
  }

  // Inicia polling automático a cada intervalMs ms (padrão 30s) para alertas de status
  function iniciarPolling(intervalMs = 30_000) {
    pararPolling();
    fetchInstancias();
    _pollTimer = setInterval(fetchInstancias, intervalMs);
  }

  function pararPolling() {
    if (_pollTimer) { clearInterval(_pollTimer); _pollTimer = null; }
  }

  // Retorna instâncias desconectadas (para banner de alerta)
  function instanciasDesconectadas() {
    return instancias.value.filter(i =>
      i.status === 'desconectada' || i.status === 'disconnected'
    );
  }

  return {
    instancias,
    carregando,
    fetchInstancias,
    criarInstancia,
    buscarQrCode,
    verificarStatus,
    sincronizarInstancias,
    deletarInstancia,
    iniciarPolling,
    pararPolling,
    instanciasDesconectadas,
  };
}
