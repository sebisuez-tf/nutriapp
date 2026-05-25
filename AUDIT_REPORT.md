# AUDIT_REPORT — NutriApp Refactor para Annette

**Fecha:** 2026-05-25  
**Rama:** refactor-annette  
**Auditor:** Claude Code

---

## 1. Rutas rotas (link existe, página NO existe)

| Link en UI | Destino | Dónde aparece |
|---|---|---|
| `/nutritionist/recipes` | ❌ no existe | Sidebar "Recetas" |
| `/nutritionist/reports` | ❌ no existe | Sidebar "Reportes" |
| `href="#"` | ❌ placeholder | Landing page (varios) |

---

## 2. Páginas huérfanas (página existe, ningún link la apunta desde sidebar)

| Página | Path |
|---|---|
| Admin dashboard | `app/admin/dashboard/page.tsx` |
| Admin nutritionists | `app/admin/nutritionists/page.tsx` |
| Admin nutritionist detail | `app/admin/nutritionists/[id]/page.tsx` |
| Billing settings | `app/nutritionist/settings/billing/page.tsx` |
| Onboarding | `app/nutritionist/onboarding/page.tsx` |

---

## 3. Botones muertos o decorativos

| Componente | Problema |
|---|---|
| `NutritionistSidebar` — campana (Bell) | Sin onClick, sin href |
| `BillingUpgradeSection` — "Upgrade" | Stripe no configurado (`stripe_customer_id` ausente) |
| Landing page — botones de pricing/testimonials | Solo relevantes para SaaS, no para uso personal |

---

## 4. Módulos SaaS a ocultar para uso personal de Annette

| Módulo | Acción |
|---|---|
| `/admin/*` | Redirigir a `/nutritionist/dashboard` |
| `/nutritionist/settings/billing` | Quitar link del sidebar; página accesible solo por URL |
| `BillingUpgradeSection` | Remover de toda página visible |
| Onboarding wizard | Desactivar (Annette ya está creada) |
| Landing page (`/`) | Reemplazar por redirect a `/login` |
| Link "Recetas" en sidebar | Crear stub de página o quitar hasta que se implemente |
| Link "Reportes" en sidebar | Remover hasta que se implemente o crear stub |

---

## 5. Módulos clave faltantes o incompletos

| Módulo | Estado | Prioridad |
|---|---|---|
| Antropometría ISAK completo | ❌ Falta. `measurements` tiene campos básicos, faltan: sitting_height, 6 diámetros, 11 perímetros completos, 6 pliegues ISAK | 🔴 Alta |
| Tabla ARGOREF | ❌ No existe | 🔴 Alta |
| Calculator 5 masas Kerr | ❌ No existe `lib/anthropometry/` | 🔴 Alta |
| Página evolución antropométrica por paciente | ❌ No existe `/patients/[id]/anthropometry` | 🔴 Alta |
| Intercambios alimentarios | ❌ No existen tablas ni UI | 🔴 Alta |
| Plan cuantitativo por intercambios | ❌ No existe (el editor actual es drag-and-drop, no por IC) | 🔴 Alta |
| Página de Recetas | ❌ Link en sidebar pero no existe | 🟡 Media |
| Dashboard con métricas útiles | ⚠️ Existe pero poco útil | 🟡 Media |

---

## 6. Estado del schema `measurements` vs ISAK requerido

### Campos existentes ✅
- weight_kg, height_cm, bmi
- body_fat_percentage, muscle_mass_kg, bone_mass_kg
- visceral_fat_level, total_body_water_percentage
- waist_circumference, hip_circumference, arm_circumference, thigh_circumference, calf_circumference, chest_circumference
- triceps_skinfold, subscapular_skinfold, abdominal_skinfold, suprailiac_skinfold, thigh_skinfold
- metabolic_age, basal_metabolic_rate

### Campos ISAK faltantes ❌
**Básicos:** sitting_height_cm

**Diámetros:** biacromial_diameter, thorax_transverse_diameter, thorax_ap_diameter, bi_iliocristal_diameter, humeral_diameter, femoral_diameter

**Perímetros faltantes:** head_circumference, relaxed_arm_circumference, flexed_arm_circumference, forearm_circumference, mesoesternal_thorax_circumference, upper_thigh_circumference, medial_thigh_circumference, max_calf_circumference

**Pliegues faltantes:** supraspinal_skinfold, medial_thigh_skinfold, calf_skinfold

**Masas calculadas (para almacenar resultados):** skin_mass_kg, adipose_mass_kg, muscle_mass_isak_kg, residual_mass_kg, bone_mass_isak_kg (+ % de cada una)

---

## 7. Decisiones tomadas en la auditoría

- **D1:** La página `/` se convierte en redirect a `/login` dado que Annette es la única usuaria. La landing SaaS se deja en `app/(landing)/` por si se requiere en el futuro pero sin ruta activa.
- **D2:** El sidebar eliminará "Recetas" y "Reportes" (rutas inexistentes), y agregará "Antropometría" e "Intercambios".  
- **D3:** "Billing" desaparece del sidebar pero la página permanece accesible por URL directa.
- **D4:** `/admin/*` se redirige a `/nutritionist/dashboard` vía proxy.ts actualizado.
- **D5:** Los campos ISAK se agregan a la tabla `measurements` existente (no tabla nueva) para mantener RLS y relaciones intactas.
- **D6:** Las masas calculadas (5 masas Kerr) se almacenan en columnas dedicadas `*_mass_kg` e `*_mass_pct` para permitir consultas y PDF sin recalcular.
