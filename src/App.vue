<script setup>
import { onMounted, onUnmounted, computed } from 'vue';
import { useInstancias } from './composables/useInstancias';

const { instancias, iniciarPolling, pararPolling, instanciasDesconectadas } = useInstancias();
const desconectadas = computed(() => instanciasDesconectadas());

onMounted(() => iniciarPolling(30_000));
onUnmounted(() => pararPolling());
</script>

<template>
  <!-- Banner de alerta: instância desconectada -->
  <div
    v-if="desconectadas.length > 0"
    class="fixed top-0 left-0 right-0 z-[100] bg-red-600 text-white text-sm font-semibold flex items-center justify-center gap-2 px-4 py-2 shadow-lg"
  >
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-4 h-4 shrink-0">
      <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
    </svg>
    <span>
      {{ desconectadas.length === 1
        ? `Instância "${desconectadas[0].nome || desconectadas[0].instance_id}" está desconectada`
        : `${desconectadas.length} instâncias desconectadas: ${desconectadas.map(i => i.nome || i.instance_id).join(', ')}`
      }}
    </span>
  </div>

  <div :class="desconectadas.length > 0 ? 'pt-10' : ''">
    <router-view />
  </div>
</template>

