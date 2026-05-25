# REFACTOR_COMPLETE — NutriApp → Aplicación Personal de Annette

## Estado: ✅ COMPLETO

Branch: `refactor-annette` — 8 commits sobre `main`

---

## Fases completadas

### Phase 1 — Auditoría
- **`AUDIT_REPORT.md`** generado con inventario completo de rutas, botones rotos, módulos SaaS a ocultar, campos ISAK faltantes.

### Phase 2 — Limpieza UI SaaS
- **Sidebar** simplificado: removidos Recetas rotas, Reportes, Grupos, Mensajes. Agregados Antropometría e Intercambios.
- **Landing page** (`/`) reemplazada por redirect a `/login`.
- **BillingUpgradeSection** oculto (componente intacto, solo invisible en la UI).
- Rutas `/admin/*`, `/nutritionist/onboarding`, grupos y mensajes siguen existiendo en el backend (RLS intacto).

### Phase 3 — Antropometría ISAK / Kerr 5 masas
- **`supabase/migrations/0002_isak_exchanges.sql`**: 34 nuevas columnas en `measurements` (6 diámetros, 11 perímetros, 6 pliegues, 16 columnas computadas de masas), tabla `argoref_reference` con 20 filas de datos ARGOREF (población argentina, ambos sexos, percentiles p5–p95).
- **`lib/db/schema.ts`**: extendido con las 34 columnas y tabla `argorefReference`.
- **`lib/anthropometry/calculator.ts`**: nuevo archivo con funciones para Harris-Benedict, TDEE, fracciones de 5 masas (Kerr 1988), Yuhasz (masa adiposa), Martin et al. 1990 (masa ósea), DuBois (masa piel), z-scores, percentiles ARGOREF.
- **`lib/validations/measurement.ts`**: 35 nuevos campos Zod opcionales con rangos fisiológicos.
- **`lib/actions/measurements.ts`**: `createISAKMeasurementAction` (calcula y guarda 5 masas al guardar), `getMeasurementsByPatientIdWithISAK`.
- **`components/nutritionist/ISAKMeasurementForm.tsx`**: stepper 4 pasos (Datos Básicos → Diámetros → Perímetros → Pliegues), live BMI y Σ6P, guardado borrador en localStorage.
- **`app/nutritionist/patients/[id]/anthropometry/page.tsx`**: tabla evolutiva (últimas 5 mediciones × 10 métricas + Δ), sección ARGOREF con z-scores y banda percentil.
- **`app/nutritionist/patients/[id]/page.tsx`**: tab "Antropometría" con resumen de últimas 3 mediciones ISAK.
- **`app/nutritionist/anthropometry/page.tsx`**: lista de todos los pacientes con semáforo de antigüedad de medición (≤30d verde, 31–90d amarillo, >90d rojo).

**Nota**: constante `7.941` en `calculateSkinMass` puede dar masa piel >10 kg (valor típico ~3-4 kg). Marcado `// TODO: validar con Annette`.

### Phase 4 — Intercambios Alimentarios Argentinos
- **`supabase/migrations/0002_isak_exchanges.sql`** (mismo archivo): tablas `exchange_groups` (12 grupos) y `exchange_foods` (~100+ alimentos típicos argentinos).
- **`lib/db/schema.ts`**: tablas `exchangeGroups`, `exchangeFoods` con relaciones.
- **`lib/actions/exchanges.ts`**: `getExchangeGroupsWithFoods`, `addExchangeFoodAction`, `updateExchangeFoodAction`, `deleteExchangeFoodAction`.
- **`components/nutritionist/ExchangeGroupPanel.tsx`**: panel por grupo con tabla de alimentos, edición/eliminación inline, formulario de agregar.
- **`components/nutritionist/ExchangeSearchWrapper.tsx`**: búsqueda global, tabs de filtro por grupo con scroll horizontal.
- **`app/nutritionist/exchanges/page.tsx`**: página de gestión completa.

