-- Adiciona coluna de delay (em segundos) entre cada envio no disparo diário
ALTER TABLE public.configuracoes
  ADD COLUMN IF NOT EXISTS delay_entre_envios INTEGER DEFAULT 5;

-- Garante que o registro existente tenha o valor padrão
UPDATE public.configuracoes
SET delay_entre_envios = 5
WHERE id = 1 AND delay_entre_envios IS NULL;
