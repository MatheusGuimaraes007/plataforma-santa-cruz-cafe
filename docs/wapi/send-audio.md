# W-API — Enviar Áudio (`send-audio`)

## Endpoint

```
POST https://api.w-api.app/v1/message/send-audio?instanceId=INSTANCE_ID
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

| Campo          | Tipo   | Obrigatório | Descrição                                                        |
|----------------|--------|-------------|------------------------------------------------------------------|
| `phone`        | string | ✅          | Número com DDI+DDD, ID de grupo (`...@g.us`) ou `@lid`          |
| `audio`        | string | ✅          | URL pública do áudio **ou** Base64                               |
| `messageId`    | string | ❌          | ID de mensagem a responder (reply)                               |
| `delayMessage` | number | ❌          | Delay entre 1–15s antes do próximo envio                         |

**Formatos aceitos:** MP3, OGG  
**Obs.:** O WhatsApp exibe áudios OGG como "mensagem de voz" (bolha roxa com waveform). MP3 aparece como arquivo de áudio.

---

## Exemplo

```json
{
  "phone": "120363220363669000@g.us",
  "audio": "https://exemplo.com/audio-dia3.mp3",
  "delayMessage": 1
}
```

---

## cURL

```bash
curl -X POST \
  "https://api.w-api.app/v1/message/send-audio?instanceId=SEU_INSTANCE_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN" \
  -d '{
    "phone": "120363220363669000@g.us",
    "audio": "https://exemplo.com/audio.mp3"
  }'
```

---

## Resposta 200

```json
{
  "instanceId": "T34398-VYR3QD-MS29SL",
  "messageId": "D5GROZ03GNICVZV1BGNAUI",
  "insertedId": "677ee2ef48346a0ac120fe1a"
}
```

---

## Como usamos no n8n (Workflow 04)

No banco (`mensagens_passos`), o campo `url` contém o link do áudio. O campo `conteudo` não é usado para áudio (não há legenda).

```
URL: ={{ 'https://api.w-api.app/v1/message/send-audio?instanceId=' + $json.wapi_instance_id }}

Body (JSON):
{
  "phone": "{{ $json.whatsapp_group_id }}",
  "audio": "{{ $json.url }}"
}
```

---

## Notas

- Áudio no formato OGG/opus aparece como "mensagem de voz" — preferível para experiência mais natural
- Áudio MP3 aparece como arquivo de áudio com player inline
- Não há campo de legenda para áudio — use um `send-text` antes se precisar de contexto
- O WhatsApp converte automaticamente para o codec opus ao exibir
