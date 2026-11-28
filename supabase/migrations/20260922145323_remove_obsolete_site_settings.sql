-- ============================================================================
-- Migration: remove_obsolete_site_settings
-- Generated: 2026-09-22
--
-- CONTEXT
-- The Home hero background image was made non-configurable (the hero now
-- always uses the fixed /home-hero.webp asset) and the manually-maintained
-- Home counters (rescued / adopted / waiting) were removed from the product.
-- The application no longer reads or writes these four site_settings rows.
-- This migration has NOT been executed. Apply it deliberately via the
-- Supabase migration workflow, not by pasting into the SQL editor ad hoc.
--
-- SCOPE
-- Deletes exactly the four now-obsolete rows from `site_settings`:
--   hero_imagem_url, animais_resgatados, animais_adotados, animais_em_espera
--
-- EXPLICITLY OUT OF SCOPE (do not add here)
-- - Does NOT alter the `site_settings` table schema, constraints, triggers,
--   indexes, or RLS policies.
-- - Does NOT delete or modify any other row in `site_settings`.
-- - Does NOT touch `animals`, `adoptions`, `adoption_interests`, `members`,
--   `messages`, or any other table.
-- ============================================================================

BEGIN;

DELETE FROM site_settings
WHERE id IN (
  'hero_imagem_url',
  'animais_resgatados',
  'animais_adotados',
  'animais_em_espera'
);

COMMIT;

-- ============================================================================
-- NOT DONE BY THIS MIGRATION (by design):
--  - No schema/constraint/RLS changes.
--  - No changes to any other site_settings row.
--  - No changes to any other table.
-- ============================================================================
