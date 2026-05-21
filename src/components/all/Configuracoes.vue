<script setup>
import { onMounted, ref } from 'vue';
import SideMenu from '../pages/SideMenu.vue';
import { useConfiguracoes } from '../../composables/useConfiguracoes';

const { config, isLoading, fetchConfig, salvarConfig } = useConfiguracoes();

const form = ref({
  dias_entre_grupos: 30,
  dias_duracao_grupo: 21,
  wapi_instance_id: '',
  horario_alerta: '08:00',
  wapi_token: '',
  delay_entre_envios: 5,
});

const salvando = ref(false);
const sucesso = ref(false);
const erro = ref('');

onMounted(async () => {
  await fetchConfig();
  if (config.value) {
    form.value = {
      dias_entre_grupos: config.value.dias_entre_grupos ?? 30,
      dias_duracao_grupo: config.value.dias_duracao_grupo ?? 21,
      wapi_instance_id: config.value.wapi_instance_id ?? '',
      horario_alerta: config.value.horario_alerta ?? '08:00',
      wapi_token: config.value.wapi_token ?? '',
      delay_entre_envios: config.value.delay_entre_envios ?? 5,
    };
  }
});

const salvar = async () => {
  salvando.value = true;
  sucesso.value = false;
  erro.value = '';
  const result = await salvarConfig(form.value);
  if (result.success) {
    sucesso.value = true;
    setTimeout(() => { sucesso.value = false; }, 3000);
  } else {
    erro.value = result.error?.message ?? 'Erro ao salvar.';
  }
  salvando.value = false;
};
</script>

<template>
  <div class="flex h-screen w-screen bg-gray-50">
    <SideMenu />
    <div class="flex-1 flex flex-col h-screen overflow-hidden">
      <div class="p-6 border-b border-gray-200 bg-white shrink-0">
        <h1 class="text-2xl font-bold text-gray-800">Configurações</h1>
        <p class="text-gray-500 text-sm mt-1">Parâmetros globais da plataforma</p>
      </div>

      <div class="flex-1 overflow-y-auto p-6">
        <div class="max-w-2xl bg-white rounded-xl border border-gray-200 p-6">
          <form @submit.prevent="salvar" class="space-y-6">

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Dias entre abertura de grupos</label>
              <input v-model.number="form.dias_entre_grupos" type="number" min="1" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
              <p class="text-xs text-gray-400 mt-1">Intervalo em dias entre o início de um grupo e o próximo previsto. Usado para alertas.</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Duração do grupo (dias)</label>
              <input v-model.number="form.dias_duracao_grupo" type="number" min="1" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
              <p class="text-xs text-gray-400 mt-1">Quantos dias dura cada grupo até ser encerrado automaticamente.</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">ID da Instância W-API padrão</label>
              <input v-model="form.wapi_instance_id" type="text" placeholder="ex: inst_xxxxxxxxxxx" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono text-sm" />
              <p class="text-xs text-gray-400 mt-1">Instance ID padrão usado ao criar novos grupos. Pode ser sobrescrito grupo a grupo.</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Horário do alerta de abertura</label>
              <input v-model="form.horario_alerta" type="time" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
              <p class="text-xs text-gray-400 mt-1">Horário em que o n8n dispara o alerta de nova abertura prevista.</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Delay entre envios (segundos)</label>
              <input v-model.number="form.delay_entre_envios" type="number" min="1" max="300" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none" />
              <p class="text-xs text-gray-400 mt-1">Tempo de espera entre cada mensagem enviada no disparo diário (entre passos e entre grupos).</p>
            </div>

            <div class="border-t border-gray-100 pt-4">
              <label class="block text-sm font-medium text-gray-700 mb-1">Token W-API</label>
              <input v-model="form.wapi_token" type="password" placeholder="Seu token de autenticação W-API" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono text-sm" />
              <p class="text-xs text-gray-400 mt-1">Token Bearer do W-API. Salvo com segurança no banco de dados — nunca exposto ao navegador.</p>
            </div>

            <div v-if="sucesso" class="bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-green-700 text-sm">
              Configurações salvas com sucesso!
            </div>
            <div v-if="erro" class="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-red-700 text-sm">
              {{ erro }}
            </div>

            <button type="submit" :disabled="salvando" class="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-60">
              {{ salvando ? 'Salvando...' : 'Salvar Configurações' }}
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>
