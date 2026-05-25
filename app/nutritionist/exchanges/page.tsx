import { requireRole } from '@/lib/actions/auth'
import { PageHeader } from '@/components/shared/PageHeader'
import { getExchangeGroupsWithFoods } from '@/lib/actions/exchanges'
import { ExchangeSearchWrapper } from '@/components/nutritionist/ExchangeSearchWrapper'

export default async function ExchangesPage() {
  await requireRole(['nutritionist', 'super_admin'])

  const groups = await getExchangeGroupsWithFoods()

  return (
    <div className="space-y-6">
      <PageHeader
        title="Intercambios Alimentarios"
        description="Base de datos de intercambios — Sistema argentino de equivalencias"
      />

      <ExchangeSearchWrapper groups={groups} />
    </div>
  )
}
