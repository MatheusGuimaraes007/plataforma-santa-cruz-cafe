# W-API — Enviar Imagem (`send-image`)

## Endpoint

```
POST https://api.w-api.app/v1/message/send-image?instanceId=INSTANCE_ID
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
| `image`        | string | ✅          | URL pública da imagem **ou** Base64 (`data:image/png;base64,...`)  |
| `caption`      | string | ❌          | Legenda da imagem                                                  |
| `messageId`    | string | ❌          | ID de mensagem a responder (reply)                                 |
| `delayMessage` | number | ❌          | Delay entre 1–15s antes do próximo envio                           |

**Formatos aceitos:** PNG, JPEG, JPG

---

## Exemplos

### Por URL
```json
{
  "phone": "120363220363669000@g.us",
  "image": "https://exemplo.com/imagem.jpg",
  "caption": "Imagem do dia 5 🏃",
  "delayMessage": 2
}
```

### Por Base64
```json
{
  "phone": "120363220363669000@g.us",
  "image": "data:image/png;base64,iVBORw0KGgo...",
  "caption": "Legenda opcional"
}
```

---

## cURL

```bash
curl -X POST \
  "https://api.w-api.app/v1/message/send-image?instanceId=SEU_INSTANCE_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN" \
  -d '{
    "phone": "120363220363669000@g.us",
    "image": "https://exemplo.com/foto.jpg",
    "caption": "Confira a imagem!"
  }'
```

---

## Resposta 200

```json
{
  "instanceId": "T34398-VYR3QD-MS29SL",
  "messageId": "XKDXQB7SVTSR4USDCOUZRE",
  "insertedId": "67819346cbb557b27e8e06ac"
}
```

---

## Como usamos no n8n (Workflow 04)

No banco (`mensagens_passos`), o campo `url` contém o link da imagem e `conteudo` a legenda.

```
URL: ={{ 'https://api.w-api.app/v1/message/send-image?instanceId=' + $json.wapi_instance_id }}

Body (JSON):
{
  "phone": "{{ $json.whatsapp_group_id }}",
  "image": "{{ $json.url }}",
  "caption": "{{ $json.conteudo }}"
}
```

---

## Notas

- Se usar Base64, prefixe com `data:image/png;base64,` (ou jpeg conforme o tipo)
- O WhatsApp limita o tamanho de arquivos — verifique [Facebook Media Docs](https://developers.facebook.com/docs/whatsapp/api/media)
- Imagem sem `caption` é enviada sem legenda (sem erro)
