/**
 * purge-demo.ts — Elimina todos los datos de demo insertados por seed.ts
 *
 * Dry-run por defecto: muestra qué se borrará sin tocar la base de datos.
 * Pasa --execute para borrar realmente.
 *
 * Uso:
 *   npx tsx scripts/purge-demo.ts             # dry-run
 *   npx tsx scripts/purge-demo.ts --execute   # borra realmente
 */

import * as dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })

import { createClient } from '@supabase/supabase-js'
import { default as postgres } from 'postgres'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!
const DATABASE_URL = process.env.DATABASE_URL!

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !DATABASE_URL) {
  console.error('Faltan variables de entorno: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DATABASE_URL')
  process.exit(1)
}

const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const sql = postgres(DATABASE_URL, { ssl: 'require' })

const EXECUTE = process.argv.includes('--execute')

async function main() {
  const mode = EXECUTE ? '🔴 EJECUCIÓN REAL' : '🔍 DRY RUN'
  console.log(`\n${mode} — Purge de datos demo NutriApp`)
  console.log('═'.repeat(58))

  // ── 1. Auth users con email @nutriapp.demo ──────────────────────
  const { data: usersPage, error: listErr } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 })
  if (listErr) throw new Error(`listUsers: ${listErr.message}`)

  const demoAuthUsers = usersPage.users.filter(u => u.email?.endsWith('@nutriapp.demo'))

  if (demoAuthUsers.length === 0) {
    console.log('\n✅ No se encontraron usuarios demo (@nutriapp.demo). Nada que borrar.')
    await sql.end()
    return
  }

  const demoProfileIds = demoAuthUsers.map(u => u.id)

  // ── 2. Nutritionists y admin ligados a esos profiles ────────────
  const demoNutris = await sql<{ id: string; profile_id: string; full_name: string; email: string }[]>`
    SELECT n.id, n.profile_id, p.full_name, p.email
    FROM nutritionists n
    JOIN profiles p ON p.id = n.profile_id
    WHERE p.id = ANY(${demoProfileIds}::uuid[])
    ORDER BY p.full_name
  `

  // Auth users sin nutritionist row (ej: admin super_admin)
  const nutriProfileIds = new Set(demoNutris.map(n => n.profile_id))
  const adminAuthUsers = demoAuthUsers.filter(u => !nutriProfileIds.has(u.id))

  const nutriIds = demoNutris.map(n => n.id)

  // ── 3. Pacientes de los nutritionists demo ──────────────────────
  const patients = nutriIds.length > 0
    ? await sql<{ id: string; first_name: string; last_name: string; email: string | null; nutritionist_id: string }[]>`
        SELECT id, first_name, last_name, email, nutritionist_id
        FROM patients
        WHERE nutritionist_id = ANY(${nutriIds}::uuid[])
        ORDER BY last_name, first_name
      `
    : []

  const patientIds = patients.map(p => p.id)

  // ── 4. Conteos de datos en cascada ─────────────────────────────
  const counts = { measurements: 0, clinical: 0, plans: 0, templates: 0, slots: 0, items: 0, quant: 0, appointments: 0, groups: 0, groupMembers: 0 }

  if (patientIds.length > 0) {
    counts.measurements = parseInt((await sql`SELECT COUNT(*) FROM measurements         WHERE patient_id      = ANY(${patientIds}::uuid[])`)[0].count)
    counts.clinical     = parseInt((await sql`SELECT COUNT(*) FROM clinical_records     WHERE patient_id      = ANY(${patientIds}::uuid[])`)[0].count)
    counts.appointments = parseInt((await sql`SELECT COUNT(*) FROM appointments         WHERE patient_id      = ANY(${patientIds}::uuid[])`)[0].count)
    counts.groupMembers = parseInt((await sql`SELECT COUNT(*) FROM patient_group_members WHERE patient_id     = ANY(${patientIds}::uuid[])`)[0].count)
  }

  if (nutriIds.length > 0) {
    const planRows = await sql<{ id: string; is_template: boolean }[]>`
      SELECT id, is_template FROM meal_plans WHERE nutritionist_id = ANY(${nutriIds}::uuid[])
    `
    const allPlanIds = planRows.map(p => p.id)
    counts.plans     = planRows.filter(p => !p.is_template).length
    counts.templates = planRows.filter(p => p.is_template).length

    if (allPlanIds.length > 0) {
      const slotRows = await sql<{ id: string }[]>`SELECT id FROM meal_slots WHERE meal_plan_id = ANY(${allPlanIds}::uuid[])`
      const slotIds = slotRows.map(s => s.id)
      counts.slots = slotRows.length
      if (slotIds.length > 0) {
        counts.items = parseInt((await sql`SELECT COUNT(*) FROM meal_items WHERE meal_slot_id = ANY(${slotIds}::uuid[])`)[0].count)
      }
      counts.quant = parseInt((await sql`SELECT COUNT(*) FROM quantitative_distributions WHERE meal_plan_id = ANY(${allPlanIds}::uuid[])`)[0].count)
    }

    counts.groups = parseInt((await sql`SELECT COUNT(*) FROM patient_groups WHERE nutritionist_id = ANY(${nutriIds}::uuid[])`)[0].count)
  }

  // ── 5. Imprimir preview ─────────────────────────────────────────
  console.log('\n┌─ AUTH USERS (@nutriapp.demo) ─────────────────────────────')
  for (const u of demoAuthUsers.filter(u => nutriProfileIds.has(u.id))) {
    const n = demoNutris.find(n => n.profile_id === u.id)!
    console.log(`│  [nutritionist]  ${(u.email ?? '').padEnd(38)} ${n.full_name}`)
  }
  for (const u of adminAuthUsers) {
    console.log(`│  [admin/otro]    ${u.email}`)
  }
  console.log(`└── Total: ${demoAuthUsers.length} auth users`)

  console.log('\n┌─ PACIENTES ────────────────────────────────────────────────')
  if (patients.length === 0) {
    console.log('│  (ninguno)')
  } else {
    for (const p of patients) {
      const nutriName = demoNutris.find(n => n.id === p.nutritionist_id)?.full_name ?? '?'
      const email = p.email ? `<${p.email}>` : '(sin email)'
      console.log(`│  ${`${p.first_name} ${p.last_name}`.padEnd(22)} ${email.padEnd(34)} → ${nutriName}`)
    }
  }
  console.log(`└── Total: ${patients.length} pacientes`)

  console.log('\n┌─ DATOS EN CASCADA ─────────────────────────────────────────')
  console.log(`│  Mediciones:                 ${counts.measurements}`)
  console.log(`│  Fichas clínicas:            ${counts.clinical}`)
  console.log(`│  Planes alimentarios:        ${counts.plans}`)
  console.log(`│  Templates de planes:        ${counts.templates}`)
  console.log(`│  Meal slots:                 ${counts.slots}`)
  console.log(`│  Meal items:                 ${counts.items}`)
  console.log(`│  Distribuciones cuantitativas: ${counts.quant}`)
  console.log(`│  Turnos:                     ${counts.appointments}`)
  console.log(`│  Grupos de pacientes:        ${counts.groups}`)
  console.log(`│  Membresías en grupos:       ${counts.groupMembers}`)
  console.log('└────────────────────────────────────────────────────────────')

  console.log('\n⚙️  MECANISMO DE BORRADO:')
  console.log('   deleteUser(auth) → profiles (cascade) → nutritionists (cascade)')
  console.log('   → patients, meal_plans, appointments, groups (cascade desde nutritionists)')
  console.log('   → clinical_records, measurements (cascade desde patients)')
  console.log('   → meal_slots → meal_items (cascade desde meal_plans)')

  if (!EXECUTE) {
    console.log('\n' + '─'.repeat(58))
    console.log('⚠️  Dry-run completado. NADA fue borrado.')
    console.log('\n   Para ejecutar el borrado real:\n')
    console.log('   npx tsx scripts/purge-demo.ts --execute\n')
    await sql.end()
    return
  }

  // ── 6. Ejecución ────────────────────────────────────────────────
  console.log('\n🗑️  Eliminando auth users...')
  let ok = 0
  const errs: string[] = []

  for (const u of demoAuthUsers) {
    const { error } = await supabaseAdmin.auth.admin.deleteUser(u.id)
    if (error) {
      errs.push(`${u.email}: ${error.message}`)
      console.log(`  ❌ ${u.email} — ${error.message}`)
    } else {
      console.log(`  ✅ ${u.email}`)
      ok++
    }
  }

  // Safety net: borrar profiles huérfanos (por si la cascade no corrió)
  const remaining = await sql`
    SELECT id FROM profiles WHERE email = ANY(${demoAuthUsers.map(u => u.email!)}::text[])
  `
  if (remaining.length > 0) {
    console.log(`\n   ⚠️  ${remaining.length} profiles huérfanos encontrados — borrando manualmente...`)
    await sql`DELETE FROM profiles WHERE email = ANY(${demoAuthUsers.map(u => u.email!)}::text[])`
    console.log('   ✅ Profiles huérfanos eliminados (cascade limpiará nutritionists y pacientes)')
  }

  console.log('\n' + '─'.repeat(58))
  if (errs.length === 0) {
    console.log(`✅ Purge completo. ${ok} auth users eliminados.`)
    console.log('   Profiles, nutritionists, pacientes y toda su data fueron borrados en cascada.\n')
  } else {
    console.log(`⚠️  ${ok}/${demoAuthUsers.length} auth users eliminados. Errores:`)
    errs.forEach(e => console.log(`   • ${e}`))
    console.log()
  }

  await sql.end()
}

main().catch(e => {
  console.error('❌ Error:', e)
  sql.end()
  process.exit(1)
})
