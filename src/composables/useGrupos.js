import { ref } from "vue";
import { supabase } from "./useSupabase";

const grupos = ref([]);
const isLoading = ref(false);
const totalGrupos = ref(0);
const page = ref(1);
const itensPorPagina = 50;

export function useGrupos() {

  async function fetchGrupos(paginaAtual = 1, busca = '') {
    isLoading.value = true;
    page.value = paginaAtual;
    try {
      const from = (paginaAtual - 1) * itensPorPagina;
      const to = from + itensPorPagina - 1;

      let query = supabase
        .from('grupos')
        .select('*', { count: 'exact' })
        .order('criado_em', { ascending: false })
        .range(from, to);

      if (busca?.trim()) {
        query = query.ilike('nome_grupo', `%${busca.trim()}%`);
      }

      const { data, count, error } = await query;
      if (error) throw error;
      grupos.value = data || [];
      totalGrupos.value = count ?? 0;
    } catch (error) {
      console.error('Erro ao buscar grupos:', error);
    } finally {
      isLoading.value = false;
    }
  }

  async function criarGrupo(dados) {
    try {
      const { data, error } = await supabase
        .from('grupos')
        .insert(dados)
        .select()
        .single();
      if (error) throw error;
      await fetchGrupos(page.value);
      return { success: true, data };
    } catch (error) {
      console.error('Erro ao criar grupo:', error);
      return { success: false, error };
    }
  }

  async function atualizarGrupo(grupo) {
    try {
      const { id_grupo, criado_em, ...campos } = grupo;
      const { data, error } = await supabase
        .from('grupos')
        .update(campos)
        .eq('id_grupo', id_grupo)
        .select()
        .single();
      if (error) throw error;
      const idx = grupos.value.findIndex(g => g.id_grupo === id_grupo);
      if (idx !== -1) grupos.value[idx] = { ...grupos.value[idx], ...data };
      return { success: true };
    } catch (error) {
      console.error('Erro ao atualizar grupo:', error);
      return { success: false, error };
    }
  }

  async function encerrarGrupo(id) {
    try {
      const { error } = await supabase
        .from('grupos')
        .update({ status: 'encerrado' })
        .eq('id_grupo', id);
      if (error) throw error;
      const idx = grupos.value.findIndex(g => g.id_grupo === id);
      if (idx !== -1) grupos.value[idx].status = 'encerrado';
      return { success: true };
    } catch (error) {
      console.error('Erro ao encerrar grupo:', error);
      return { success: false, error };
    }
  }

  return {
    grupos,
    isLoading,
    totalGrupos,
    page,
    itensPorPagina,
    fetchGrupos,
    criarGrupo,
    atualizarGrupo,
    encerrarGrupo,
  };
}