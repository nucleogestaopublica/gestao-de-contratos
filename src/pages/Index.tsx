import { useMemo } from 'react'
import { AlertCircle, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart'
import useContractsStore, { INTERNAL_COMPANIES } from '@/stores/use-contracts-store'
import { calculateDaysUntil, formatDate } from '@/lib/formatters'

export default function Index() {
  const { contracts } = useContractsStore()

  const expiringContracts = useMemo(() => {
    return contracts
      .map((c) => ({ ...c, daysUntil: calculateDaysUntil(c.endDate) }))
      .filter((c) => c.daysUntil > 0 && c.daysUntil <= 90)
      .sort((a, b) => a.daysUntil - b.daysUntil)
  }, [contracts])

  const chartData = useMemo(() => {
    return INTERNAL_COMPANIES.map((company) => {
      const companyContracts = contracts.filter((c) => c.contractedCompany === company)
      let executado = 0
      let aExecutar = 0
      companyContracts.forEach((c) => {
        c.services.forEach((s) => {
          executado += s.executedQuantity
          aExecutar += s.totalQuantity - s.executedQuantity
        })
      })
      return {
        company: company.split(' ')[1] || company.split(' ')[0],
        executado,
        aExecutar,
      }
    })
  }, [contracts])

  const chartConfig = {
    executado: { label: 'Executado', color: 'hsl(var(--primary))' },
    aExecutar: { label: 'A Executar', color: 'hsl(var(--muted-foreground))' },
  }

  let totalExec = 0
  let totalRem = 0
  chartData.forEach((d) => {
    totalExec += d.executado
    totalRem += d.aExecutar
  })
  const totalItems = totalExec + totalRem
  const execPct = totalItems > 0 ? Math.round((totalExec / totalItems) * 100) : 0

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Dashboard de Performance
        </h1>
        <p className="text-muted-foreground">
          Visão geral da execução física e alertas de vencimento.
        </p>
      </div>

      <Alert className="bg-amber-50 border-amber-200 text-amber-800">
        <AlertCircle className="h-4 w-4 text-amber-600" />
        <AlertTitle className="text-amber-800 font-semibold">
          Modo de Demonstração (Sem Backend)
        </AlertTitle>
        <AlertDescription className="text-amber-700/90">
          Os dados exibidos neste painel (incluindo perfis de acesso e logs) são armazenados
          localmente e serão perdidos ao recarregar a página. Conecte um backend (Supabase ou Skip
          Cloud) para persistência real e para habilitar o envio automatizado de e-mails para
          contratos próximos do vencimento.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="shadow-sm border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Contratos</CardTitle>
            <TrendingUp className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-800">{contracts.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {contracts.filter((c) => c.status === 'active').length} ativos no momento
            </p>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Execução Física Global</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700">{execPct}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {totalExec} itens executados de {totalItems} planejados
            </p>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-200 bg-rose-50/30">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-rose-700">
              Alerta de Vencimento
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-rose-700">{expiringContracts.length}</div>
            <p className="text-xs text-rose-600/80 mt-1">contratos vencem nos próximos 90 dias</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle>Executado vs A Executar</CardTitle>
            <CardDescription>
              Resumo de quantitativos por empresa contratada interna
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 min-h-[300px]">
            <ChartContainer config={chartConfig} className="h-full w-full">
              <BarChart
                accessibilityLayer
                data={chartData}
                margin={{ top: 20, right: 0, left: 0, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="company" tickLine={false} axisLine={false} tickMargin={10} />
                <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => `${v}`} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="executado"
                  fill="var(--color-executado)"
                  radius={[4, 4, 0, 0]}
                  stackId="a"
                />
                <Bar
                  dataKey="aExecutar"
                  fill="var(--color-aExecutar)"
                  radius={[4, 4, 0, 0]}
                  stackId="a"
                />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="flex flex-col shadow-sm border-slate-200">
          <CardHeader>
            <CardTitle>Próximos Vencimentos</CardTitle>
            <CardDescription>
              Contratos que acionariam alertas automatizados por e-mail.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto">
            {expiringContracts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-8">
                <CheckCircle2 className="h-12 w-12 text-emerald-500 mb-4 opacity-50" />
                <p>Nenhum contrato próximo do vencimento.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {expiringContracts.map((contract) => (
                  <div
                    key={contract.id}
                    className="flex items-center justify-between p-3 border rounded-lg bg-white shadow-subtle hover:border-slate-300 transition-colors"
                  >
                    <div className="space-y-1 overflow-hidden pr-2">
                      <p className="font-medium text-sm text-slate-900 truncate">
                        {contract.title}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {contract.contractedCompany} • {contract.client}
                      </p>
                    </div>
                    <div className="text-right shrink-0 bg-rose-50 px-3 py-1.5 rounded-md">
                      <p className="text-sm font-bold text-rose-600">
                        Vence em {contract.daysUntil} dias
                      </p>
                      <p className="text-xs text-rose-600/70">{formatDate(contract.endDate)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
