-- Migration 005: invite_link em grupos + tabela admins_padrao
-- Execute no Supabase SQL Editor

-- Link de convite do WhatsApp salvo na criação do grupo
ALTER TABLE grupos
  ADD COLUMN IF NOT EXISTS invite_link TEXT;

-- Admins padrão pré-cadastrados que são promovidos automaticamente em todo grupo criado
CREATE TABLE IF NOT EXISTS admins_padrao (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  telefone   TEXT NOT NULL UNIQUE,
  nome       TEXT,
  ativo      BOOLEAN NOT NULL DEFAULT true,
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS
ALTER TABLE admins_padrao ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins_padrao_all" ON admins_padrao FOR ALL USING (true) WITH CHECK (true);
