# W-API — Referência de Rotas de Mensagens

Comparação entre a documentação oficial e a implementação no Workflow 04 da plataforma.

---

## Status das Rotas

| Rota              | Endpoint W-API                          | Usado no WF04 | Status      |
|-------------------|-----------------------------------------|---------------|-------------|
| Enviar Texto      | `POST /v1/message/send-text`            | ✅            | ✅ Correto  |
| Enviar Imagem     | `POST /v1/message/send-image`           | ✅            | ✅ Correto  |
| Enviar Áudio      | `POST /v1/message/send-audio`           | ✅            | ✅ Correto  |
| Enviar Vídeo      | `POST /v1/message/send-video`           | ✅            | ✅ Correto  |
| Enviar Enquete    | `POST /v1/message/send-poll`            | ❌ (futuro)   | 🔲 Pendente |
| Enviar Documento  | `POST /v1/message/send-document`        | ❌ (futuro)   | 🔲 Pendente |
| Enviar Link       | `POST /v1/message/send-link`            | ❌ (futuro)   | 🔲 Pendente |

---

## Regra Critical: instanceId no Query String

**ERRADO** (o que estava antes):
```json
POST https://api.w-api.app/v1/message/send-text
Body: { "instanceId": "...", "phone": "...", "message": "..." }
```

**CORRETO** (conforme documentação W-API):
```json
POST https://api.w-api.app/v1/message/send-text?instanceId=SEU_INSTANCE_ID
Body: { "phone": "...", "message": "..." }
```

> O `instanceId` **nunca** vai no body — sempre no query string de todos os endpoints.

---

## Campos por Tipo de Mensagem

| Tipo    | Campo obrigatório mídia | Campo legenda | Campo reply  |
|---------|------------------------|---------------|--------------|
| texto   | `message`              | —             | `messageId`  |
| imagem  | `image`                | `caption`     | `messageId`  |
| áudio   | `audio`                | —             | `messageId`  |
| vídeo   | `video`                | `caption`     | `messageId`  |

---

## Tabela `mensagens_passos` — Como preencher

| `tipo_passo` | `conteudo`            | `url`                         |
|--------------|-----------------------|-------------------------------|
| `texto`      | Texto da mensagem     | — (vazio)                     |
| `imagem`     | Legenda (opcional)    | URL ou Base64 da imagem       |
| `audio`      | — (vazio)             | URL ou Base64 do áudio        |
| `video`      | Legenda (opcional)    | URL ou Base64 do vídeo        |

---

## Resposta Padrão (200)

Todos os endpoints retornam o mesmo formato:

```json
{
  "instanceId": "T34398-VYR3QD-MS29SL",
  "messageId": "YC3XL7V7S4INWQ3GHR0VA8",
  "insertedId": "67859b8bfc0af8823ac6e407"
}
```

O `messageId` é salvo em `envios_log.wapi_message_id` para rastreamento.

---

## Documentação Individual

- [send-text.md](./send-text.md)
- [send-image.md](./send-image.md)
- [send-audio.md](./send-audio.md)
- [send-video.md](./send-video.md)

---

## Links Oficiais

- [Documentação W-API](https://docs.w-api.app)
- [Facebook Media Limits](https://developers.facebook.com/docs/whatsapp/api/media)
