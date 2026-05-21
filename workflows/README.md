# n8n Workflows — Plataforma Santa Cruz Café

Esta pasta contém todos os workflows do n8n que formam o backend da plataforma.

## Como importar

1. Acesse o painel do seu n8n
2. Clique em **Workflows → Import**
3. Importe cada arquivo `.json` na ordem numérica

---

## Lista de Workflows

| Arquivo | Descrição |
|---------|-----------|
| `01_auth_login.json` | Login por email + token. `POST /auth/login` |
| `02_usuarios_crud.json` | CRUD de usuários para super-admin |
| `03_grupos_crud.json` | CRUD completo de grupos |
| `04_disparo_diario_mensagens.json` | **Principal** — dispara mensagens todo minuto conforme cronograma |
| `05_avanco_diario_grupos.json` | Meia-noite: incrementa `dia_atual`, encerra grupos vencidos, recalcula próxima abertura |
| `06_wapi_gerenciar_grupos.json` | Criar grupo, trocar foto, adicionar/remover participantes via W-API |
| `07_dashboard_stats.json` | Estatísticas para o dashboard. `GET /dashboard` |
| `08_alerta_proxima_abertura.json` | Alerta diário às 08h quando próxima abertura está próxima |
| `09_mensagens_cronograma_crud.json` | CRUD de biblioteca de mensagens e cronograma |
| `10_configuracoes.json` | Leitura e atualização das configurações globais |

---

## Configuração necessária no n8n

### 1. Credencial Postgres (Supabase)

Vá em **Credentials → New → PostgreSQL**:

```
Host:     db.XXXXXXXX.supabase.co
Port:     5432
Database: postgres
User:     postgres
Password: SUA_SENHA
SSL:      Required
```

Nomeie como **"Supabase Postgres"** (exatamente assim, pois os workflows referenciam por esse nome).

### 2. Variável de Ambiente

Vá em **Settings → Variables → New**:

| Nome | Valor |
|------|-------|
| `WAPI_TOKEN` | Token Bearer da sua conta W-API |
| `N8N_WEBHOOK_ALERTA_URL` | URL interna ou externa para receber alertas |

### 3. Timezone do servidor n8n

Configure o timezone para `America/Sao_Paulo` (ou o fuso do seu servidor) em:
`Settings → General → Timezone`

Isso garante que os crons de disparos e alertas funcionem no horário correto.

---

## Fluxo de operação

```
Todo minuto:
  Workflow 04 → verifica cronograma × dia_atual dos grupos em_andamento
              → envia mensagens via W-API
              → registra em envios_log

Meia-noite:
  Workflow 05 → incrementa dia_atual de todos os grupos em_andamento
              → encerra grupos com data_fim < hoje
              → recalcula próxima_abertura

08h diária:
  Workflow 08 → verifica se próxima abertura é em ≤ 3 dias
              → envia alerta via webhook configurável
```

---

## Endpoints da API

Todos os webhooks são acessíveis em: `{VITE_N8N_BASE_URL}/{path}`

| Método | Path | Descrição |
|--------|------|-----------|
| POST | `auth/login` | Login |
| GET | `usuarios` | Listar usuários |
| POST | `usuarios` | Criar usuário |
| PUT | `usuarios/:id` | Atualizar usuário |
| GET | `grupos` | Listar grupos |
| POST | `grupos` | Criar grupo |
| PUT | `grupos/:id` | Atualizar grupo |
| DELETE | `grupos/:id` | Encerrar grupo |
| GET | `dashboard` | Estatísticas do dashboard |
| GET | `mensagens` | Listar mensagens |
| POST | `mensagens` | Criar mensagem com passos |
| DELETE | `mensagens/:id` | Deletar mensagem |
| GET | `cronograma` | Listar cronograma |
| POST | `cronograma` | Criar agendamento |
| DELETE | `cronograma/:id` | Deletar agendamento |
| PUT | `configuracoes` | Atualizar configurações |
| GET | `configuracoes` | Buscar configurações |
| POST | `whatsapp/criar-grupo` | Criar grupo no WhatsApp |
| POST | `whatsapp/foto-perfil` | Trocar foto de perfil do grupo |
| POST | `whatsapp/adicionar-participantes` | Adicionar participantes |
| POST | `whatsapp/remover-participante` | Remover participante |
