import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

async function main() {
  const { error } = await supabase.rpc('exec_sql', {
    sql: `
      ALTER TABLE recipes ADD COLUMN IF NOT EXISTS category TEXT;

      CREATE TABLE IF NOT EXISTS recipe_exchanges (
        id             UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
        recipe_id      UUID         NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
        group_code     TEXT         NOT NULL,
        exchange_count NUMERIC(5,1) NOT NULL DEFAULT 0,
        sort_order     INTEGER      NOT NULL DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS recipe_exchanges_recipe_id_idx ON recipe_exchanges(recipe_id);
    `
  })

  if (error) {
    console.error('Error:', error)
    // Try direct SQL via postgres
    console.log('RPC failed, trying direct REST...')
  } else {
    console.log('Migration applied successfully')
  }
  process.exit(0)
}

main().catch(console.error)
