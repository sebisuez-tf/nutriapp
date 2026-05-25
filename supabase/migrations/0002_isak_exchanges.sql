-- ─────────────────────────────────────────────────────────────────────────────
-- NutriApp — Migration 0002: ISAK anthropometry fields + ARGOREF + Exchange system
-- Run: supabase db reset  OR  psql $DATABASE_URL -f this_file
-- Re-runnable: uses IF NOT EXISTS and ON CONFLICT DO NOTHING throughout
-- ─────────────────────────────────────────────────────────────────────────────

-- ─── 1. ALTER TABLE measurements — add ISAK fields ───────────────────────────

ALTER TABLE measurements
  ADD COLUMN IF NOT EXISTS sitting_height_cm              NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS biacromial_diameter            NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS thorax_transverse_diameter     NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS thorax_ap_diameter             NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS bi_iliocristal_diameter        NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS humeral_diameter               NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS femoral_diameter               NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS head_circumference             NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS relaxed_arm_circumference      NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS flexed_arm_circumference       NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS forearm_circumference          NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS mesoesternal_thorax_circumference NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS upper_thigh_circumference      NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS medial_thigh_circumference     NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS max_calf_circumference         NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS supraspinal_skinfold           NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS medial_thigh_skinfold          NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS calf_skinfold                  NUMERIC(5,1),
  ADD COLUMN IF NOT EXISTS skin_mass_kg                   NUMERIC(5,3),
  ADD COLUMN IF NOT EXISTS skin_mass_pct                  NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS adipose_mass_kg                NUMERIC(5,3),
  ADD COLUMN IF NOT EXISTS adipose_mass_pct               NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS muscle_mass_isak_kg            NUMERIC(5,3),
  ADD COLUMN IF NOT EXISTS muscle_mass_isak_pct           NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS residual_mass_kg               NUMERIC(5,3),
  ADD COLUMN IF NOT EXISTS residual_mass_pct              NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS bone_mass_isak_kg              NUMERIC(5,3),
  ADD COLUMN IF NOT EXISTS bone_mass_isak_pct             NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS mass_sum_kg                    NUMERIC(5,3),
  ADD COLUMN IF NOT EXISTS adipose_z_score                NUMERIC(5,3),
  ADD COLUMN IF NOT EXISTS muscle_z_score                 NUMERIC(5,3),
  ADD COLUMN IF NOT EXISTS skinfold_sum_6                 NUMERIC(6,2),
  ADD COLUMN IF NOT EXISTS im_o_index                     NUMERIC(5,3);

-- ─── 2. CREATE TABLE argoref_reference ──────────────────────────────────────

CREATE TABLE IF NOT EXISTS argoref_reference (
  id        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sex       patient_sex NOT NULL,
  mass_type TEXT        NOT NULL,
  unit      TEXT        NOT NULL,
  mean      NUMERIC(6,3) NOT NULL,
  std_dev   NUMERIC(6,3) NOT NULL,
  p5        NUMERIC(6,3),
  p15       NUMERIC(6,3),
  p25       NUMERIC(6,3),
  p50       NUMERIC(6,3),
  p75       NUMERIC(6,3),
  p85       NUMERIC(6,3),
  p95       NUMERIC(6,3)
);

CREATE UNIQUE INDEX IF NOT EXISTS argoref_reference_sex_mass_type_unit_idx
  ON argoref_reference (sex, mass_type, unit);

-- ─── 3. INSERT ARGOREF data ──────────────────────────────────────────────────
-- Source: ARGOREF (Argentina Reference) population data
-- All values use ON CONFLICT DO NOTHING for idempotency

-- Male, unit='pct'
INSERT INTO argoref_reference (sex, mass_type, unit, mean, std_dev, p5, p15, p25, p50, p75, p85, p95)
VALUES
  ('male','adipose','pct', 24.2, 4.4, 15.7, 19.3, 20.8, 23.8, 27.6, 29.5, 35.4),
  ('male','muscle', 'pct', 48.3, 3.7, 39.0, 43.5, 45.6, 48.2, 51.1, 52.6, 55.6),
  ('male','residual','pct',11.5, 0.8,  9.2, 10.4, 10.9, 11.6, 12.1, 12.5, 13.2),
  ('male','bone',   'pct', 11.4, 1.0,  9.1, 10.2, 10.7, 11.2, 12.0, 12.5, 14.0),
  ('male','skin',   'pct',  4.7, 0.5,  3.3,  4.0,  4.3,  4.6,  5.1,  5.3,  6.0)
