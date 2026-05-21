-- Migration 004: Adiciona coluna token por instância
-- Cada instância W-API tem seu próprio token (retornado pelo endpoint list-instances)
-- O wapi_token em configuracoes é a API Key global (usada para listar instâncias)

ALTER TABLE instancias
  ADD COLUMN IF NOT EXISTS token TEXT;

-- Índice para buscas por instance_id
CREATE INDEX IF NOT EXISTS idx_instancias_instance_id ON instancias(instance_id);
