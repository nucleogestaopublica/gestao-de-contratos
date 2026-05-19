import { useState, useEffect } from 'react'
import {
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  Check,
  Filter,
  Users,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, PieChart, Pie, Cell } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { ContractRecord, getContracts } from '@/services/contracts'
import { ClientRecord, getClients } from '@/services/clients'
import { useRealtime } from '@/hooks/use-realtime'

export default function Index() {
  const [contracts, setContracts] = useState<ContractRecord[]>([])
  const [clients, setClients] = useState<ClientRecord[]>([])
  const [selectedContracts, setSelectedContracts] = useState<string[]>([])
  const [open, setOpen] = useState(false)

  const loadContracts = async () => {
    try {
      const data = await getContracts()
      setContracts(data)
    } catch (e) {
      console.error(e)
    }
  }

  const loadClients = async () => {
    try {
      const data = await getClients()
      setClients(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadContracts()
    loadClients()
  }, [])

  useRealtime('contracts', () => {
    loadContracts()
  })

  useRealtime('clients', () => {
    loadClients()
  })

  const totalLeads = clients.filter((c) => c.relationship_status === 'Lead').length
  const totalActiveClients = clients.filter((c) => c.relationship_status === 'Client').length
  const totalInactive = clients.filter((c) => c.relationship_status === 'Inactive').length

  const isAllSelected = selectedContracts.length === 0
  const filteredContracts = contracts.filter(
    (c) => isAllSelected || selectedContracts.includes(c.id),
  )

  const totalContracted = filteredContracts.reduce((sum, c) => sum + (c.total_value || 0), 0)
  const totalExecuted = filteredContracts.reduce((sum, c) => sum + (c.executed_value || 0), 0)
  const financialBalance = totalContracted - totalExecuted
  const activeCount = filteredContracts.filter(
    (c) => c.status === 'active' || c.status === 'Ativo',
  ).length

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)

  const executionChartData = [
    { name: 'Executado', value: totalExecuted, fill: 'var(--color-executado)' },
    { name: 'Saldo Restante', value: Math.max(0, financialBalance), fill: 'var(--color-saldo)' },
  ]

  const executionChartConfig = {
    executado: { label: 'Executado', color: 'hsl(var(--primary))' },
    saldo: { label: 'Saldo Restante', color: 'hsl(var(--muted-foreground))' },
  }

  const workloadMap = filteredContracts.reduce(
    (acc, c) => {
      const rt = c.technical_responsible || 'Sem RT'
      acc[rt] = (acc[rt] || 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const workloadData = Object.keys(workloadMap).map((rt) => ({ rt, count: workloadMap[rt] }))
  const workloadChartConfig = { count: { label: 'Contratos', color: 'hsl(var(--primary))' } }

  const toggleContract = (id: string) => {
    setSelectedContracts((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard Dinâmico</h1>
          <p className="text-muted-foreground">
            Visão geral financeira e operacional dos contratos.
          </p>
        </div>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="w-full sm:w-[320px] justify-between shadow-sm bg-white"
            >
              <div className="flex items-center truncate">
                <Filter className="mr-2 h-4 w-4 shrink-0 opacity-70" />
                {isAllSelected
                  ? 'Todos os Contratos'
                  : `${selectedContracts.length} selecionado(s)`}
              </div>
              {!isAllSelected && (
                <Badge variant="secondary" className="ml-2 py-0 px-1.5 h-5 text-xs">
                  {selectedContracts.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[320px] p-0 shadow-lg" align="end">
            <Command>
              <CommandInput placeholder="Buscar contrato..." className="h-9" />
              <CommandList>
                <CommandEmpty>Nenhum contrato encontrado.</CommandEmpty>
                <CommandGroup className="border-b">
                  <CommandItem
                    onSelect={() => setSelectedContracts([])}
                    className="font-medium cursor-pointer"
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4 text-primary',
                        isAllSelected ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    Todos os Contratos
                  </CommandItem>
                </CommandGroup>
                <CommandGroup>
                  {contracts.map((c) => (
                    <CommandItem
                      key={c.id}
                      onSelect={() => toggleContract(c.id)}
                      className="cursor-pointer"
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4 text-primary',
                          selectedContracts.includes(c.id) ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      <div className="flex flex-col overflow-hidden">
                        <span className="truncate text-sm">{c.title}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {c.contract_number}
                        </span>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-sm border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Total Contratado</CardTitle>
            <DollarSign className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-800">
              {formatCurrency(totalContracted)}
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Executado</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-700">
              {formatCurrency(totalExecuted)}
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saldo Financeiro</CardTitle>
            <AlertCircle className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700">
              {formatCurrency(financialBalance)}
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Contratos Ativos</CardTitle>
            <Briefcase className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-700">{activeCount}</div>
            <p className="text-xs text-muted-foreground mt-1">
              de {filteredContracts.length} selecionados
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 mb-4">
        <h2 className="text-xl font-semibold text-slate-800">Resumo do CRM</h2>
        <p className="text-sm text-muted-foreground">Visão geral do funil de relacionamento.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="shadow-sm border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Leads</CardTitle>
            <Users className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{totalLeads}</div>
            <p className="text-xs text-muted-foreground mt-1">Potenciais negócios</p>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Clientes Ativos</CardTitle>
            <Briefcase className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{totalActiveClients}</div>
            <p className="text-xs text-muted-foreground mt-1">Contratos fechados</p>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-slate-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inativos</CardTitle>
            <AlertCircle className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-600">{totalInactive}</div>
            <p className="text-xs text-muted-foreground mt-1">Relacionamentos inativos</p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 mb-4">
        <h2 className="text-xl font-semibold text-slate-800">Resumo de Contratos</h2>
      </div>

      {filteredContracts.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center bg-white border border-dashed rounded-xl h-[400px]">
          <Briefcase className="h-12 w-12 text-slate-300 mb-4" />
          <h3 className="text-lg font-semibold text-slate-900">Nenhum contrato encontrado</h3>
          <p className="text-slate-500 max-w-sm mt-2">Não há dados para os filtros selecionados.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col shadow-sm border-slate-200">
            <CardHeader>
              <CardTitle>Progresso de Execução (%)</CardTitle>
              <CardDescription>
                Distribuição entre o valor executado e o saldo restante
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 min-h-[300px] flex items-center justify-center">
              {totalContracted === 0 ? (
                <p className="text-muted-foreground">Sem valores financeiros informados.</p>
              ) : (
                <ChartContainer config={executionChartConfig} className="h-[250px] w-full">
                  <PieChart>
                    <Pie
                      data={executionChartData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={60}
                      outerRadius={80}
                    >
                      {executionChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <ChartTooltip
                      content={
                        <ChartTooltipContent formatter={(val) => formatCurrency(Number(val))} />
                      }
                    />
                  </PieChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>
          <Card className="flex flex-col shadow-sm border-slate-200">
            <CardHeader>
              <CardTitle>Carga de Trabalho por RT</CardTitle>
              <CardDescription>
                Quantidade de contratos atribuídos a cada Responsável Técnico
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 min-h-[300px]">
              <ChartContainer config={workloadChartConfig} className="h-[250px] w-full">
                <BarChart data={workloadData} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="rt" tickLine={false} axisLine={false} tickMargin={10} />
                  <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
