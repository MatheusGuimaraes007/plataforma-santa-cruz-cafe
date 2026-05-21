# Migrations — Supabase

Execute os arquivos SQL na ordem numérica no **Supabase SQL Editor**
(Supabase Dashboard → SQL Editor → New Query).

| Arquivo | Descrição |
|---------|-----------|
| `001_initial_schema.sql` | Schema completo: tabelas, índices, RLS, trigger, super-admin padrão |
| `002_storage_buckets.sql` | Buckets de Storage para fotos de grupos e mídias de mensagens |

## Passo a passo

1. Abra o [Supabase Dashboard](https://app.supabase.com)
2. Selecione seu projeto
3. Vá em **SQL Editor → New Query**
4. Cole e execute o conteúdo de `001_initial_schema.sql`
5. Cole e execute o conteúdo de `002_storage_buckets.sql`

## Após executar

- Troque o token do super-admin padrão (`admin@santacruzcafe.com.br`) pelo `.env.example`
- Pegue a **Connection String** do banco para configurar a credencial Postgres no n8n
- Pegue a **Anon Key** e a **URL** do projeto para o `.env` do frontend
