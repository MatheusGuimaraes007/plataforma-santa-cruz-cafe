<script setup>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import SideMenu from './SideMenu.vue';
import { useGrupos } from '../../composables/useGrupos';
import { useWhatsapp } from '../../composables/useWhatsapp';
import { useConfiguracoes } from '../../composables/useConfiguracoes';
import { useInstancias } from '../../composables/useInstancias';
import { supabase } from '../../composables/useSupabase';

const router = useRouter();
const { criarGrupo } = useGrupos();
const { criarGrupoWhatsapp, atualizarFotoPerfil } = useWhatsapp();
const { config, fetchConfig } = useConfiguracoes();
const { instancias, fetchInstancias } = useInstancias();

const instanciasConectadas = computed(() => instancias.value.filter(i => i.status === 'conectado'));

onMounted(async () => {
  await Promise.all([fetchConfig(), fetchInstancias()]);
  preencherDefaults();
});

const salvando = ref(false);
const erro = ref('');
const sucesso = ref('');
const inviteLink = ref('');

// Upload de foto para Supabase Storage
const fotoFile = ref(null);
const fotoPreview = ref('');
const uploadandoFoto = ref(false);

const onFotoChange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  fotoFile.value = file;
  fotoPreview.value = URL.createObjectURL(file);
};

