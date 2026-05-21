import { ref } from 'vue';
import { supabase } from './useSupabase';

const mensagens = ref([]);

export function useBibliotecaMensagemNovo() {
  async function fetchMessages() {
    const { data, error } = await supabase
      .from('mensagens_template')
      .select('*, mensagens_passos(*)')
      .order('nome_mensagem');
    if (error) throw new Error(error.message);
    mensagens.value = (data || []).map(m => ({
      ...m,
      mensagens_passos: (m.mensagens_passos || []).sort((a, b) => a.ordem - b.ordem),
    }));
  }

  async function criarPacoteDeMensagens(nomePacote, passosDoFormulario) {
    const { data: template, error: err1 } = await supabase
      .from('mensagens_template')
      .insert({ nome_mensagem: nomePacote })
      .select('id_mensagem')
      .single();
    if (err1) throw new Error(err1.message);

    const passos = passosDoFormulario.map(p => ({
      id_mensagem: template.id_mensagem,
      ordem: p.ordem,
      tipo_passo: p.tipo_passo,
      conteudo: p.conteudo ?? null,
      url: p.url ?? null,
      poll_opcoes: p.poll_opcoes ?? null,
    }));
    const { error: err2 } = await supabase.from('mensagens_passos').insert(passos);
    if (err2) throw new Error(err2.message);
    await fetchMessages();
  }

  async function atualizarPacoteMensagem(pacoteId, nomePacote, passosDoFormulario) {
    const { error: err1 } = await supabase
      .from('mensagens_template')
      .update({ nome_mensagem: nomePacote })
      .eq('id_mensagem', pacoteId);
    if (err1) throw new Error(err1.message);

    const { error: err2 } = await supabase
      .from('mensagens_passos')
      .delete()
      .eq('id_mensagem', pacoteId);
    if (err2) throw new Error(err2.message);

    const passos = passosDoFormulario.map(p => ({
      id_mensagem: pacoteId,
      ordem: p.ordem,
      tipo_passo: p.tipo_passo,
      conteudo: p.conteudo ?? null,
      url: p.url ?? null,
      poll_opcoes: p.poll_opcoes ?? null,
    }));
    const { error: err3 } = await supabase.from('mensagens_passos').insert(passos);
    if (err3) throw new Error(err3.message);
    await fetchMessages();
  }

  async function deletarPacoteMensagem(pacoteId) {
    const { error } = await supabase
      .from('mensagens_template')
      .delete()
      .eq('id_mensagem', pacoteId);
    if (error) throw new Error(error.message);
    mensagens.value = mensagens.value.filter(p => p.id_mensagem !== pacoteId);
  }

  return {
    mensagens,
    fetchMessages,
    criarPacoteDeMensagens,
    atualizarPacoteMensagem,
    deletarPacoteMensagem,
  };
}
