// composables/useAdminsPadrao.js
import { ref } from 'vue';
import { supabase } from './useSupabase';

const adminsPadrao = ref([]);
const carregando = ref(false);

export function useAdminsPadrao() {
  async function fetchAdminsPadrao() {
    carregando.value = true;
    try {
      const { data, error } = await supabase
        .from('admins_padrao')
        .select('*')
        .order('criado_em', { ascending: true });
      if (error) throw error;
      adminsPadrao.value = data || [];
    } catch (e) {
      console.error('Erro ao buscar admins padrão:', e);
    } finally {
      carregando.value = false;
    }
  }

  async function criarAdmin({ telefone, nome }) {
    const { data, error } = await supabase
      .from('admins_padrao')
      .upsert({ telefone, nome, ativo: true }, { onConflict: 'telefone' })
      .select()
      .single();
    if (error) throw error;
    await fetchAdminsPadrao();
    return data;
  }

  async function toggleAdmin(id, ativo) {
    const { error } = await supabase
      .from('admins_padrao')
      .update({ ativo })
      .eq('id', id);
    if (error) throw error;
    const idx = adminsPadrao.value.findIndex(a => a.id === id);
    if (idx !== -1) adminsPadrao.value[idx].ativo = ativo;
  }

  async function removerAdmin(id) {
    const { error } = await supabase
      .from('admins_padrao')
      .delete()
      .eq('id', id);
    if (error) throw error;
    adminsPadrao.value = adminsPadrao.value.filter(a => a.id !== id);
  }

  return {
    adminsPadrao,
    carregando,
    fetchAdminsPadrao,
    criarAdmin,
    toggleAdmin,
    removerAdmin,
  };
}
