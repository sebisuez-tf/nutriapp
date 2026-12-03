import { db } from '../lib/db'
import { exchangeGroups } from '../lib/db/schema'

async function main() {
  const groups = await db.select().from(exchangeGroups).orderBy(exchangeGroups.display_order)
  console.log(JSON.stringify(groups, null, 2))
  process.exit(0)
}

main().catch(console.error)