ON CONFLICT DO NOTHING;

-- Male, unit='kg'
INSERT INTO argoref_reference (sex, mass_type, unit, mean, std_dev, p5, p15, p25, p50, p75, p85, p95)
VALUES
  ('male','adipose','kg', 18.2, 4.4,  9.7, 13.4, 14.8, 17.2, 21.2, 23.2, 28.5),
  ('male','muscle', 'kg', 36.0, 5.0, 27.1, 30.6, 32.4, 34.9, 39.1, 41.5, 49.9),
  ('male','residual','kg', 8.6, 1.1,  6.4,  7.3,  7.8,  8.4,  9.3,  9.8, 11.3),
  ('male','bone',   'kg',  8.5, 1.1,  6.7,  7.3,  7.7,  8.3,  9.2,  9.7, 12.0),
  ('male','skin',   'kg',  3.4, 0.2,  3.0,  3.2,  3.3,  3.4,  3.6,  3.7,  4.3)
ON CONFLICT DO NOTHING;

-- Female, unit='pct'
INSERT INTO argoref_reference (sex, mass_type, unit, mean, std_dev, p5, p15, p25, p50, p75, p85, p95)
VALUES
  ('female','adipose','pct', 33.8, 4.1, 21.4, 28.4, 30.6, 34.2, 37.0, 38.3, 41.6),
  ('female','muscle', 'pct', 39.3, 3.5, 32.4, 35.2, 36.8, 38.4, 41.6, 43.2, 50.6),
  ('female','residual','pct', 9.6, 1.0,  7.2,  8.3,  8.9,  9.5, 10.3, 10.8, 12.0),
  ('female','bone',   'pct', 11.6, 1.4,  9.0, 10.0, 10.5, 11.4, 12.5, 13.2, 17.3),
  ('female','skin',   'pct',  5.8, 0.5,  4.2,  5.2,  5.4,  5.9,  6.2,  6.4,  6.7)
ON CONFLICT DO NOTHING;

-- Female, unit='kg'
INSERT INTO argoref_reference (sex, mass_type, unit, mean, std_dev, p5, p15, p25, p50, p75, p85, p95)
VALUES
  ('female','adipose','kg', 19.2, 3.9, 12.3, 15.2, 16.4, 18.7, 21.7, 23.4, 30.1),
  ('female','muscle', 'kg', 22.4, 4.7, 14.4, 17.6, 18.9, 21.7, 25.4, 27.5, 42.3),
  ('female','residual','kg', 5.5, 1.2,  3.8,  4.3,  4.6,  5.2,  6.2,  6.8,  9.8),
  ('female','bone',   'kg',  6.4, 0.8,  4.7,  5.5,  5.8,  6.3,  6.9,  7.3,  9.2),
  ('female','skin',   'kg',  3.3, 0.3,  2.8,  3.0,  3.1,  3.2,  3.5,  3.6,  4.0)
ON CONFLICT DO NOTHING;

-- ─── 4. CREATE TABLE exchange_groups ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS exchange_groups (
  id            UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  code          TEXT         NOT NULL UNIQUE,
  name          TEXT         NOT NULL,
  display_order INTEGER      NOT NULL DEFAULT 0,
  carbs_g       NUMERIC(5,2) NOT NULL,
  protein_g     NUMERIC(5,2) NOT NULL,
  fat_g         NUMERIC(5,2) NOT NULL,
  kcal          NUMERIC(6,2) NOT NULL,
  notes         TEXT
);

-- ─── 5. INSERT exchange_groups data ──────────────────────────────────────────

INSERT INTO exchange_groups (code, name, display_order, carbs_g, protein_g, fat_g, kcal)
VALUES
  ('ALM',       'Almidones',                            1,  15.00, 2.50, 0.50,  80.00),
  ('LEG',       'Legumbres',                            2,  15.00, 7.00, 0.50,  97.00),
  ('FR_AZ',     'Frutas y Azúcar',                      3,  15.00, 0.00, 0.00,  60.00),
  ('VEG',       'Verduras',                             4,   5.00, 2.00, 0.00,  25.00),
  ('LD',        'Lácteos Descremados',                  5,  12.00, 8.00, 1.50,  90.00),
  ('LPD',       'Lácteos Parcialmente Descremados',     6,  12.00, 8.00, 5.00, 120.00),
  ('LE',        'Lácteos Enteros',                      7,  12.00, 8.00, 8.00, 150.00),
  ('PROT_DESGR','Proteínas Desgrasadas',                8,   0.00, 7.00, 0.00,  35.00),
  ('PROT_BG',   'Proteínas Bajas en Grasa',             9,   0.00, 7.00, 3.00,  55.00),
  ('PROT_MG',   'Proteínas Moderadas en Grasa',        10,   0.00, 7.00, 5.00,  75.00),
  ('PROT_AG',   'Proteínas Altas en Grasa',            11,   0.00, 7.00, 8.00, 100.00),
  ('GR',        'Grasas',                              12,   0.00, 0.00, 5.00,  45.00)
