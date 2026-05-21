// composables/useUsuarios.js
import { ref } from 'vue';
import { supabase } from './useSupabase';

const usuarios = ref([]);
const isLoading = ref(false);

export function useUsuarios() {
  async function fetchUsuarios() {
    isLoading.value = true;
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .order('criado_em', { ascending: false });
      if (error) throw error;
      usuarios.value = data || [];
    } catch (error) {
      console.error('Erro ao buscar usuários:', error);
    } finally {
      isLoading.value = false;
    }
  }

  async function criarUsuario(dados) {
    try {
      const { data, error } = await supabase.from('usuarios').insert(dados).select().single();
      if (error) throw error;
      await fetchUsuarios();
      return { success: true, data };
    } catch (error) {
      return { success: false, error };
    }
  }

  async function atualizarUsuario(id, dados) {
    try {
      const { data, error } = await supabase.from('usuarios').update(dados).eq('id', id).select().single();
      if (error) throw error;
      const idx = usuarios.value.findIndex(u => u.id === id);
      if (idx !== -1) usuarios.value[idx] = { ...usuarios.value[idx], ...data };
      return { success: true };
    } catch (error) {
      return { success: false, error };
    }
  }

  function gerarToken(tamanho = 16) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    return Array.from({ length: tamanho }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  }

  return { usuarios, isLoading, fetchUsuarios, criarUsuario, atualizarUsuario, gerarToken };
}
