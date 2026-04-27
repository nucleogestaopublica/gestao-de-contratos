import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { FileText, DollarSign, AlertTriangle, Clock, ArrowRight, ExternalLink } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts'
import useContractsStore from '@/stores/use-contracts-store'
import { formatBRL, calculateDaysUntil, formatDate } from '@/lib/formatters'
import { StatusBadge } from '@/components/StatusBadge'

export default function Index() {
  const { contracts } = useContractsStore()

  const kpis = useMemo(() => {
    const active = contracts.filter((c) => c.status === 'active')
    const totalValue = active.reduce((acc, curr) => acc + curr.value, 0)
    const expiringSoon = contracts.filter((c) => c.status === 'expiring_soon')
    const pending = contracts.filter((c) => c.status === 'draft')

    return {
      totalActive: active.length,
      totalValue,
      expiringSoon: expiringSoon.length,
      pendingSignatures: pending.length,
    }
  }, [contracts])

  const chartData = useMemo(
    () => [
      { month: 'Jan', assinados: 12, expirados: 2 },
      { month: 'Fev', assinados: 15, expirados: 4 },
      { month: 'Mar', assinados: 18, expirados: 3 },
      { month: 'Abr', assinados: 14, expirados: 5 },
      { month: 'Mai', assinados: 22, expirados: 2 },
      { month: 'Jun', assinados: 20, expirados: 6 },
    ],
    [],
  )

  const expiringList = useMemo(() => {
    return contracts
      .filter((c) => c.status === 'expiring_soon' || c.status === 'active')
      .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime())
      .slice(0, 5)
  }, [contracts])

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Visão Geral</h1>
        <p className="text-muted-foreground mt-1">
          Acompanhe o status e a saúde dos seus contratos.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-subtle hover:shadow-elevation transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Contratos Ativos</CardTitle>
            <FileText className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{kpis.totalActive}</div>
            <p className="text-xs text-muted-foreground mt-1">+2% em relação ao mês passado</p>
          </CardContent>
        </Card>
        <Card className="shadow-subtle hover:shadow-elevation transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Valor Total Ativo</CardTitle>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{formatBRL(kpis.totalValue)}</div>
            <p className="text-xs text-muted-foreground mt-1">Acumulado dos ativos</p>
          </CardContent>
        </Card>
        <Card className="shadow-subtle hover:shadow-elevation transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">
              Vencendo em 30 dias
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{kpis.expiringSoon}</div>
            <p className="text-xs text-amber-600 mt-1 font-medium">Atenção necessária</p>
          </CardContent>
        </Card>
        <Card className="shadow-subtle hover:shadow-elevation transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">
              Aguardando Assinatura
            </CardTitle>
            <Clock className="h-4 w-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{kpis.pendingSignatures}</div>
            <p className="text-xs text-muted-foreground mt-1">Rascunhos ou em revisão</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-7">
        <Card className="md:col-span-4 shadow-subtle">
          <CardHeader>
            <CardTitle>Saúde dos Contratos (Últimos 6 meses)</CardTitle>
          </CardHeader>
          <CardContent className="pl-0">
            <ChartContainer
              config={{
                assinados: { label: 'Assinados', color: 'hsl(var(--chart-2))' },
                expirados: { label: 'Expirados', color: 'hsl(var(--destructive))' },
              }}
              className="h-[300px] w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={10} />
                  <YAxis tickLine={false} axisLine={false} tickMargin={10} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="assinados"
                    fill="var(--color-assinados)"
                    radius={[4, 4, 0, 0]}
                    barSize={32}
                  />
                  <Bar
                    dataKey="expirados"
                    fill="var(--color-expirados)"
                    radius={[4, 4, 0, 0]}
                    barSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="md:col-span-3 shadow-subtle flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Vencendo em Breve</CardTitle>
            <Button variant="ghost" size="sm" asChild className="text-blue-600">
              <Link to="/contracts">
                Ver todos <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto pr-2">
            <div className="space-y-4">
              {expiringList.map((contract) => (
                <div
                  key={contract.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-slate-50 transition-colors group"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-medium leading-none group-hover:text-blue-600 transition-colors">
                      {contract.title}
                    </p>
                    <p className="text-xs text-muted-foreground">{contract.partner}</p>
                    <p className="text-xs font-medium text-amber-600">
                      Vence em {calculateDaysUntil(contract.endDate)} dias (
                      {formatDate(contract.endDate)})
                    </p>
                  </div>
                  <Button variant="secondary" size="icon" asChild className="shrink-0">
                    <Link to={`/contracts/${contract.id}`}>
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              ))}
              {expiringList.length === 0 && (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  Nenhum contrato próximo ao vencimento.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
