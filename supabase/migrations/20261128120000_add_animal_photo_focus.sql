-- ============================================================================
-- Migration: add_animal_photo_focus
-- Generated: 2026-11-28
--
-- CONTEXT
-- Permite ao admin reposicionar (sem zoom) o enquadramento de cada foto de
-- animal. Guarda apenas o ponto de foco em porcentagem (0–100), aplicado no
-- site via CSS `object-position`. O arquivo original no Storage não muda e
-- nenhum arquivo novo é criado.
-- Default 50/50 equivale ao `object-position: center` já usado hoje, então
-- todas as fotos existentes continuam exatamente como estão.
--
-- ORDEM DE DEPLOY: aplicar ESTA migration ANTES de publicar o código que lê
-- `focus_x`/`focus_y`. Sem as colunas, a leitura de `animal_photos` falha.
--
-- ESCOPO
-- Somente adiciona duas colunas em `animal_photos`. Não altera RLS, policies,
-- índices, dados existentes nem outras tabelas. Reexecutável (IF NOT EXISTS).
-- ============================================================================

BEGIN;

ALTER TABLE animal_photos
  ADD COLUMN IF NOT EXISTS focus_x SMALLINT NOT NULL DEFAULT 50
    CONSTRAINT animal_photos_focus_x_range CHECK (focus_x BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS focus_y SMALLINT NOT NULL DEFAULT 50
    CONSTRAINT animal_photos_focus_y_range CHECK (focus_y BETWEEN 0 AND 100);

COMMIT;