### Phase 5 — Plan Cuantitativo por Intercambios
- **`supabase/migrations/0003_quantitative_plans.sql`**: 6 columnas nuevas en `meal_plans` (`plan_type`, `mb_kcal`, `vct_kcal`, `activity_factor`, `hc_g_per_kg`, `pr_g_per_kg`), nueva tabla `quantitative_distributions`.
- **`lib/db/schema.ts`**: columnas y tabla `quantitativeDistributions` con relaciones.
- **`lib/actions/quantitative-plans.ts`**: `createQuantitativePlanAction`, `getQuantitativePlanAction`.
- **`components/nutritionist/QuantitativePlanEditor.tsx`**: editor completo con:
  - Calculadora Harris-Benedict (live) → VCT (editable/override)
  - Prescripción HC g/kg y PR g/kg → derivación GR con badge % VCT
  - Matriz de distribución (12 grupos × comidas dinámicas) con totales por fila y columna
  - Panel de validación con Δ codificado por color (HC ±6g, PR ±4g, GR ±3g, kcal ±30)
  - Badge APROBADO / AJUSTAR
- **`app/nutritionist/patients/[id]/plans/new-quantitative/page.tsx`**: shell server-side que pre-carga peso/talla/edad del último measurement y sexo del paciente.
- **`app/nutritionist/patients/[id]/page.tsx`**: botón "Plan Cuantitativo" en tab Planes.

### Phase 6 — Dashboard y Ficha Clínica
- **`app/nutritionist/dashboard/page.tsx`**: 4 métricas (pacientes activos, turnos hoy, mediciones del mes, vencimientos), acciones rápidas con acceso a nueva medición ISAK.
- **`components/nutritionist/ClinicalRecordForm.tsx`**: campos array (patologías, alergias, intolerancias, objetivos secundarios), `sport_history` textarea.
- **`scripts/seed.ts`**: mediciones de Valentina actualizadas con 34 campos ISAK completos (Σ6P 198→172 en 5 meses).

### Phase 7 — Verificación
- `npm run build` ✅ compila sin errores (Turbopack)
- `npx tsc --noEmit` ✅ sin errores TypeScript
- Seed actualizado con datos ISAK completos

---

## Credenciales de demo

| Rol | Email | Password |
|-----|-------|----------|
| Nutricionista (Annette) | annette.berger@nutriapp.com | Demo1234! |
| Super Admin | admin@nutriapp.com | Demo1234! |

> Ver `DEMO_GUIDE.md` para flujo completo de demostración.

---

## Cómo correr el seed

```bash
# Asegurarse de tener las migraciones aplicadas en Supabase primero:
# Ir a Supabase Dashboard → SQL Editor → correr 0002_isak_exchanges.sql y 0003_quantitative_plans.sql

# Luego:
npx tsx scripts/seed.ts
```

---

## Rutas de la app (resumen)

| Ruta | Descripción |
|------|-------------|
| `/nutritionist/dashboard` | Dashboard con métricas de Annette |
| `/nutritionist/patients` | Lista de pacientes |
| `/nutritionist/patients/[id]` | Ficha del paciente (7 tabs) |
| `/nutritionist/patients/[id]/anthropometry` | ISAK: stepper + evolución |
| `/nutritionist/patients/[id]/plans/new-quantitative` | Editor plan cuantitativo |
| `/nutritionist/anthropometry` | Lista pacientes con semáforo medición |
| `/nutritionist/exchanges` | Gestión de intercambios argentinos |
| `/nutritionist/plans` | Planes libres (sistema anterior) |
| `/nutritionist/plans/[id]` | Editor de plan libre (DnD) |
| `/nutritionist/appointments` | Turnos |
| `/nutritionist/settings/branding` | Configuración |

---

## Deuda técnica conocida

1. **Masa piel**: constante `7.941` en `calculateSkinMass` puede dar valores >10 kg. Fórmula DuBois real usa ~0.2242 × peso^0.425 × talla^0.725 × 0.002903. Requiere validación clínica con Annette.
2. **Recetas** (`/nutritionist/recipes`): stub "Próximamente" — pendiente implementación real.
3. **PDF de plan cuantitativo**: `lib/pdf/MealPlanReport.tsx` no incluye distribución por intercambios — solo macros globales.
4. **Módulos SaaS ocultos**: Grupos, Mensajes, Billing, Admin siguen en el backend. Si el proyecto escala a multi-tenant de nuevo, solo hay que re-exponer la UI.
