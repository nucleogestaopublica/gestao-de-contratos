import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  FileText,
  Activity,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts'
import useContractsStore from '@/stores/use-contracts-store'
import { calculateDaysUntil, formatDate } from '@/lib/formatters'
import { Progress } from '@/components/ui/progress'

export default function Index() {
  const { contracts } = useContractsStore()

  const kpis = useMemo(() => {
    const activeAndExpiring = contracts.filter(
      (c) => c.status === 'active' || c.status === 'expiring_soon',
    )
    let totalPlanned = 0
    let totalExecuted = 0

    activeAndExpiring.forEach((c) => {
      c.services.forEach((s) => {
        totalPlanned += s.totalQuantity
        totalExecuted += s.executedQuantity
      })
    })

    const expiringSoon = contracts.filter((c) => c.status === 'expiring_soon')
    const executedRate = totalPlanned > 0 ? Math.round((totalExecuted / totalPlanned) * 100) : 0

    return {
      totalActive: activeAndExpiring.length,
      totalPlanned,
      totalExecuted,
      executedRate,
      expiringSoon: expiringSoon.length,
    }
  }, [contracts])

  const chartData = useMemo(() => {
    return contracts
      .filter((c) => c.status === 'active' || c.status === 'expiring_soon')
      .map((c) => {
        let planned = 0
        let executed = 0
        c.services.forEach((s) => {
          planned += s.totalQuantity
          executed += s.executedQuantity
        })
        return {
          name: c.title.substring(0, 15) + (c.title.length > 15 ? '...' : ''),
          Planejado: planned,
          Executado: executed,
        }
      })
      .slice(0, 6)
  }, [contracts])

  const expiringList = useMemo(() => {
    return contracts
      .filter((c) => c.status === 'expiring_soon' || c.status === 'active')
      .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime())
      .slice(0, 5)
  }, [contracts])

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-fade-in-up">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Visão Geral de Execução
        </h1>
        <p className="text-muted-foreground mt-1">
          Acompanhe o progresso físico e os prazos dos seus contratos.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-subtle hover:shadow-elevation transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">
              Contratos em Andamento
            </CardTitle>
            <FileText className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{kpis.totalActive}</div>
            <p className="text-xs text-muted-foreground mt-1">Ativos e vencendo em breve</p>
          </CardContent>
        </Card>
        <Card className="shadow-subtle hover:shadow-elevation transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">
              Serviços Executados
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{kpis.totalExecuted}</div>
            <p className="text-xs text-muted-foreground mt-1">
              De {kpis.totalPlanned} planejados no total
            </p>
          </CardContent>
        </Card>
        <Card className="shadow-subtle hover:shadow-elevation transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">
              Taxa de Execução Global
            </CardTitle>
            <Activity className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{kpis.executedRate}%</div>
            <Progress value={kpis.executedRate} className="h-2 mt-2" />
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
      </div>

      <div className="grid gap-6 md:grid-cols-7">
        <Card className="md:col-span-4 shadow-subtle">
          <CardHeader>
            <CardTitle>Execução Física por Contrato</CardTitle>
          </CardHeader>
          <CardContent className="pl-0">
            <ChartContainer
              config={{
                Planejado: { label: 'Planejado', color: 'hsl(var(--muted-foreground))' },
                Executado: { label: 'Executado', color: 'hsl(var(--chart-1))' },
              }}
              className="h-[300px] w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                    fontSize={12}
                  />
                  <YAxis tickLine={false} axisLine={false} tickMargin={10} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar
                    dataKey="Planejado"
                    fill="var(--color-Planejado)"
                    radius={[4, 4, 0, 0]}
                    barSize={24}
                    opacity={0.5}
                  />
                  <Bar
                    dataKey="Executado"
                    fill="var(--color-Executado)"
                    radius={[4, 4, 0, 0]}
                    barSize={24}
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
              {expiringList.map((contract) => {
                let planned = 0
                let executed = 0
                contract.services.forEach((s) => {
                  planned += s.totalQuantity
                  executed += s.executedQuantity
                })
                const pct = planned > 0 ? Math.round((executed / planned) * 100) : 0

                return (
                  <div
                    key={contract.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-slate-50 transition-colors group"
                  >
                    <div className="space-y-2 w-full pr-4">
                      <div>
                        <p className="text-sm font-medium leading-none group-hover:text-blue-600 transition-colors">
                          {contract.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">{contract.client}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Progress value={pct} className="h-1.5 flex-1" />
                        <span className="text-[10px] font-medium text-slate-500 w-8 text-right">
                          {pct}%
                        </span>
                      </div>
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
                )
              })}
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