const uploadFoto = async () => {
  if (!fotoFile.value) return form.value.foto_perfil_url || '';
  uploadandoFoto.value = true;
  try {
    const ext = fotoFile.value.name.split('.').pop();
    const filename = `grupo-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from('fotos-grupos')
      .upload(filename, fotoFile.value, { upsert: true });
    if (error) throw new Error('Erro no upload: ' + error.message);
    const { data: { publicUrl } } = supabase.storage.from('fotos-grupos').getPublicUrl(filename);
    return publicUrl;
  } finally {
    uploadandoFoto.value = false;
  }
};

const form = ref({
  nome_grupo: '',
  descricao: '',
  data_inicio: '',
  dias_duracao: 21,
  wapi_instance_id: '',
  participantes: '',  // números separados por vírgula ou linha
  admins: '',         // números que serão promovidos a admin no grupo
  foto_perfil_url: '',
  criar_no_whatsapp: false,
});

// Ao buscar config, preenche instância padrão e duração
const preencherDefaults = () => {
  if (!config.value) return;
  if (!form.value.wapi_instance_id && config.value.wapi_instance_id) {
    form.value.wapi_instance_id = config.value.wapi_instance_id;
  }
  if (config.value.dias_duracao_grupo) {
    form.value.dias_duracao = config.value.dias_duracao_grupo;
  }
};

const parseTelefones = (raw) =>
  raw
    .split(/[\n,;]/)
    .map(t => t.trim().replace(/\D/g, ''))
    .filter(t => t.length >= 10);

const salvar = async () => {
  if (!form.value.nome_grupo.trim()) {
    erro.value = 'Informe o nome do grupo.';
    return;
  }
  if (!form.value.wapi_instance_id) {
    erro.value = 'Selecione uma instância W-API (número conectado).';
    return;
  }

  salvando.value = true;
  erro.value = '';
  sucesso.value = '';

  try {
    const dataFim = form.value.data_inicio
      ? (() => {
          const d = new Date(form.value.data_inicio);
          d.setDate(d.getDate() + form.value.dias_duracao);
          return d.toISOString().split('T')[0];
        })()
      : null;

    const result = await criarGrupo({
      nome_grupo: form.value.nome_grupo.trim(),
      descricao: form.value.descricao.trim() || null,
      data_inicio: form.value.data_inicio || null,
      data_fim: dataFim,
      wapi_instance_id: form.value.wapi_instance_id.trim() || null,
      status: form.value.data_inicio ? 'aguardando' : 'aguardando',
    });

    if (!result.success) throw new Error('Erro ao criar grupo no banco.');

    const novoGrupo = result.data;

    // Criar no WhatsApp via W-API se solicitado
    if (form.value.criar_no_whatsapp && form.value.wapi_instance_id) {
      // Upload da foto para Supabase Storage (se arquivo selecionado)
      const fotoUrl = await uploadFoto();

      const participantes = parseTelefones(form.value.participantes);
      const admins = parseTelefones(form.value.admins);
      const wapiRes = await criarGrupoWhatsapp({
        id_grupo: novoGrupo.id_grupo,
        instanceId: form.value.wapi_instance_id,
        nome_grupo: form.value.nome_grupo.trim(),
        participantes,
        admins,
        profilePictureUrl: fotoUrl,
      });

      if (wapiRes?.invite_link) {
        inviteLink.value = wapiRes.invite_link;
      }
    }

    sucesso.value = 'Grupo criado com sucesso!';
    if (!inviteLink.value) setTimeout(() => router.push('/grupos'), 2000);
  } catch (e) {
    erro.value = e.message ?? 'Erro inesperado.';
  } finally {
    salvando.value = false;
  }
};
</script>

<template>
  <div class="flex h-screen w-screen bg-gray-50">
    <SideMenu />
    <div class="flex-1 flex flex-col h-screen overflow-hidden">
      <div class="p-6 border-b border-gray-200 bg-white shrink-0">
        <h1 class="text-2xl font-bold text-gray-800">Criar Grupo</h1>
        <p class="text-gray-500 text-sm mt-1">Cadastre um novo grupo de WhatsApp na plataforma</p>
      </div>

      <div class="flex-1 overflow-y-auto p-6">
        <form @submit.prevent="salvar" class="max-w-2xl space-y-6">

          <!-- Informações básicas -->
          <div class="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
            <h2 class="font-semibold text-gray-700 text-sm uppercase tracking-wide">Informações do grupo</h2>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Nome do grupo *</label>
              <input v-model="form.nome_grupo" type="text" placeholder="Ex: Grupo Turma Maio 2026" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm" required />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
              <textarea v-model="form.descricao" rows="2" placeholder="Descrição opcional..." class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm resize-none" />
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Data de início</label>
                <input v-model="form.data_inicio" type="date" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Duração (dias)</label>
                <input v-model.number="form.dias_duracao" type="number" min="1" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm" />
              </div>
            </div>
          </div>

          <!-- W-API -->
          <div class="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
            <h2 class="font-semibold text-gray-700 text-sm uppercase tracking-wide">WhatsApp (W-API)</h2>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Número do WhatsApp *</label>
              <select v-model="form.wapi_instance_id" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm bg-white">
                <option value="">Selecione um número conectado...</option>
                <option v-for="inst in instanciasConectadas" :key="inst.instance_id" :value="inst.instance_id">
                  {{ inst.nome }}{{ inst.numero_telefone ? ` (${inst.numero_telefone})` : '' }}
                </option>
              </select>
              <p v-if="instanciasConectadas.length === 0" class="text-xs text-amber-600 mt-1">
                Nenhum número conectado.
                <router-link to="/numeros" class="underline font-medium">Conecte um número</router-link>
                antes de criar o grupo.
              </p>
            </div>

            <div class="flex items-center gap-3">
              <input id="criar-wapi" v-model="form.criar_no_whatsapp" type="checkbox" class="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
              <label for="criar-wapi" class="text-sm text-gray-700">Criar grupo agora no WhatsApp via W-API</label>
            </div>

            <template v-if="form.criar_no_whatsapp">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Participantes (números)</label>
                <textarea v-model="form.participantes" rows="4" placeholder="5511999999999&#10;5511888888888&#10;..." class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm font-mono resize-none" />
                <p class="text-xs text-gray-400 mt-1">Um por linha, ou separados por vírgula. Formato: DDI + DDD + número (sem espaços).</p>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Admins do grupo (números)</label>
                <textarea v-model="form.admins" rows="2" placeholder="5511999999999&#10;5511888888888" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm font-mono resize-none" />
                <p class="text-xs text-gray-400 mt-1">Números que serão promovidos a administrador. Um por linha ou separados por vírgula.</p>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Foto de perfil do grupo</label>
                <div class="flex items-start gap-3">
                  <img v-if="fotoPreview" :src="fotoPreview" class="w-16 h-16 rounded-full object-cover border border-gray-200" />
                  <div v-else class="w-16 h-16 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-400 text-xs">Sem foto</div>
                  <div class="flex-1">
                    <label class="cursor-pointer inline-flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                      {{ fotoFile ? fotoFile.name : 'Selecionar imagem' }}
                      <input type="file" accept="image/*" class="hidden" @change="onFotoChange" />
                    </label>
                    <p class="text-xs text-gray-400 mt-1">Será enviada ao Supabase Storage e usada como foto do grupo.</p>
                  </div>
                </div>
              </div>

              <div class="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-blue-700 text-xs">
                ℹ️ <strong>Admins padrão</strong>: os números cadastrados em <router-link to="/admins-padrao" class="underline">Admins Padrão</router-link> são promovidos automaticamente a admin em todos os grupos criados.
              </div>
            </template>
          </div>

          <div v-if="erro" class="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-700 text-sm">{{ erro }}</div>

          <div v-if="sucesso" class="bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-green-700 text-sm space-y-2">
            <p>{{ sucesso }}</p>
            <div v-if="inviteLink" class="flex items-center gap-2 bg-white border border-green-200 rounded-lg px-3 py-2">
              <svg class="w-4 h-4 text-green-600 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
              <a :href="inviteLink" target="_blank" class="text-green-700 text-xs font-mono truncate hover:underline">{{ inviteLink }}</a>
              <button @click="navigator.clipboard.writeText(inviteLink)" class="text-xs text-green-600 hover:text-green-800 shrink-0 font-medium">Copiar</button>
            </div>
            <button v-if="inviteLink" @click="router.push('/grupos')" class="text-xs text-green-700 underline">Ir para Grupos &rarr;</button>
          </div>

          <div class="flex gap-3">
            <button type="button" @click="router.push('/grupos')" class="flex-1 py-2.5 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50">Cancelar</button>
            <button type="submit" :disabled="salvando" class="flex-1 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60">
              {{ salvando ? 'Criando...' : 'Criar Grupo' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
