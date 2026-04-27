import { Badge } from '@/components/ui/badge'
import { ContractStatus } from '@/stores/use-contracts-store'

const statusConfig: Record<ContractStatus, { label: string; className: string }> = {
  active: {
    label: 'Ativo',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200',
  },
  expiring_soon: {
    label: 'Vence em Breve',
    className: 'bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200',
  },
  expired: {
    label: 'Vencido',
    className: 'bg-rose-100 text-rose-800 border-rose-200 hover:bg-rose-200',
  },
  draft: {
    label: 'Rascunho',
    className: 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200',
  },
}

export function StatusBadge({ status }: { status: ContractStatus }) {
  const config = statusConfig[status] || statusConfig.draft
  return (
    <Badge variant="outline" className={config.className}>
      {config.label}
    </Badge>
  )
}
