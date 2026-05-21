# W-API — Enviar Texto (`send-text`)

## Endpoint

```
POST https://api.w-api.app/v1/message/send-text?instanceId=INSTANCE_ID
```

> **`instanceId` vai no query string, não no body.**

---

## Headers

| Key             | Value                    |
|-----------------|--------------------------|
| `Content-Type`  | `application/json`       |
| `Authorization` | `Bearer TOKEN`           |

---

## Body (JSON)

| Campo          | Tipo     | Obrigatório | Descrição                                                        |
|----------------|----------|-------------|------------------------------------------------------------------|
| `phone`        | string   | ✅          | Número com DDI+DDD, ID de grupo (`...@g.us`) ou `@lid`          |
| `message`      | string   | ✅          | Texto da mensagem. Suporta `\n` para quebra de linha             |
| `messageId`    | string   | ❌          | ID de mensagem a responder (reply)                               |
| `delayMessage` | number   | ❌          | Delay entre 1–15s antes do próximo envio (padrão: 1–3s aleatório)|

---

## Exemplo Postman / cURL

```bash
curl -X POST \
  "https://api.w-api.app/v1/message/send-text?instanceId=SEU_INSTANCE_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN" \
  -d '{
    "phone": "120363220363669000@g.us",
    "message": "Olá turma! Bom dia 🌞\nMensagem do dia 1.",
    "delayMessage": 2
  }'
```

---

## Resposta 200

```json
{
  "instanceId": "T34398-VYR3QD-MS29SL",
  "messageId": "YC3XL7V7S4INWQ3GHR0VA8",
  "insertedId": "67859b8bfc0af8823ac6e407"
}
```

| Campo        | Descrição                         |
|--------------|-----------------------------------|
| `instanceId` | ID da instância W-API             |
| `messageId`  | ID da mensagem no WhatsApp        |
| `insertedId` | ID da mensagem na fila da W-API   |

---

## Como usamos no n8n (Workflow 04)

```
URL: ={{ 'https://api.w-api.app/v1/message/send-text?instanceId=' + $json.wapi_instance_id }}

Body (JSON):
{
  "phone": "{{ $json.whatsapp_group_id }}",
  "message": "{{ $json.conteudo }}"
}
```

---

## Notas

- Para grupos, o `phone` deve ser o `whatsapp_group_id` no formato `1234567890@g.us`
- Formatação suportada: `*negrito*`, `_itálico_`, `~tachado~`, `` `código` ``
- O campo `message` pode ser string simples ou objeto `{ "conversation": "texto" }`
