-- ================================================================
-- 006_participantes_admin.sql - Plataforma Santa Cruz Cafe
-- Adiciona colunas is_admin / is_super_admin em grupo_participantes
-- e cria view para stats de participantes por grupo
-- Execute no Supabase SQL Editor
-- ================================================================

-- Novos campos na tabela de participantes
ALTER TABLE public.grupo_participantes
  ADD COLUMN IF NOT EXISTS is_admin        BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_super_admin  BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS wapi_id         TEXT,
  ADD COLUMN IF NOT EXISTS sincronizado_em TIMESTAMPTZ;

-- View auxiliar para o dashboard
CREATE OR REPLACE VIEW public.v_participantes_por_grupo AS
SELECT
  g.id_grupo,
  g.nome_grupo,
  g.status,
  g.wapi_instance_id,
  COUNT(gp.id)                                                           AS total,
  COUNT(gp.id) FILTER (WHERE NOT gp.is_admin AND NOT gp.is_super_admin) AS total_membros,
  COUNT(gp.id) FILTER (WHERE gp.is_admin OR gp.is_super_admin)          AS total_admins
FROM public.grupos g
LEFT JOIN public.grupo_participantes gp ON gp.id_grupo = g.id_grupo
GROUP BY g.id_grupo, g.nome_grupo, g.status, g.wapi_instance_id;