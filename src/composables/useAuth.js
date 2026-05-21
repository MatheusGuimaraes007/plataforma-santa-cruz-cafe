import { ref, computed } from 'vue';
import { supabase } from './useSupabase';

const STORAGE_KEY = 'scc:usuario';

const getStoredUser = () => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const usuario = ref(getStoredUser());
const carregando = ref(false);
const erro = ref('');

export function useAuth() {
  const isAutenticado = computed(() => Boolean(usuario.value));
  const isSuperAdmin = computed(() => usuario.value?.papel === 'super_admin');

  const login = async (emailEntrada, tokenEntrada) => {
    const email = emailEntrada?.trim();
    const token = tokenEntrada?.trim();

    if (!email || !token) {
      erro.value = 'Informe email e token.';
      return { success: false, message: erro.value };
    }

    carregando.value = true;
    erro.value = '';

    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('email', email)
        .eq('token', token)
        .eq('ativo', true)
        .single();

      if (error || !data) {
        throw new Error('Credenciais inválidas.');
      }

      await supabase.from('usuarios').update({ ultimo_acesso: new Date().toISOString() }).eq('id', data.id);

      usuario.value = data;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return { success: true };
    } catch (e) {
      erro.value = e.message || 'Não foi possível autenticar.';
      usuario.value = null;
      window.localStorage.removeItem(STORAGE_KEY);
      return { success: false, message: erro.value };
    } finally {
      carregando.value = false;
    }
  };

  const logout = () => {
    usuario.value = null;
    window.localStorage.removeItem(STORAGE_KEY);
    erro.value = '';
  };

  return {
    usuario,
    carregando,
    erro,
    isAutenticado,
    isSuperAdmin,
    login,
    logout,
  };
}