ON CONFLICT (code) DO NOTHING;

-- ─── 6. CREATE TABLE exchange_foods ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS exchange_foods (
  id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id            UUID         NOT NULL REFERENCES exchange_groups(id) ON DELETE CASCADE,
  food_name           TEXT         NOT NULL,
  portion_description TEXT         NOT NULL,
  portion_grams       NUMERIC(6,1),
  notes               TEXT
);

CREATE INDEX IF NOT EXISTS exchange_foods_group_id_idx ON exchange_foods(group_id);

-- ─── 7. INSERT exchange_foods (10-12 Argentine foods per group) ───────────────
-- Using ON CONFLICT DO NOTHING requires a unique constraint; since we have no
-- natural unique key here we use a DO NOTHING on the surrogate insert approach:
-- wrap in a check to avoid exact duplicates on re-run.

-- ALM — Almidones
INSERT INTO exchange_foods (group_id, food_name, portion_description, portion_grams)
SELECT g.id, v.food_name, v.portion_description, v.portion_grams
FROM exchange_groups g,
  (VALUES
    ('pan blanco',            '1 rebanada mediana',         30.0),
    ('pan integral',          '1 rebanada gruesa',          35.0),
    ('galletas de agua',      '4-5 unidades',               25.0),
    ('arroz blanco cocido',   '1/2 taza',                   80.0),
    ('pasta cocida',          '1/2 taza',                   80.0),
    ('papa hervida',          '1 unidad mediana',          100.0),
    ('batata hervida',        '1/2 unidad mediana',         80.0),
    ('polenta cocida',        '3/4 taza',                   90.0),
    ('fideos cocidos',        '1/2 taza',                   80.0),
    ('avena cocida',          '2/3 taza',                  100.0),
    ('tostadas',              '3-4 unidades',               25.0),
    ('maíz pisingallo inflado','1 taza',                    30.0)
  ) AS v(food_name, portion_description, portion_grams)
WHERE g.code = 'ALM'
  AND NOT EXISTS (
    SELECT 1 FROM exchange_foods ef
    WHERE ef.group_id = g.id AND ef.food_name = v.food_name
  );

-- LEG — Legumbres
INSERT INTO exchange_foods (group_id, food_name, portion_description, portion_grams)
SELECT g.id, v.food_name, v.portion_description, v.portion_grams
FROM exchange_groups g,
  (VALUES
    ('porotos negros cocidos',  '1/2 taza',  80.0),
    ('porotos blancos cocidos', '1/2 taza',  80.0),
    ('lentejas cocidas',        '1/2 taza',  80.0),
    ('garbanzos cocidos',       '1/2 taza',  75.0),
    ('arvejas cocidas',         '1/2 taza',  80.0),
    ('soja cocida',             '1/3 taza',  60.0)
  ) AS v(food_name, portion_description, portion_grams)
WHERE g.code = 'LEG'
  AND NOT EXISTS (
    SELECT 1 FROM exchange_foods ef
    WHERE ef.group_id = g.id AND ef.food_name = v.food_name
  );

-- FR_AZ — Frutas y Azúcar
INSERT INTO exchange_foods (group_id, food_name, portion_description, portion_grams)
SELECT g.id, v.food_name, v.portion_description, v.portion_grams
FROM exchange_groups g,
  (VALUES
    ('manzana',          '1 unidad mediana',   130.0),
    ('banana',           '1 unidad chica',      80.0),
    ('naranja',          '1 unidad mediana',   150.0),
    ('pera',             '1 unidad mediana',   120.0),
    ('uvas',             '15 unidades',        100.0),
    ('durazno',          '1 unidad mediano',   130.0),
    ('mandarina',        '1 unidad mediana',   120.0),
    ('azúcar',           '1 cucharada',         15.0),
    ('miel',             '1 cucharada',         15.0),
    ('mermelada diet',   '2 cucharadas',        30.0),
    ('frutillas',        '1 taza',             200.0)
  ) AS v(food_name, portion_description, portion_grams)
