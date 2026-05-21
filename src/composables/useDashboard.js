// composables/useDashboard.js
import { ref } from 'vue';
import { supabase } from './useSupabase';

const estatisticas  = ref({});
const gruposRecentes = ref([]);
const statsPorGrupo  = ref([]);
const isLoading      = ref(false);

export function useDashboard() {
  async function fetchDashboard() {
    isLoading.value = true;
    try {
      const hoje = new Date().toISOString().slice(0, 10);

      const [
        { count: grupos_ativos },
        { count: grupos_encerrados },
        { count: grupos_aguardando },
        { count: total_grupos },
        { count: total_participantes },
        { count: envios_hoje },
        { count: falhas_hoje },
        proximaAberturaRes,
        ultimoGrupoRes,
        gruposRecentesRes,
        statsPorGrupoRes,
      ] = await Promise.all([
        supabase.from('grupos').select('*', { count: 'exact', head: true }).eq('status', 'em_andamento'),
        supabase.from('grupos').select('*', { count: 'exact', head: true }).eq('status', 'encerrado'),
        supabase.from('grupos').select('*', { count: 'exact', head: true }).eq('status', 'aguardando'),
        supabase.from('grupos').select('*', { count: 'exact', head: true }),
        supabase.from('grupo_participantes').select('*', { count: 'exact', head: true }),
        supabase.from('envios_log').select('*', { count: 'exact', head: true }).eq('status', 'enviado').gte('enviado_em', hoje),
        supabase.from('envios_log').select('*', { count: 'exact', head: true }).eq('status', 'falha').gte('enviado_em', hoje),
        supabase.from('proxima_abertura').select('data_prevista').order('calculado_em', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('grupos').select('data_inicio').order('data_inicio', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('grupos').select('id_grupo, nome_grupo, status, data_inicio, data_fim, dia_atual, whatsapp_group_id').order('criado_em', { ascending: false }).limit(10),
        supabase.from('grupos').select('id_grupo, nome_grupo, status').order('nome_grupo'),
      ]);

      estatisticas.value = {
        grupos_ativos: grupos_ativos ?? 0,
        grupos_encerrados: grupos_encerrados ?? 0,
        grupos_aguardando: grupos_aguardando ?? 0,
        total_grupos: total_grupos ?? 0,
        total_participantes: total_participantes ?? 0,
        proxima_abertura: proximaAberturaRes.data?.data_prevista ?? null,
        ultimo_grupo_aberto: ultimoGrupoRes.data?.data_inicio ?? null,
        envios_hoje: envios_hoje ?? 0,
        falhas_hoje: falhas_hoje ?? 0,
      };

      gruposRecentes.value = gruposRecentesRes.data || [];
      statsPorGrupo.value  = statsPorGrupoRes.data || [];
    } catch (error) {
      console.error('Erro ao buscar dashboard:', error);
    } finally {
      isLoading.value = false;
    }
  }

  return { estatisticas, gruposRecentes, statsPorGrupo, isLoading, fetchDashboard };
}
