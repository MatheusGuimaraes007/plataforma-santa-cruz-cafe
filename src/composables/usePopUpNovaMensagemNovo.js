import { computed, ref, watch } from 'vue';
import { useBibliotecaMensagemNovo } from './useBibliotecaMensagemNovo';
import { supabase } from './useSupabase';

const { criarPacoteDeMensagens, atualizarPacoteMensagem } = useBibliotecaMensagemNovo();

const isPopUpNovaMensagemOpen = ref(false);
const messageName = ref('');
const passos = ref([]);
const editingPacoteId = ref(null);
const isEditando = computed(() => Boolean(editingPacoteId.value));

function normalizarTexto(valor) {
  return valor ? valor.replace(/\\n/g, '\n') : '';
}

function resetFormulario() {
  messageName.value = '';
  passos.value = [];
  editingPacoteId.value = null;
}

function abrirParaCriar() {
  resetFormulario();
  isPopUpNovaMensagemOpen.value = true;
}

watch(isPopUpNovaMensagemOpen, (val) => {
  if (val && !isEditando.value) resetFormulario();
});

function abrirParaEditar(pacote) {
  if (!pacote) return;
  editingPacoteId.value = pacote.id_mensagem;
  messageName.value = pacote.nome_mensagem || '';

  const passosNormalizados = (pacote.mensagens_passos || [])
    .slice()
    .sort((a, b) => (a.ordem || 0) - (b.ordem || 0))
    .map((passo) => {
      const p = { tipo_passo: passo.tipo_passo, conteudo: normalizarTexto(passo.conteudo) };
      if (['video', 'imagem', 'documento', 'audio'].includes(passo.tipo_passo)) p.url = passo.url || '';
      if (passo.tipo_passo === 'enquete') {
        const opcoes = Array.isArray(passo.poll_opcoes) && passo.poll_opcoes.length ? passo.poll_opcoes : [''];
        p.poll_opcoes = opcoes.map(normalizarTexto);
      }
      return p;
    });

  passos.value = passosNormalizados.length ? passosNormalizados : [{ tipo_passo: 'texto', conteudo: '' }];
  isPopUpNovaMensagemOpen.value = true;
}

function fecharPopUp() {
  isPopUpNovaMensagemOpen.value = false;
  resetFormulario();
}

function adicionarPasso(tipo) {
  const novoPasso = { tipo_passo: tipo };
  if (tipo === 'texto') novoPasso.conteudo = '';
  if (['video', 'imagem'].includes(tipo)) { novoPasso.file = null; novoPasso.conteudo = ''; }
  if (['documento', 'audio'].includes(tipo)) novoPasso.file = null;
  if (tipo === 'enquete') { novoPasso.conteudo = ''; novoPasso.poll_opcoes = ['']; }
  passos.value.push(novoPasso);
}

function removerPasso(index) { passos.value.splice(index, 1); }
function adicionarOpcaoEnquete(passoIndex) {
  if (!passos.value[passoIndex].poll_opcoes) passos.value[passoIndex].poll_opcoes = [''];
  passos.value[passoIndex].poll_opcoes.push('');
}
function removerOpcaoEnquete(passoIndex, optionIndex) {
  if (passos.value[passoIndex].poll_opcoes.length > 1)
    passos.value[passoIndex].poll_opcoes.splice(optionIndex, 1);
}

// Upload para Supabase Storage via SDK
async function uploadIfNeeded(passo, pacoteId) {
  if (!passo.file) return;
  const ext = passo.file.name.split('.').pop();
  const fileName = `mensagens/${pacoteId || 'temp'}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
  const { error } = await supabase.storage
    .from('mensagens-midia')
    .upload(fileName, passo.file, { upsert: true });
  if (error) throw new Error('Erro no upload: ' + error.message);
  const { data: { publicUrl } } = supabase.storage.from('mensagens-midia').getPublicUrl(fileName);
  passo.url = publicUrl;
  delete passo.file;
}

async function submitMessage() {
  if (!messageName.value) { alert('Dê um nome para este pacote.'); return; }
  if (!passos.value || passos.value.length === 0) { alert('Adicione pelo menos um passo.'); return; }

  const passosProcessados = passos.value.map((passo, index) => {
    const p = { ...passo, ordem: index + 1 };
    return p;
  });

  try {
    for (const passo of passosProcessados) await uploadIfNeeded(passo, editingPacoteId.value || null);
    if (isEditando.value) {
      await atualizarPacoteMensagem(editingPacoteId.value, messageName.value, passosProcessados);
      alert('Pacote atualizado com sucesso!');
    } else {
      await criarPacoteDeMensagens(messageName.value, passosProcessados);
      alert('Pacote salvo com sucesso!');
    }
    fecharPopUp();
  } catch (error) {
    console.error('Erro ao salvar o pacote:', error);
    alert('Erro ao salvar: ' + error.message);
  }
}

export function usePopUpNovaMensagemNovo() {
  return {
    isPopUpNovaMensagemOpen,
    isEditando,
    messageName,
    passos,
    abrirParaCriar,
    abrirParaEditar,
    fecharPopUp,
    adicionarPasso,
    removerPasso,
    adicionarOpcaoEnquete,
    removerOpcaoEnquete,
    submitMessage,
  };
}
