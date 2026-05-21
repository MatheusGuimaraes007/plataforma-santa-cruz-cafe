# W-API — Enviar Vídeo (`send-video`)

## Endpoint

```
POST https://api.w-api.app/v1/message/send-video?instanceId=INSTANCE_ID
```

> **`instanceId` vai no query string, não no body.**

---

## Headers

| Key             | Value              |
|-----------------|--------------------|
| `Content-Type`  | `application/json` |
| `Authorization` | `Bearer TOKEN`     |

---

## Body (JSON)

| Campo          | Tipo   | Obrigatório | Descrição                                                          |
|----------------|--------|-------------|---------------------------------------------------------------------|
| `phone`        | string | ✅          | Número com DDI+DDD, ID de grupo (`...@g.us`) ou `@lid`            |
| `video`        | string | ✅          | URL pública do vídeo **ou** Base64 (`data:video/mp4;base64,...`)  |
| `caption`      | string | ❌          | Legenda do vídeo                                                   |
| `messageId`    | string | ❌          | ID de mensagem a responder (reply)                                 |
| `delayMessage` | number | ❌          | Delay entre 1–15s antes do próximo envio                           |

**Formatos aceitos:** MP4

---

## Exemplos

### Por URL
```json
{
  "phone": "120363220363669000@g.us",
  "video": "https://exemplo.com/video-motivacional.mp4",
  "caption": "Vídeo do dia 7 💪",
  "delayMessage": 3
}
```

### Por Base64
```json
{
  "phone": "120363220363669000@g.us",
  "video": "data:video/mp4;base64,AAAAIGZ0eXBpc29t...",
  "caption": "Legenda do vídeo"
}
```

---

## cURL

```bash
curl -X POST \
  "https://api.w-api.app/v1/message/send-video?instanceId=SEU_INSTANCE_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN" \
  -d '{
    "phone": "120363220363669000@g.us",
    "video": "https://exemplo.com/video.mp4",
    "caption": "Confira o vídeo!"
  }'
```

---

## Resposta 200

```json
{
  "instanceId": "T34398-VYR3QD-MS29SL",
  "messageId": "Y1K4SXZJJ0CXAIHV6E4OT",
  "insertedId": "6781695f70057cf475ccd9ef"
}
```

---

## Como usamos no n8n (Workflow 04)

No banco (`mensagens_passos`), o campo `url` contém o link do vídeo e `conteudo` a legenda.

```
URL: ={{ 'https://api.w-api.app/v1/message/send-video?instanceId=' + $json.wapi_instance_id }}

Body (JSON):
{
  "phone": "{{ $json.whatsapp_group_id }}",
  "video": "{{ $json.url }}",
  "caption": "{{ $json.conteudo }}"
}
```

---

## Notas

- Apenas MP4 suportado
- O WhatsApp limita tamanho de arquivos — verifique [Facebook Media Docs](https://developers.facebook.com/docs/whatsapp/api/media)
- Vídeos grandes podem demorar para aparecer no grupo (processamento do WhatsApp)
- Se usar Base64, prefixe com `data:video/mp4;base64,`
