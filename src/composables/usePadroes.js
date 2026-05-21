// composables/usePadroes.js
import { ref } from 'vue';
import { supabase } from './useSupabase';

const padroes = ref([]);
const isLoading = ref(false);

export function usePadroes() {

  async function fetchPadroes() {
    isLoading.value = true;
    try {
      const { data, error } = await supabase
        .from('padroes_grupo')
        .select('*')
        .order('nome_padrao', { ascending: true });
      if (error) throw error;
      padroes.value = data || [];
    } catch (e) {
      console.error('Erro ao buscar padrões:', e);
    } finally {
      isLoading.value = false;
    }
  }

  async function criarPadrao(dados) {
    try {
      const { data, error } = await supabase
        .from('padroes_grupo')
        .insert(dados)
        .select()
        .single();
      if (error) throw error;
      await fetchPadroes();
      return { success: true, data };
    } catch (e) {
      console.error('Erro ao criar padrão:', e);
      return { success: false, error: e };
    }
  }

  async function atualizarPadrao(id, dados) {
    try {
      const { data, error } = await supabase
        .from('padroes_grupo')
        .update(dados)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      const idx = padroes.value.findIndex(p => p.id === id);
      if (idx !== -1) padroes.value[idx] = { ...padroes.value[idx], ...data };
      return { success: true, data };
    } catch (e) {
      console.error('Erro ao atualizar padrão:', e);
      return { success: false, error: e };
    }
  }

  async function deletarPadrao(id) {
    try {
      const { error } = await supabase
        .from('padroes_grupo')
        .delete()
        .eq('id', id);
      if (error) throw error;
      padroes.value = padroes.value.filter(p => p.id !== id);
      return { success: true };
    } catch (e) {
      console.error('Erro ao deletar padrão:', e);
      return { success: false, error: e };
    }
  }

  return {
    padroes,
    isLoading,
    fetchPadroes,
    criarPadrao,
    atualizarPadrao,
    deletarPadrao,
  };
}
