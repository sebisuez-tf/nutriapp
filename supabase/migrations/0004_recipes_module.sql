-- ─── 0004_recipes_module.sql ─────────────────────────────────────────────────
-- Adds: category column to recipes, recipe_exchanges table

ALTER TABLE recipes ADD COLUMN IF NOT EXISTS category TEXT;

CREATE TABLE IF NOT EXISTS recipe_exchanges (
  id             UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  recipe_id      UUID         NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  group_code     TEXT         NOT NULL,
  exchange_count NUMERIC(5,1) NOT NULL DEFAULT 0,
  sort_order     INTEGER      NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS recipe_exchanges_recipe_id_idx ON recipe_exchanges(recipe_id);
