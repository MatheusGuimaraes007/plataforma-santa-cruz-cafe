<script setup>
import { ref } from 'vue'
import SideMenu from './SideMenu.vue'

const aberta = ref(null)

const toggle = (id) => {
  aberta.value = aberta.value === id ? null : id
}

const secoes = [
  {
    id: 'visao-geral',
    titulo: 'Visão Geral da Plataforma',
    icone: 'M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z',
    cor: 'indigo',
    passos: [
      {
        titulo: 'O que é esta plataforma?',
        descricao: 'A Plataforma Santa Cruz Café automatiza o envio de mensagens nos grupos de WhatsApp do programa de desafios. Em vez de enviar manualmente todos os dias, você cadastra as mensagens uma vez e o sistema dispara no horário certo para cada grupo.',
      },
      {
        titulo: 'Como funciona o fluxo completo?',
        descricao: 'O fluxo segue esta ordem:',
        lista: [
          '1. Você conecta os números de WhatsApp (instâncias W-API)',
          '2. Cadastra as mensagens do desafio na Biblioteca de Mensagens',
          '3. Cria um Cronograma vinculando cada mensagem a um dia e horário',
          '4. Cria os Grupos de WhatsApp — cada grupo tem um dia atual de desafio',
          '5. A plataforma dispara automaticamente a mensagem do dia certo para cada grupo',
          '6. O grupo avança de dia automaticamente à meia-noite',
        ],
      },
      {
        titulo: 'Tecnologias utilizadas',
        descricao: 'Frontend em Vue 3, automações no n8n, banco de dados Supabase e envio via W-API (API oficial de WhatsApp Business).',
      },
    ],
  },
  {
    id: 'instancias',
    titulo: 'Passo 1 — Configurar Números de WhatsApp',
    icone: 'M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z',
    cor: 'emerald',
    menu: 'WhatsApp → Números',
    passos: [
      {
        titulo: 'O que são as instâncias?',
        descricao: 'Cada "instância" representa um número de WhatsApp conectado à W-API. É por esse número que as mensagens serão enviadas para os grupos.',
      },
      {
        titulo: 'Como cadastrar um número?',
        lista: [
          'No menu lateral, clique em WhatsApp → Números',
          'Clique em "Adicionar Número"',
          'Preencha o nome, o Instance ID e o Token (fornecidos pela W-API ao criar a instância)',
          'Salve — o status aparecerá como "Conectado" quando o WhatsApp estiver ativo',
        ],
      },
      {
        titulo: 'Status da instância',
        descricao: 'O status é atualizado automaticamente via webhook da W-API:',
        lista: [
          'Verde (Conectado) — número ativo, mensagens serão enviadas normalmente',
          'Vermelho (Desconectado) — número offline, nenhuma mensagem será enviada. Um aviso vermelho aparece no topo da plataforma',
        ],
      },
      {
        titulo: 'Como obter o Instance ID e Token?',
        descricao: 'Acesse o painel da W-API (app.w-api.app), crie uma instância, escaneie o QR Code com o WhatsApp e copie o Instance ID e o Token Bearer gerado.',
      },
      {
        titulo: 'Configurar webhooks (obrigatório)',
        descricao: 'Para que o status seja atualizado automaticamente, configure os webhooks no painel da W-API:',
        lista: [
          'Evento "connected" e "disconnected" → URL: {N8N_URL}/webhook/wapi-evento/instancia',
          'Evento "received" → URL: {N8N_URL}/webhook/wapi-evento/participante',
          'Ou use a tela WhatsApp → Números → aba "Webhooks" para configurar automaticamente',
        ],
      },
    ],
  },
  {
    id: 'mensagens',
    titulo: 'Passo 2 — Criar Mensagens (Biblioteca)',
    icone: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z',
    cor: 'violet',
    menu: 'Conteúdo → Mensagens',
    passos: [
      {
        titulo: 'O que é uma mensagem?',
        descricao: 'Uma "mensagem" é um conjunto de passos enviados em sequência para o grupo. Por exemplo, a mensagem do Dia 1 pode ter 3 passos: um texto de boas-vindas, uma imagem motivacional e um áudio do instrutor.',
      },
      {
        titulo: 'Como criar uma mensagem?',
        lista: [
          'Vá em Conteúdo → Mensagens',
          'Clique em "Nova Mensagem"',
          'Dê um nome (ex: "Dia 01 — Boas Vindas")',
          'Adicione os passos clicando em "Adicionar Passo"',
        ],
      },
      {
        titulo: 'Tipos de passo disponíveis',
        lista: [
          'Texto — mensagem escrita simples. Suporta *negrito*, _itálico_ e emojis',
          'Imagem — envie uma URL de imagem ou cole um link direto (PNG, JPEG, JPG)',
          'Áudio — envie uma URL de áudio (MP3 ou OGG). Aparece como mensagem de voz no WhatsApp',
          'Vídeo — envie uma URL de vídeo (MP4)',
        ],
      },
      {
        titulo: 'Ordem dos passos',
        descricao: 'Os passos são enviados na ordem definida (coluna "Ordem"). Você pode reordenar arrastando ou editando o número. O sistema garante que cada passo chegue antes do próximo.',
      },
      {
        titulo: 'Editar ou excluir mensagens',
        descricao: 'Clique no ícone de edição ao lado de uma mensagem para alterar seus passos. Para excluir, use o ícone de lixeira — atenção: se a mensagem estiver vinculada a um cronograma ativo, o disparo parará.',
      },
    ],
  },
  {
    id: 'cronograma',
    titulo: 'Passo 3 — Montar o Cronograma',
    icone: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
    cor: 'amber',
    menu: 'Conteúdo → Cronograma',
    passos: [
      {
        titulo: 'O que é o cronograma?',
        descricao: 'O cronograma define QUANDO cada mensagem é enviada. Cada linha do cronograma associa uma mensagem a um dia do desafio e a um horário de envio.',
      },
      {
        titulo: 'Exemplo prático',
        descricao: 'Se o cronograma tem:',
        lista: [
          'Dia 1 | 07:00 → Mensagem "Boas Vindas"',
          'Dia 1 | 12:00 → Mensagem "Lembrete do Almoço"',
          'Dia 2 | 07:00 → Mensagem "Dia 2 — Hidratação"',
        ],
        rodape: 'Todos os grupos que estiverem no Dia 1 receberão a mensagem de boas-vindas às 7h e o lembrete ao meio-dia.',
      },
      {
        titulo: 'Como adicionar um item ao cronograma?',
        lista: [
          'Vá em Conteúdo → Cronograma',
          'Clique em "Adicionar Agendamento"',
          'Selecione o dia do desafio (número inteiro, ex: 1, 2, 3...)',
          'Selecione a hora de envio',
          'Selecione qual mensagem será enviada',
          'Salve — o agendamento fica ativo automaticamente',
        ],
      },
      {
        titulo: 'Como ativar/desativar um agendamento?',
        descricao: 'Cada linha do cronograma tem um toggle de ativo/inativo. Desative para pausar o envio daquela mensagem sem excluir o registro.',
      },
      {
        titulo: 'Atenção ao fuso horário',
        descricao: 'Todos os horários são no fuso de Brasília (America/Sao_Paulo). A plataforma converte automaticamente.',
      },
    ],
  },
  {
    id: 'grupos',
    titulo: 'Passo 4 — Criar e Gerenciar Grupos',
    icone: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z',
    cor: 'sky',
    menu: 'Grupos → Ver Grupos / Criar Grupo',
    passos: [
      {
        titulo: 'O que é um grupo?',
        descricao: 'Um grupo representa um grupo de WhatsApp em andamento no desafio. Cada grupo tem um "dia atual" que avança automaticamente à meia-noite e determina quais mensagens do cronograma serão enviadas.',
      },
      {
        titulo: 'Como criar um grupo?',
        lista: [
          'Vá em Grupos → Criar Grupo',
          'Preencha o nome do grupo',
          'Informe o ID do grupo no WhatsApp (formato: 1234567890@g.us — veja na tela do grupo no WhatsApp Web ou via W-API)',
          'Selecione a instância (número de WhatsApp) que irá enviar as mensagens',
          'Defina a data de início e a duração do desafio (número de dias)',
          'Clique em "Criar Grupo"',
        ],
      },
      {
        titulo: 'Onde encontrar o ID do grupo no WhatsApp?',
        lista: [
          'Abra o WhatsApp Web, entre no grupo',
          'O ID aparece na URL ou pode ser obtido via API da W-API (endpoint de grupos)',
          'O formato é sempre: números@g.us',
        ],
      },
      {
        titulo: 'Card do grupo — informações exibidas',
        lista: [
          'Nome do grupo e número de WhatsApp conectado',
          'Dia atual do desafio (ex: "Dia 3 de 30")',
          'Barra de progresso do desafio',
          'Data de início e data prevista de encerramento',
          'Status: Em Andamento, Encerrado ou Pendente',
        ],
      },
      {
        titulo: 'Configurações do grupo (após criar)',
        descricao: 'Clique no ícone de configurações no card do grupo para acessar:',
        lista: [
          'Aba Participantes — lista quem está no grupo e quantos completaram o desafio',
          'Aba Webhooks — configura automaticamente os webhooks da W-API para este grupo',
        ],
      },
      {
        titulo: 'Encerrar um grupo',
        descricao: 'Para encerrar, acesse o card do grupo e clique em "Encerrar". O grupo muda para status "Encerrado" e para de receber mensagens automáticas. O registro é mantido para histórico.',
      },
    ],
  },
  {
    id: 'disparo',
    titulo: 'Passo 5 — Disparo Automático de Mensagens',
    icone: 'M12 19l9 2-9-18-9 18 9-2zm0 0v-8',
    cor: 'rose',
    passos: [
      {
        titulo: 'Como o disparo acontece?',
        descricao: 'A cada minuto, o sistema verifica se existe alguma mensagem do cronograma que precisa ser enviada agora. A verificação considera:',
        lista: [
          'O grupo está com status "Em Andamento"',
          'O grupo tem um whatsapp_group_id cadastrado',
          'O dia_atual do grupo bate com o dia_do_desafio do cronograma',
          'O horário atual (fuso Brasília) bate com o hora_envio do cronograma',
          'A mensagem ainda não foi enviada hoje para este grupo (sem duplicatas)',
        ],
      },
      {
        titulo: 'O que acontece após o envio?',
        lista: [
          'A mensagem é enviada via W-API para o grupo do WhatsApp',
          'O sistema registra o envio na tabela envios_log com status "enviado"',
          'O messageId retornado pela W-API é salvo para rastreamento',
        ],
      },
      {
        titulo: 'Avanço de dia',
        descricao: 'Todo dia à meia-noite (horário de Brasília), o sistema incrementa o dia_atual de todos os grupos em andamento. Assim, no dia seguinte as mensagens do próximo dia já estão prontas para disparar.',
      },
      {
        titulo: 'O que fazer se uma mensagem não foi enviada?',
        lista: [
          'Verifique se a instância está Conectada (menu Números)',
          'Verifique se o grupo tem whatsapp_group_id preenchido',
          'Verifique se o cronograma tem um item para o dia e hora corretos (Conteúdo → Cronograma)',
          'Verifique o histórico de envios no banco de dados (tabela envios_log)',
        ],
      },
    ],
  },
  {
    id: 'participantes',
    titulo: 'Passo 6 — Acompanhar Participantes',
    icone: 'M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0Zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0Z',
    cor: 'teal',
    menu: 'Grupos → Participantes',
    passos: [
      {
        titulo: 'Como ver os participantes?',
        lista: [
          'Opção 1: Vá em Grupos → Participantes para ver todos os participantes de todos os grupos',
          'Opção 2: No card do grupo, clique em Configurações → aba Participantes para ver só aquele grupo',
        ],
      },
      {
        titulo: 'Como sincronizar participantes?',
        descricao: 'A sincronização busca automaticamente a lista de membros do grupo no WhatsApp via W-API. Para sincronizar:',
        lista: [
          'Acesse o card do grupo → Configurações → Participantes',
          'Clique em "Sincronizar Participantes"',
          'A lista é atualizada com nome e número de cada membro',
        ],
      },
      {
        titulo: 'Informações exibidas por participante',
        lista: [
          'Nome e número de WhatsApp',
          'Data de entrada no grupo',
          'Status (ativo, saiu)',
        ],
      },
    ],
  },
  {
    id: 'dashboard',
    titulo: 'Dashboard e Indicadores',
    icone: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    cor: 'slate',
    menu: 'Dashboard',
    passos: [
      {
        titulo: 'O que mostra o Dashboard?',
        lista: [
          'Total de grupos ativos',
          'Total de participantes inscritos',
          'Mensagens enviadas nos últimos 7 dias',
          'Grupos por status (em andamento, encerrados)',
          'Próximas mensagens a serem disparadas',
        ],
      },
      {
        titulo: 'Status das instâncias no topo',
        descricao: 'Se algum número de WhatsApp estiver desconectado, um banner vermelho aparece no topo de todas as telas com o nome da instância offline. Isso indica que mensagens não serão enviadas por aquela instância até que seja reconectada.',
      },
    ],
  },
  {
    id: 'admin',
    titulo: 'Administração — Usuários e Configurações',
    icone: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
    cor: 'gray',
    passos: [
      {
        titulo: 'Gerenciar Usuários (Super Admin)',
        descricao: 'Acessível em Administração → Usuários (somente Super Admin). Permite cadastrar novos usuários que terão acesso à plataforma e definir o nível de permissão deles.',
        lista: [
          'Admin — acesso completo à plataforma',
          'Super Admin — acesso completo + gerenciamento de usuários',
        ],
      },
      {
        titulo: 'Configurações',
        descricao: 'Em Administração → Configurações você pode alterar informações da sua conta, como nome e senha.',
      },
      {
        titulo: 'Admins Padrão de Grupos',
        descricao: 'Em WhatsApp → Admins Padrão você cadastra os números que são automaticamente adicionados como administradores em todos os grupos novos criados via W-API.',
      },
    ],
  },
]

