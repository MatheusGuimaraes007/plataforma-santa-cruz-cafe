-- Migration 007: Adiciona ultima_conexao em instancias + cria tabela padroes_grupo

-- 1. Coluna ultima_conexao na tabela instancias
ALTER TABLE public.instancias
  ADD COLUMN IF NOT EXISTS ultima_conexao TIMESTAMPTZ;

-- 2. Tabela de padroes de grupo
CREATE TABLE IF NOT EXISTS public.padroes_grupo (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  nome_padrao       TEXT        NOT NULL,
  nome_grupo        TEXT,
  descricao         TEXT,
  dias_duracao      INT,
  max_participantes INT         NOT NULL DEFAULT 256,
  criado_em         TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Trigger para atualizar atualizado_em automaticamente
CREATE OR REPLACE FUNCTION public.set_atualizado_em()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_padroes_grupo_atualizado_em ON public.padroes_grupo;
CREATE TRIGGER trg_padroes_grupo_atualizado_em
  BEFORE UPDATE ON public.padroes_grupo
  FOR EACH ROW EXECUTE FUNCTION public.set_atualizado_em();