WHERE g.code = 'FR_AZ'
  AND NOT EXISTS (
    SELECT 1 FROM exchange_foods ef
    WHERE ef.group_id = g.id AND ef.food_name = v.food_name
  );

-- VEG — Verduras
INSERT INTO exchange_foods (group_id, food_name, portion_description, portion_grams)
SELECT g.id, v.food_name, v.portion_description, v.portion_grams
FROM exchange_groups g,
  (VALUES
    ('lechuga',     '2 tazas',           200.0),
    ('tomate',      '2 tomates medianos', 200.0),
    ('zanahoria',   '1 unidad mediana',  100.0),
    ('zapallito',   '1 unidad mediana',  200.0),
    ('berenjena',   '1 unidad mediana',  200.0),
    ('espinaca',    '1 taza cocida',     150.0),
    ('brócoli',     '1 taza cocido',     150.0),
    ('coliflor',    '1 taza cocida',     150.0),
    ('apio',        '2 tazas',           200.0),
    ('pepino',      '2 tazas',           200.0),
    ('radicheta',   '2 tazas',           200.0),
    ('chauchas',    '1 taza',            150.0)
  ) AS v(food_name, portion_description, portion_grams)
WHERE g.code = 'VEG'
  AND NOT EXISTS (
    SELECT 1 FROM exchange_foods ef
    WHERE ef.group_id = g.id AND ef.food_name = v.food_name
  );

-- LD — Lácteos Descremados
INSERT INTO exchange_foods (group_id, food_name, portion_description, portion_grams)
SELECT g.id, v.food_name, v.portion_description, v.portion_grams
FROM exchange_groups g,
  (VALUES
    ('leche descremada',          '1 vaso (200 ml)',  200.0),
    ('yogur descremado',          '1 pote (200 g)',   200.0),
    ('queso cottage descremado',  '1/2 taza',        120.0),
    ('ricotta descremada',        '1/2 taza',        100.0),
    ('leche en polvo descremada', '3 cucharadas',     25.0),
    ('queso untable diet',        '3 cucharadas',     70.0)
  ) AS v(food_name, portion_description, portion_grams)
WHERE g.code = 'LD'
  AND NOT EXISTS (
    SELECT 1 FROM exchange_foods ef
    WHERE ef.group_id = g.id AND ef.food_name = v.food_name
  );

-- LPD — Lácteos Parcialmente Descremados
INSERT INTO exchange_foods (group_id, food_name, portion_description, portion_grams)
SELECT g.id, v.food_name, v.portion_description, v.portion_grams
FROM exchange_groups g,
  (VALUES
    ('leche parcialmente descremada', '1 vaso (200 ml)', 200.0),
    ('yogur con frutas sin azúcar',   '1 pote (150 g)',  150.0),
    ('queso cremoso descremado',      '1 feta gruesa',    50.0),
    ('queso de barra light',          '1 feta gruesa',    50.0)
  ) AS v(food_name, portion_description, portion_grams)
WHERE g.code = 'LPD'
  AND NOT EXISTS (
    SELECT 1 FROM exchange_foods ef
    WHERE ef.group_id = g.id AND ef.food_name = v.food_name
  );

-- LE — Lácteos Enteros
INSERT INTO exchange_foods (group_id, food_name, portion_description, portion_grams)
SELECT g.id, v.food_name, v.portion_description, v.portion_grams
FROM exchange_groups g,
  (VALUES
    ('leche entera',      '1 vaso (200 ml)', 200.0),
    ('yogur entero',      '1 pote (200 g)',  200.0),
    ('queso untable entero','3 cucharadas',   50.0),
    ('queso crema',       '2 cucharadas',    40.0)
  ) AS v(food_name, portion_description, portion_grams)
WHERE g.code = 'LE'
  AND NOT EXISTS (
    SELECT 1 FROM exchange_foods ef
    WHERE ef.group_id = g.id AND ef.food_name = v.food_name
  );

-- PROT_DESGR — Proteínas Desgrasadas
INSERT INTO exchange_foods (group_id, food_name, portion_description, portion_grams)
SELECT g.id, v.food_name, v.portion_description, v.portion_grams
FROM exchange_groups g,
  (VALUES
    ('claras de huevo',                 '3 claras',         90.0),
    ('atún al natural escurrido',       '1/4 lata',         60.0),
    ('merluza cocida',                  '1 porción chica',  80.0),
    ('lenguado cocido',                 '1 porción chica',  80.0),
    ('pechuga de pollo sin piel cocida','1 porción chica',  60.0),
    ('ricotta descremada (proteína)',   '1/3 taza',         80.0)
  ) AS v(food_name, portion_description, portion_grams)
