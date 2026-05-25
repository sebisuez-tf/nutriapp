-- Add quantitative plan metadata to meal_plans
ALTER TABLE meal_plans ADD COLUMN IF NOT EXISTS plan_type text NOT NULL DEFAULT 'free_form';
ALTER TABLE meal_plans ADD COLUMN IF NOT EXISTS mb_kcal integer;
ALTER TABLE meal_plans ADD COLUMN IF NOT EXISTS vct_kcal integer;
ALTER TABLE meal_plans ADD COLUMN IF NOT EXISTS activity_factor numeric(4,3);
ALTER TABLE meal_plans ADD COLUMN IF NOT EXISTS hc_g_per_kg numeric(4,2);
ALTER TABLE meal_plans ADD COLUMN IF NOT EXISTS pr_g_per_kg numeric(4,2);

-- Distribution matrix rows (one per group × meal)
CREATE TABLE IF NOT EXISTS quantitative_distributions (
  id            UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  meal_plan_id  UUID         NOT NULL REFERENCES meal_plans(id) ON DELETE CASCADE,
  group_code    TEXT         NOT NULL,
  meal_name     TEXT         NOT NULL,
  exchange_count NUMERIC(5,1) NOT NULL DEFAULT 0,
  sort_order    INTEGER      NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS quant_dist_plan_id_idx ON quantitative_distributions(meal_plan_id);
