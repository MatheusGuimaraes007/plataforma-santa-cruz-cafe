-- ================================================================
-- 001_initial_schema.sql — Plataforma Santa Cruz Café
-- Execute no Supabase SQL Editor
-- ================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- usuarios
CREATE TABLE IF NOT EXISTS public.usuarios (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  token         TEXT NOT NULL,
  papel         TEXT NOT NULL DEFAULT 'usuario' CHECK (papel IN ('super_admin', 'usuario')),
  ativo         BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ultimo_acesso TIMESTAMPTZ
);

-- configuracoes (sempre id=1)
CREATE TABLE IF NOT EXISTS public.configuracoes (
  id                 INT PRIMARY KEY DEFAULT 1,
  dias_entre_grupos  INT NOT NULL DEFAULT 7,
  dias_duracao_grupo INT NOT NULL DEFAULT 21,
  wapi_instance_id   TEXT NOT NULL DEFAULT '',
  horario_alerta     TIME NOT NULL DEFAULT '08:00:00',
  atualizado_em      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- grupos
CREATE TABLE IF NOT EXISTS public.grupos (
  id_grupo          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome_grupo        TEXT NOT NULL,
  whatsapp_group_id TEXT,
  wapi_instance_id  TEXT NOT NULL DEFAULT '',
  status            TEXT NOT NULL DEFAULT 'aguardando'
                      CHECK (status IN ('aguardando', 'em_andamento', 'encerrado')),
  data_inicio       DATE,
  data_fim          DATE,
  dia_atual         INT NOT NULL DEFAULT 0,
  foto_perfil_url   TEXT,
  descricao         TEXT,
  max_participantes INT NOT NULL DEFAULT 256,
  criado_em         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- grupo_participantes
CREATE TABLE IF NOT EXISTS public.grupo_participantes (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  id_grupo      UUID NOT NULL REFERENCES public.grupos(id_grupo) ON DELETE CASCADE,
  telefone      TEXT NOT NULL,
  nome          TEXT,
  adicionado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(id_grupo, telefone)
);

-- mensagens_template
CREATE TABLE IF NOT EXISTS public.mensagens_template (
  id_mensagem   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome_mensagem TEXT NOT NULL,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- mensagens_passos
CREATE TABLE IF NOT EXISTS public.mensagens_passos (
  id_passo    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  id_mensagem UUID NOT NULL REFERENCES public.mensagens_template(id_mensagem) ON DELETE CASCADE,
  ordem       INT NOT NULL DEFAULT 0,
  tipo_passo  TEXT NOT NULL DEFAULT 'texto'
                CHECK (tipo_passo IN ('texto', 'imagem', 'video', 'audio', 'documento', 'enquete')),
  conteudo    TEXT,
  url         TEXT,
  poll_opcoes JSONB
);

-- cronograma
CREATE TABLE IF NOT EXISTS public.cronograma (
  id_cronograma  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  dia_do_desafio INT NOT NULL,
  hora_envio     TIME NOT NULL,
  id_mensagem    UUID NOT NULL REFERENCES public.mensagens_template(id_mensagem) ON DELETE CASCADE,
  ativo          BOOLEAN NOT NULL DEFAULT TRUE
);

-- envios_log
CREATE TABLE IF NOT EXISTS public.envios_log (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  id_grupo        UUID NOT NULL REFERENCES public.grupos(id_grupo) ON DELETE CASCADE,
  id_cronograma   UUID REFERENCES public.cronograma(id_cronograma) ON DELETE SET NULL,
  enviado_em      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status          TEXT NOT NULL DEFAULT 'pendente'
                    CHECK (status IN ('pendente', 'enviado', 'falha')),
  wapi_message_id TEXT,
  erro_mensagem   TEXT
);

-- proxima_abertura (sempre id=1)
CREATE TABLE IF NOT EXISTS public.proxima_abertura (
  id            INT PRIMARY KEY DEFAULT 1,
  data_prevista DATE,
  calculado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indices
CREATE INDEX IF NOT EXISTS idx_grupos_status         ON public.grupos(status);
CREATE INDEX IF NOT EXISTS idx_grupos_dia_atual       ON public.grupos(dia_atual);
CREATE INDEX IF NOT EXISTS idx_cronograma_dia         ON public.cronograma(dia_do_desafio);
CREATE INDEX IF NOT EXISTS idx_envios_log_id_grupo    ON public.envios_log(id_grupo);
CREATE INDEX IF NOT EXISTS idx_envios_log_status      ON public.envios_log(status);
CREATE INDEX IF NOT EXISTS idx_envios_log_enviado_em  ON public.envios_log(enviado_em);

-- Trigger atualizado_em
CREATE OR REPLACE FUNCTION public.fn_atualizar_atualizado_em()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.atualizado_em = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_grupos_atualizado_em
  BEFORE UPDATE ON public.grupos
  FOR EACH ROW EXECUTE FUNCTION public.fn_atualizar_atualizado_em();

CREATE OR REPLACE TRIGGER trg_mensagens_template_atualizado_em
  BEFORE UPDATE ON public.mensagens_template
  FOR EACH ROW EXECUTE FUNCTION public.fn_atualizar_atualizado_em();

CREATE OR REPLACE TRIGGER trg_configuracoes_atualizado_em
  BEFORE UPDATE ON public.configuracoes
  FOR EACH ROW EXECUTE FUNCTION public.fn_atualizar_atualizado_em();

-- RLS
ALTER TABLE public.usuarios            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.configuracoes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grupos              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grupo_participantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mensagens_template  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mensagens_passos    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cronograma          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.envios_log          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proxima_abertura    ENABLE ROW LEVEL SECURITY;

CREATE POLICY "srole_usuarios"            ON public.usuarios            FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "srole_configuracoes"       ON public.configuracoes       FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "srole_grupos"              ON public.grupos              FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "srole_grupo_participantes" ON public.grupo_participantes FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "srole_mensagens_template"  ON public.mensagens_template  FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "srole_mensagens_passos"    ON public.mensagens_passos    FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "srole_cronograma"          ON public.cronograma          FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "srole_envios_log"          ON public.envios_log          FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "srole_proxima_abertura"    ON public.proxima_abertura    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Dados iniciais
-- IMPORTANTE: Troque o token após executar!
INSERT INTO public.usuarios (nome, email, token, papel, ativo)
VALUES ('Administrador', 'admin@santacruzcafe.com.br', 'TROQUE_ESTE_TOKEN_123', 'super_admin', true)
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.configuracoes (id, dias_entre_grupos, dias_duracao_grupo, wapi_instance_id, horario_alerta)
VALUES (1, 7, 21, '', '08:00:00')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.proxima_abertura (id, data_prevista)
VALUES (1, NULL)
ON CONFLICT (id) DO NOTHING;
