// composables/useWhatsapp.js
// Gerenciamento de grupos via W-API (chamadas através do n8n)
import { api } from './useApi';

export function useWhatsapp() {

  // Cria grupo. Retorna { success, group_id, invite_link }
  async function criarGrupoWhatsapp({ id_grupo, instanceId, nome_grupo, participantes, admins = [], profilePictureUrl = '' }) {
    return api.post('whatsapp/criar-grupo', { id_grupo, instanceId, nome_grupo, participantes, admins, profilePictureUrl });
  }

  // Atualiza foto do grupo. foto_url pode ser URL pública ou base64
  async function atualizarFotoPerfil({ id_grupo, instanceId, whatsapp_group_id, foto_url }) {
    return api.post('whatsapp/foto-perfil', { id_grupo, instanceId, whatsapp_group_id, foto_url });
  }

  async function adicionarParticipantes({ id_grupo, instanceId, whatsapp_group_id, participantes }) {
    return api.post('whatsapp/adicionar-participantes', { id_grupo, instanceId, whatsapp_group_id, participantes });
  }

  async function removerParticipante({ id_grupo, instanceId, whatsapp_group_id, telefone }) {
    return api.post('whatsapp/remover-participante', { id_grupo, instanceId, whatsapp_group_id, telefone });
  }

  // Adiciona como participante E promove a admin (2 passos no n8n)
  async function promoverAdmin({ instanceId, whatsapp_group_id, phones }) {
    return api.post('whatsapp/promover-admin', { instanceId, whatsapp_group_id, phones });
  }

  // Remove permissão de admin (mantém no grupo)
  async function despromoverAdmin({ instanceId, whatsapp_group_id, phones }) {
    return api.post('whatsapp/despromover-admin', { instanceId, whatsapp_group_id, phones });
  }

  // Busca o link de convite salvo no banco
  async function buscarLinkGrupo(id_grupo) {
    return api.get(`whatsapp/link-grupo?id_grupo=${id_grupo}`);
  }

  // Retorna { total, total_admins, total_membros, admins, membros } via W-API
  async function buscarParticipantesStats({ instanceId, groupId }) {
    return api.get(`whatsapp/participantes-stats?instanceId=${encodeURIComponent(instanceId)}&groupId=${encodeURIComponent(groupId)}`);
  }

  // Sincroniza participantes do W-API para o banco de dados
  async function sincronizarParticipantes({ id_grupo, instanceId, groupId }) {
    return api.post('whatsapp/sincronizar-participantes', { id_grupo, instanceId, groupId });
  }

  // Atualiza um webhook da instância. tipo: connected|disconnected|delivery|received|message-status|chat-presence
  async function atualizarWebhook({ instanceId, tipo, url }) {
    return api.put('whatsapp/webhook', { instanceId, tipo, url });
  }

  return {
    criarGrupoWhatsapp,
    atualizarFotoPerfil,
    adicionarParticipantes,
    removerParticipante,
    promoverAdmin,
    despromoverAdmin,
    buscarLinkGrupo,
    buscarParticipantesStats,
    sincronizarParticipantes,
    atualizarWebhook,
  };
}
