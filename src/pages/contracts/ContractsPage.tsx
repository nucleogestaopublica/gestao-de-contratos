import { useState, useMemo, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Plus,
  Search,
  MoreHorizontal,
  Eye,
  Edit2,
  FileDown,
  FileText,
  Trash2,
  Download,
  ChevronDown,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { INTERNAL_COMPANIES } from '@/stores/use-contracts-store'
import { formatDate } from '@/lib/formatters'
import { StatusBadge } from '@/components/StatusBadge'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { ContractRecord, getContracts, deleteContract, updateContract } from '@/services/contracts'
import { createAuditLog } from '@/services/audit_logs'
import { useRealtime } from '@/hooks/use-realtime'
import { useAuth } from '@/hooks/use-auth'

function ResponsibleCell({
  contract,
  onUpdate,
}: {
  contract: ContractRecord
  onUpdate: (id: string, newVal: string, oldVal: string) => void
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [val, setVal] = useState(contract.technical_responsible)

  const handleSave = () => {
    const trimmed = val.trim()
    if (trimmed && trimmed !== contract.technical_responsible) {
      onUpdate(contract.id, trimmed, contract.technical_responsible)
    } else {
      setVal(contract.technical_responsible)
    }
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
        <Input
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="h-8 w-[160px] text-xs px-2"
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSave()
            if (e.key === 'Escape') {
              setVal(contract.technical_responsible)
              setIsEditing(false)
            }
          }}
          onBlur={handleSave}
        />
      </div>
    )
  }

  return (
    <div
      className="group flex items-center gap-2 cursor-pointer rounded py-1 px-1.5 -ml-1.5 hover:bg-slate-100 transition-colors"
      onClick={(e) => {
        e.stopPropagation()
        setIsEditing(true)
      }}
      title="Clique para editar"
    >
      <span className="text-slate-700 text-sm font-medium">{contract.technical_responsible}</span>
      <Edit2 className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 text-slate-400" />
    </div>
  )
}

