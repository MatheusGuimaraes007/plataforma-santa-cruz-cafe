-- migrations/003_instancias.sql
-- Adicionar coluna de token W-API nas configuracoes globais (guardado no banco, nao em variaveis de ambiente)
ALTER TABLE configuracoes
  ADD COLUMN IF NOT EXISTS wapi_token TEXT NOT NULL DEFAULT '';

-- ============================================================
-- Tabela: instancias
-- Armazena os numeros de WhatsApp conectados via W-API
-- ============================================================
CREATE TABLE IF NOT EXISTS instancias (
  id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  instance_id     TEXT        UNIQUE NOT NULL,
  nome            TEXT        NOT NULL,
  status          TEXT        NOT NULL DEFAULT 'desconectado',
  numero_telefone TEXT,
  foto_perfil_url TEXT,
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE instancias ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service_role_all_instancias" ON instancias
  FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE TRIGGER trg_instancias_atualizado_em
  BEFORE UPDATE ON instancias
  FOR EACH ROW EXECUTE FUNCTION fn_atualizar_atualizado_em();
