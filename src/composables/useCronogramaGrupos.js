import { ref } from "vue";
import { supabase } from "./useSupabase";

const agendamentos = ref([]);

export function useCronogramaGrupos() {

  async function fetchAgendamentos() {
    try {
      const { data, error } = await supabase
        .from('cronograma')
        .select('*, mensagens_template(nome_mensagem, mensagens_passos(*))')
        .order('dia_do_desafio')
        .order('hora_envio');
      if (error) throw error;
      agendamentos.value = (data || []).map(ag => ({
        ...ag,
        mensagens_template: ag.mensagens_template
          ? {
              ...ag.mensagens_template,
              mensagens_passos: (ag.mensagens_template.mensagens_passos || [])
                .sort((a, b) => a.ordem - b.ordem),
            }
          : null,
      }));
    } catch (error) {
      console.error('Erro ao buscar agendamentos:', error);
    }
  }

  async function criarAgendamento(novoAgendamento) {
    const { error } = await supabase.from('cronograma').insert(novoAgendamento);
    if (error) throw new Error(error.message);
    await fetchAgendamentos();
  }

  async function atualizarStatusAgendamento(id, novoStatus) {
    const { error } = await supabase
      .from('cronograma')
      .update({ ativo: novoStatus })
      .eq('id_cronograma', id);
    if (error) throw new Error(error.message);
    const item = agendamentos.value.find(ag => ag.id_cronograma === id);
    if (item) item.ativo = novoStatus;
  }

  async function atualizarAgendamento(id, dadosAtualizados) {
    const { error } = await supabase
      .from('cronograma')
      .update(dadosAtualizados)
      .eq('id_cronograma', id);
    if (error) throw new Error(error.message);
    await fetchAgendamentos();
  }

  async function deletarAgendamento(id) {
    const { error } = await supabase
      .from('cronograma')
      .delete()
      .eq('id_cronograma', id);
    if (error) throw new Error(error.message);
    agendamentos.value = agendamentos.value.filter(ag => ag.id_cronograma !== id);
  }

  return {
    agendamentos,
    fetchAgendamentos,
    criarAgendamento,
    atualizarStatusAgendamento,
    atualizarAgendamento,
    deletarAgendamento,
  };
}