export default function ContractsPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { user } = useAuth()

  const [contracts, setContracts] = useState<ContractRecord[]>([])
  const canEdit = true
  const canDelete = true

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [companyFilter, setCompanyFilter] = useState<string[]>([])
  const [responsibleFilter, setResponsibleFilter] = useState<string>('all')

  const loadContracts = async () => {
    try {
      const data = await getContracts()
      setContracts(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadContracts()
  }, [])

  useRealtime('contracts', () => {
    loadContracts()
  })

  const uniqueResponsibles = useMemo(() => {
    return Array.from(new Set(contracts.map((c) => c.technical_responsible))).sort()
  }, [contracts])

  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      const clientName = c.expand?.client_relation?.name || c.client || ''
      const matchSearch =
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        clientName.toLowerCase().includes(search.toLowerCase()) ||
        c.object.toLowerCase().includes(search.toLowerCase()) ||
        c.technical_responsible.toLowerCase().includes(search.toLowerCase())
      const matchStatus = statusFilter === 'all' || c.status === statusFilter
      const matchCompany =
        companyFilter.length === 0 || companyFilter.includes(c.contracted_company)
      const matchResponsible =
        responsibleFilter === 'all' || c.technical_responsible === responsibleFilter
      return matchSearch && matchStatus && matchCompany && matchResponsible
    })
  }, [contracts, search, statusFilter, companyFilter, responsibleFilter])

  const workloadData = useMemo(() => {
    const counts: Record<string, number> = {}
    contracts.forEach((c) => {
      if (c.status === 'active' || c.status === 'expiring_soon') {
        counts[c.technical_responsible] = (counts[c.technical_responsible] || 0) + 1
      }
    })
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [contracts])

  const chartConfig = {
    count: {
      label: 'Contratos Ativos',
      color: 'hsl(var(--primary))',
    },
  }

  const handleDelete = async (id: string, contractNumber: string) => {
    if (window.confirm('Tem certeza que deseja excluir este contrato?')) {
      await deleteContract(id)
      if (user) {
        await createAuditLog({
          user: user.id,
          action: 'Excluir Contrato',
          resource: contractNumber,
        })
      }
      toast({
        title: 'Contrato excluído',
        description: 'O contrato foi removido com sucesso.',
      })
    }
  }

  const handleUpdateResponsible = async (id: string, newVal: string, oldVal: string) => {
    try {
      const contract = contracts.find((c) => c.id === id)
      await updateContract(id, { technical_responsible: newVal })
      if (user && contract) {
        await createAuditLog({
          user: user.id,
          action: 'Atualizar Responsável Técnico',
          resource: contract.contract_number,
          details: `Alterado de ${oldVal} para ${newVal}`,
        })
      }
      toast({ title: 'Responsável atualizado com sucesso' })
    } catch (e) {
      toast({ title: 'Erro ao atualizar', variant: 'destructive' })
      loadContracts()
    }
  }

  const handleExport = (format: 'csv' | 'excel') => {
    const headers = [
      'Empresa Contratada',
      'Cliente',
      'Objeto',
      'Vigência',
      'Responsável Técnico',
      'Tipos de Serviço/Quantitativos',
      'Saldo Executado',
      'Saldo a Executar',
    ]

    const rows = filteredContracts.map((c) => {
      let planned = 0
      let executed = 0
      const servicesText =
        c.services?.map((s) => `${s.description}: ${s.totalQuantity}`).join(' | ') || ''

      c.services?.forEach((s) => {
        planned += s.totalQuantity
        executed += s.executedQuantity
      })

      const remaining = planned - executed
      const vigencia = `${formatDate(c.start_date)} a ${formatDate(c.validity_end)}`

      const clientName = c.expand?.client_relation?.name || c.client || ''
      return [
        c.contracted_company,
        clientName,
        `${c.contract_number} - ${c.title}`,
        vigencia,
        c.technical_responsible,
        servicesText,
        executed.toString(),
        remaining.toString(),
      ]
    })

    const escapeCSV = (str: string) => `"${str.replace(/"/g, '""')}"`
    let content = ''
    let mimeType = ''
    let filename = ''

    if (format === 'csv') {
      const csvContent = [headers, ...rows].map((row) => row.map(escapeCSV).join(',')).join('\n')
      content = '\uFEFF' + csvContent
      mimeType = 'text/csv;charset=utf-8;'
      filename = 'contratos.csv'
    } else {
      const tableRows = [headers, ...rows]
        .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
        .join('')
      content = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head><meta charset="utf-8"></head>
        <body><table>${tableRows}</table></body>
        </html>
      `
      mimeType = 'application/vnd.ms-excel;charset=utf-8;'
      filename = 'contratos.xls'
    }

    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    toast({
      title: 'Exportação concluída',
      description: `O arquivo foi gerado no formato ${format.toUpperCase()}.`,
    })
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Gestão de Contratos</h1>
          <p className="text-muted-foreground mt-1">Acompanhe a execução física e os prazos.</p>
        </div>
        <div className="flex flex-wrap w-full sm:w-auto gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="shadow-sm flex-1 sm:flex-none">
                <Download className="mr-2 h-4 w-4" /> Exportar
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[180px]">
              <DropdownMenuItem onClick={() => handleExport('csv')}>
                Exportar como CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport('excel')}>
                Exportar como Excel
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {canEdit && (
            <Button asChild className="bg-blue-600 hover:bg-blue-700 shadow-md flex-1 sm:flex-none">
              <Link to="/contracts/new">
                <Plus className="mr-2 h-4 w-4" /> Novo Contrato
              </Link>
            </Button>
          )}
        </div>
      </div>

      {workloadData.length > 0 && (
        <div className="bg-card border rounded-lg shadow-sm p-5">
          <h2 className="text-sm font-semibold mb-4 text-slate-800 uppercase tracking-wide">
            Distribuição de Carga de Trabalho (Contratos Ativos)
          </h2>
          <ChartContainer config={chartConfig} className="h-[220px] w-full">
            <BarChart data={workloadData} margin={{ top: 10, right: 10, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="name"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                fontSize={12}
              />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey="count"
                fill="var(--color-count)"
                radius={[4, 4, 0, 0]}
                maxBarSize={60}
              />
            </BarChart>
          </ChartContainer>
        </div>
      )}

      <div className="bg-card border rounded-lg shadow-sm">
        <div className="p-4 border-b flex flex-col md:flex-row gap-4 items-center bg-slate-50/50 rounded-t-lg">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por título, cliente..."
              className="pl-9 bg-white"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-col sm:flex-row w-full md:w-auto gap-2 md:ml-auto">
            <Select value={responsibleFilter} onValueChange={setResponsibleFilter}>
              <SelectTrigger className="w-full sm:w-[200px] bg-white">
                <SelectValue placeholder="Responsável Técnico" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos Responsáveis</SelectItem>
                {uniqueResponsibles.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[150px] bg-white">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos Status</SelectItem>
                <SelectItem value="active">Ativo</SelectItem>
                <SelectItem value="expiring_soon">Vence em Breve</SelectItem>
                <SelectItem value="expired">Vencido</SelectItem>
                <SelectItem value="draft">Rascunho</SelectItem>
              </SelectContent>
            </Select>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full sm:w-[220px] justify-between bg-white font-normal"
                >
                  <span className="truncate">
                    {companyFilter.length === 0
                      ? 'Todas as Empresas'
                      : `${companyFilter.length} empresa(s) selecionada(s)`}
                  </span>
                  <ChevronDown className="h-4 w-4 opacity-50 flex-shrink-0" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-[240px]" align="end">
                {INTERNAL_COMPANIES.map((company) => (
                  <DropdownMenuCheckboxItem
                    key={company}
                    checked={companyFilter.includes(company)}
                    onCheckedChange={(checked) => {
                      if (checked) setCompanyFilter([...companyFilter, company])
                      else setCompanyFilter(companyFilter.filter((c) => c !== company))
                    }}
                  >
                    {company}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {filteredContracts.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <div className="h-20 w-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <Search className="h-10 w-10 text-slate-300" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">Nenhum contrato encontrado</h3>
            <p className="text-muted-foreground mt-1 mb-6">
              Tente ajustar os filtros ou crie um novo.
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setSearch('')
                setStatusFilter('all')
                setCompanyFilter([])
                setResponsibleFilter('all')
              }}
            >
              Limpar Filtros
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/50 hover:bg-slate-50/50">
                <TableHead className="font-semibold text-slate-900">Empresa Contratada</TableHead>
                <TableHead className="font-semibold text-slate-900">Cliente</TableHead>
                <TableHead className="font-semibold text-slate-900">Objeto</TableHead>
                <TableHead className="font-semibold text-slate-900">Vigência</TableHead>
                <TableHead className="font-semibold text-slate-900">Responsável Técnico</TableHead>
                <TableHead className="font-semibold text-slate-900 w-[180px]">
                  Execução Física
                </TableHead>
                <TableHead className="font-semibold text-slate-900">Status</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredContracts.map((contract) => {
                let planned = 0
                let executed = 0
                contract.services?.forEach((s) => {
                  planned += s.totalQuantity
                  executed += s.executedQuantity
                })
                const pct = planned > 0 ? Math.round((executed / planned) * 100) : 0

                const fileUrl = contract.pdf_file
                  ? pb.files.getURL(contract, contract.pdf_file)
                  : null

                return (
                  <TableRow
                    key={contract.id}
                    className="group cursor-pointer"
                    onClick={() => navigate(`/contracts/${contract.id}`)}
                  >
                    <TableCell className="text-slate-600 text-sm">
                      {contract.contracted_company}
                    </TableCell>
                    <TableCell className="text-slate-600 font-medium">
                      {contract.expand?.client_relation?.name || contract.client}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-medium text-slate-900">{contract.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {contract.contract_number}
                          </div>
                        </div>
                        {fileUrl && (
                          <a
                            href={fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-400 hover:text-blue-600 transition-colors shrink-0 mt-0.5"
                            onClick={(e) => e.stopPropagation()}
                            title="Ver documento PDF"
                          >
                            <FileText className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-slate-600 text-sm whitespace-nowrap">
                      {formatDate(contract.start_date)} a<br />
                      {formatDate(contract.validity_end)}
                    </TableCell>
                    <TableCell>
                      <ResponsibleCell contract={contract} onUpdate={handleUpdateResponsible} />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1.5 mt-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-medium">
                            {executed} / {planned} itens
                          </span>
                          <span className="font-bold text-slate-700">{pct}%</span>
                        </div>
                        <Progress value={pct} className="h-1.5" />
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={contract.status as any} />
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <span className="sr-only">Abrir menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[160px]">
                          <DropdownMenuLabel>Ações</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => navigate(`/contracts/${contract.id}`)}>
                            <Eye className="mr-2 h-4 w-4 text-slate-500" /> Ver Detalhes
                          </DropdownMenuItem>
                          {canEdit && (
                            <DropdownMenuItem
                              onClick={() => navigate(`/contracts/${contract.id}/edit`)}
                            >
                              <Edit2 className="mr-2 h-4 w-4 text-blue-500" /> Editar
                            </DropdownMenuItem>
                          )}
                          {fileUrl && (
                            <DropdownMenuItem asChild>
                              <a
                                href={fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="cursor-pointer flex items-center w-full"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <FileText className="mr-2 h-4 w-4 text-blue-500" /> Ver Arquivo PDF
                              </a>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem>
                            <FileDown className="mr-2 h-4 w-4 text-slate-500" /> Relatório PDF
                          </DropdownMenuItem>
                          {canDelete && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleDelete(contract.id, contract.contract_number)}
                                className="text-rose-600 focus:text-rose-600 focus:bg-rose-50"
                              >
                                <Trash2 className="mr-2 h-4 w-4" /> Excluir
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}