WHERE g.code = 'PROT_DESGR'
  AND NOT EXISTS (
    SELECT 1 FROM exchange_foods ef
    WHERE ef.group_id = g.id AND ef.food_name = v.food_name
  );

-- PROT_BG — Proteínas Bajas en Grasa
INSERT INTO exchange_foods (group_id, food_name, portion_description, portion_grams)
SELECT g.id, v.food_name, v.portion_description, v.portion_grams
FROM exchange_groups g,
  (VALUES
    ('huevo entero',                '1 unidad',            50.0),
    ('pollo muslo sin piel cocido', '1 porción chica',     60.0),
    ('carne bovina magra cocida',   '1 porción chica',     45.0),
    ('lomo cocido',                 '1 porción chica',     45.0),
    ('peceto cocido',               '1 porción chica',     45.0),
    ('pavita sin piel cocida',      '1 porción chica',     60.0),
    ('sardinas en agua',            '1/3 lata',            50.0)
  ) AS v(food_name, portion_description, portion_grams)
WHERE g.code = 'PROT_BG'
  AND NOT EXISTS (
    SELECT 1 FROM exchange_foods ef
    WHERE ef.group_id = g.id AND ef.food_name = v.food_name
  );

-- PROT_MG — Proteínas Moderadas en Grasa
INSERT INTO exchange_foods (group_id, food_name, portion_description, portion_grams)
SELECT g.id, v.food_name, v.portion_description, v.portion_grams
FROM exchange_groups g,
  (VALUES
    ('carne vacuna picada cocida', '1 porción chica', 45.0),
    ('nalga cocida',               '1 porción chica', 45.0),
    ('bife de chorizo cocido',     '1 porción chica', 40.0),
    ('costilla de cerdo magra',    '1 porción chica', 45.0),
    ('salchicha de pollo',         '1 unidad',        50.0),
    ('paleta de cerdo',            '1 porción chica', 45.0)
  ) AS v(food_name, portion_description, portion_grams)
WHERE g.code = 'PROT_MG'
  AND NOT EXISTS (
    SELECT 1 FROM exchange_foods ef
    WHERE ef.group_id = g.id AND ef.food_name = v.food_name
  );

-- PROT_AG — Proteínas Altas en Grasa
INSERT INTO exchange_foods (group_id, food_name, portion_description, portion_grams)
SELECT g.id, v.food_name, v.portion_description, v.portion_grams
FROM exchange_groups g,
  (VALUES
    ('salchicha de Viena', '1 unidad grande',  60.0),
    ('chorizo',            '1/2 unidad',       40.0),
    ('panceta',            '2 fetas',          30.0),
    ('morcilla',           '1/2 unidad',       35.0),
    ('jamón cocido',       '3 fetas finas',    60.0),
    ('queso cuartirolo',   '1 feta',           40.0),
    ('queso port salut',   '1 feta',           35.0)
  ) AS v(food_name, portion_description, portion_grams)
WHERE g.code = 'PROT_AG'
  AND NOT EXISTS (
    SELECT 1 FROM exchange_foods ef
    WHERE ef.group_id = g.id AND ef.food_name = v.food_name
  );

-- GR — Grasas
INSERT INTO exchange_foods (group_id, food_name, portion_description, portion_grams)
SELECT g.id, v.food_name, v.portion_description, v.portion_grams
FROM exchange_groups g,
  (VALUES
    ('aceite vegetal',  '1 cucharadita',   5.0),
    ('manteca',         '1 cucharadita',   7.0),
    ('margarina',       '1 cucharadita',   7.0),
    ('mayonesa',        '2 cucharaditas', 10.0),
    ('crema de leche',  '1 cucharada',    20.0),
    ('coco rallado',    '2 cucharadas',   15.0),
    ('maní',            '10-12 unidades', 15.0),
    ('almendras',       '8-10 unidades',  15.0),
    ('aceitunas',       '10 unidades',    30.0),
    ('palta',           '2 cucharadas',   30.0)
  ) AS v(food_name, portion_description, portion_grams)
WHERE g.code = 'GR'
  AND NOT EXISTS (
    SELECT 1 FROM exchange_foods ef
    WHERE ef.group_id = g.id AND ef.food_name = v.food_name
  );
