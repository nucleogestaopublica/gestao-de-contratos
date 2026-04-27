import { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, MoreHorizontal, Eye, Edit2, FileDown, Trash2 } from 'lucide-react'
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
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import useContractsStore, { INTERNAL_COMPANIES } from '@/stores/use-contracts-store'
import { formatDate } from '@/lib/formatters'
import { StatusBadge } from '@/components/StatusBadge'
import { useToast } from '@/hooks/use-toast'

export default function ContractsPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { contracts, deleteContract } = useContractsStore()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [companyFilter, setCompanyFilter] = useState<string>('all')

  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      const matchSearch =
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.client.toLowerCase().includes(search.toLowerCase()) ||
        c.objectDescription.toLowerCase().includes(search.toLowerCase())
      const matchStatus = statusFilter === 'all' || c.status === statusFilter
      const matchCompany = companyFilter === 'all' || c.contractedCompany === companyFilter
      return matchSearch && matchStatus && matchCompany
    })
  }, [contracts, search, statusFilter, companyFilter])

  const handleDelete = (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir este contrato?')) {
      deleteContract(id)
      toast({
        title: 'Contrato excluído',
        description: 'O contrato foi removido com sucesso.',
      })
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Gestão de Contratos</h1>
          <p className="text-muted-foreground mt-1">Acompanhe a execução física e os prazos.</p>
        </div>
        <Button asChild className="bg-blue-600 hover:bg-blue-700 shadow-md">
          <Link to="/contracts/new">
            <Plus className="mr-2 h-4 w-4" /> Novo Contrato
          </Link>
        </Button>
      </div>

      <div className="bg-card border rounded-lg shadow-sm">
        <div className="p-4 border-b flex flex-col sm:flex-row gap-4 items-center bg-slate-50/50 rounded-t-lg">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por título, cliente ou objeto..."
              className="pl-9 bg-white"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex w-full sm:w-auto gap-2 ml-auto">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px] bg-white">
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
            <Select value={companyFilter} onValueChange={setCompanyFilter}>
              <SelectTrigger className="w-[180px] bg-white">
                <SelectValue placeholder="Empresa Contratada" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Empresas</SelectItem>
                {INTERNAL_COMPANIES.map((company) => (
                  <SelectItem key={company} value={company}>
                    {company}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
                setCompanyFilter('all')
              }}
            >
              Limpar Filtros
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/50 hover:bg-slate-50/50">
                <TableHead className="font-semibold text-slate-900">Contrato</TableHead>
                <TableHead className="font-semibold text-slate-900">Cliente</TableHead>
                <TableHead className="font-semibold text-slate-900">Empresa Contratada</TableHead>
                <TableHead className="font-semibold text-slate-900">Vigência</TableHead>
                <TableHead className="font-semibold text-slate-900 w-[200px]">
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
                contract.services.forEach((s) => {
                  planned += s.totalQuantity
                  executed += s.executedQuantity
                })
                const pct = planned > 0 ? Math.round((executed / planned) * 100) : 0

                return (
                  <TableRow
                    key={contract.id}
                    className="group cursor-pointer"
                    onClick={() => navigate(`/contracts/${contract.id}`)}
                  >
                    <TableCell>
                      <div className="font-medium text-slate-900">{contract.title}</div>
                      <div className="text-xs text-muted-foreground">{contract.contractNumber}</div>
                    </TableCell>
                    <TableCell className="text-slate-600 font-medium">{contract.client}</TableCell>
                    <TableCell className="text-slate-600 text-sm">
                      {contract.contractedCompany}
                    </TableCell>
                    <TableCell className="text-slate-600 text-sm whitespace-nowrap">
                      {formatDate(contract.startDate)} a<br />
                      {formatDate(contract.endDate)}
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
                      <StatusBadge status={contract.status} />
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
                          <DropdownMenuItem
                            onClick={() => navigate(`/contracts/${contract.id}/edit`)}
                          >
                            <Edit2 className="mr-2 h-4 w-4 text-blue-500" /> Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <FileDown className="mr-2 h-4 w-4 text-slate-500" /> Relatório PDF
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDelete(contract.id)}
                            className="text-rose-600 focus:text-rose-600 focus:bg-rose-50"
                          >
                            <Trash2 className="mr-2 h-4 w-4" /> Excluir
                          </DropdownMenuItem>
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
