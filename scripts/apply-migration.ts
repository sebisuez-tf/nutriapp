import postgres from 'postgres'
import * as dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, {
    ssl: 'require',
    prepare: false,
    max: 1,
  })

  try {
    await sql`ALTER TABLE recipes ADD COLUMN IF NOT EXISTS category TEXT`
    console.log('✓ Added category column')

    await sql`
      CREATE TABLE IF NOT EXISTS recipe_exchanges (
        id             UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
        recipe_id      UUID         NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
        group_code     TEXT         NOT NULL,
        exchange_count NUMERIC(5,1) NOT NULL DEFAULT 0,
        sort_order     INTEGER      NOT NULL DEFAULT 0
      )
    `
    console.log('✓ Created recipe_exchanges table')

    await sql`CREATE INDEX IF NOT EXISTS recipe_exchanges_recipe_id_idx ON recipe_exchanges(recipe_id)`
    console.log('✓ Created index')

    console.log('Migration applied successfully')
  } catch (err) {
    console.error('Migration error:', err)
  } finally {
    await sql.end()
    process.exit(0)
  }
}

main().catch(console.error)
