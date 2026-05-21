// composables/useConfiguracoes.js
import { ref } from 'vue';
import { supabase } from './useSupabase';

const config = ref(null);
const isLoading = ref(false);

export function useConfiguracoes() {
  async function fetchConfig() {
    isLoading.value = true;
    try {
      const { data, error } = await supabase
        .from('configuracoes')
        .select('*')
        .eq('id', 1)
        .single();
      if (error) throw error;
      config.value = data;
    } catch (error) {
      console.error('Erro ao buscar configurações:', error);
    } finally {
      isLoading.value = false;
    }
  }

  async function salvarConfig(dados) {
    try {
      const { data, error } = await supabase
        .from('configuracoes')
        .update(dados)
        .eq('id', 1)
        .select()
        .single();
      if (error) throw error;
      config.value = data;
      return { success: true };
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      return { success: false, error };
    }
  }

  return { config, isLoading, fetchConfig, salvarConfig };
}