const corClasses = {
  indigo:  { bg: 'bg-indigo-50',  border: 'border-indigo-200', icon: 'text-indigo-600',  badge: 'bg-indigo-100 text-indigo-700',  dot: 'bg-indigo-500'  },
  emerald: { bg: 'bg-emerald-50', border: 'border-emerald-200',icon: 'text-emerald-600', badge: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  violet:  { bg: 'bg-violet-50',  border: 'border-violet-200', icon: 'text-violet-600',  badge: 'bg-violet-100 text-violet-700',  dot: 'bg-violet-500'  },
  amber:   { bg: 'bg-amber-50',   border: 'border-amber-200',  icon: 'text-amber-600',   badge: 'bg-amber-100 text-amber-700',    dot: 'bg-amber-500'   },
  sky:     { bg: 'bg-sky-50',     border: 'border-sky-200',    icon: 'text-sky-600',     badge: 'bg-sky-100 text-sky-700',        dot: 'bg-sky-500'     },
  rose:    { bg: 'bg-rose-50',    border: 'border-rose-200',   icon: 'text-rose-600',    badge: 'bg-rose-100 text-rose-700',      dot: 'bg-rose-500'    },
  teal:    { bg: 'bg-teal-50',    border: 'border-teal-200',   icon: 'text-teal-600',    badge: 'bg-teal-100 text-teal-700',      dot: 'bg-teal-500'    },
  slate:   { bg: 'bg-slate-50',   border: 'border-slate-200',  icon: 'text-slate-600',   badge: 'bg-slate-100 text-slate-700',    dot: 'bg-slate-500'   },
  gray:    { bg: 'bg-gray-50',    border: 'border-gray-200',   icon: 'text-gray-600',    badge: 'bg-gray-100 text-gray-700',      dot: 'bg-gray-500'    },
}
</script>

<template>
  <div class="flex h-screen w-screen bg-gray-50">
    <SideMenu />
    <div class="flex-1 flex flex-col h-screen overflow-hidden">

      <!-- Header -->
      <div class="px-6 py-5 border-b border-gray-200 bg-white shrink-0">
        <h1 class="text-2xl font-bold text-gray-800">Como Usar</h1>
        <p class="text-gray-500 text-sm mt-1">Guia completo da Plataforma Santa Cruz Café</p>
      </div>

      <div class="flex-1 overflow-y-auto p-6">
        <div class="max-w-3xl mx-auto">

          <!-- Barra de fluxo rápido -->
          <div class="flex items-center gap-1 flex-wrap mb-6">
            <template v-for="(label, idx) in ['Números', 'Mensagens', 'Cronograma', 'Grupos', 'Disparo', 'Acompanhar']" :key="idx">
              <div class="flex items-center gap-1">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                  <span class="w-4 h-4 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0">{{ idx + 1 }}</span>
                  {{ label }}
                </span>
                <svg v-if="idx < 5" class="w-3 h-3 text-gray-300 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </template>
          </div>

          <!-- Acordeão de seções -->
          <div class="space-y-3">
            <div
              v-for="secao in secoes"
              :key="secao.id"
              class="border rounded-xl overflow-hidden transition-all duration-200"
              :class="aberta === secao.id ? corClasses[secao.cor].border : 'border-gray-200'"
            >
              <!-- Cabeçalho da seção -->
              <button
                @click="toggle(secao.id)"
                class="w-full flex items-center gap-4 px-5 py-4 text-left transition-colors cursor-pointer"
                :class="aberta === secao.id ? corClasses[secao.cor].bg : 'bg-white hover:bg-gray-50'"
              >
                <div
                  class="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                  :class="aberta === secao.id ? corClasses[secao.cor].bg + ' ' + corClasses[secao.cor].border + ' border' : 'bg-gray-100'"
                >
                  <svg
                    class="w-5 h-5"
                    :class="aberta === secao.id ? corClasses[secao.cor].icon : 'text-gray-500'"
                    fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" :d="secao.icone" />
                  </svg>
                </div>

                <div class="flex-1 min-w-0">
                  <p class="text-sm font-semibold text-gray-900 leading-tight">{{ secao.titulo }}</p>
                  <p v-if="secao.menu" class="text-xs text-gray-400 mt-0.5">
                    Menu: <span :class="corClasses[secao.cor].icon" class="font-medium">{{ secao.menu }}</span>
                  </p>
                </div>

                <svg
                  class="w-4 h-4 shrink-0 text-gray-400 transition-transform duration-200"
                  :class="aberta === secao.id ? 'rotate-180' : ''"
                  fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              <!-- Conteúdo expandido -->
              <div v-show="aberta === secao.id" class="bg-white border-t border-gray-100">
                <div class="px-5 py-5 space-y-5">
                  <div
                    v-for="(passo, pi) in secao.passos"
                    :key="pi"
                    class="flex gap-4"
                  >
                    <!-- Dot indicador -->
                    <div class="flex flex-col items-center shrink-0 pt-0.5">
                      <div class="w-2 h-2 rounded-full mt-1.5 shrink-0" :class="corClasses[secao.cor].dot" />
                      <div v-if="pi < secao.passos.length - 1" class="w-px flex-1 bg-gray-200 mt-1.5" />
                    </div>

                    <!-- Texto -->
                    <div class="pb-4 min-w-0 flex-1">
                      <p class="text-sm font-semibold text-gray-800 mb-1">{{ passo.titulo }}</p>
                      <p v-if="passo.descricao" class="text-sm text-gray-600 leading-relaxed mb-2">{{ passo.descricao }}</p>
                      <ul v-if="passo.lista" class="space-y-1.5">
                        <li
                          v-for="(item, li) in passo.lista"
                          :key="li"
                          class="flex items-start gap-2 text-sm text-gray-600"
                        >
                          <svg class="w-3.5 h-3.5 shrink-0 mt-0.5" :class="corClasses[secao.cor].icon" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                          </svg>
                          <span>{{ item }}</span>
                        </li>
                      </ul>
                      <p v-if="passo.rodape" class="text-xs text-gray-400 mt-2 italic">{{ passo.rodape }}</p>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>

          <!-- Footer de ajuda -->
          <div class="mt-6 rounded-xl bg-indigo-50 border border-indigo-100 p-5 flex gap-4 items-start">
            <svg class="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p class="text-sm font-semibold text-indigo-800 mb-1">Precisa de ajuda?</p>
              <p class="text-sm text-indigo-700">Se algo não funcionar, verifique primeiro se a instância WhatsApp está <strong>Conectada</strong> (banner no topo), se o grupo tem o <strong>ID do WhatsApp</strong> preenchido e se o cronograma tem itens para o dia atual do grupo.</p>
            </div>
          </div>

        </div>
      </div>

    </div>
  </div>
</template>
