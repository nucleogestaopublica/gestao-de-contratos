import { useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Edit2,
  Download,
  Building,
  Calendar,
  DollarSign,
  FileText,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import useContractsStore from '@/stores/use-contracts-store'
import { formatBRL, formatDate } from '@/lib/formatters'
import { StatusBadge } from '@/components/StatusBadge'

export default function ContractDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { contracts } = useContractsStore()

  const contract = useMemo(() => contracts.find((c) => c.id === id), [id, contracts])

  if (!contract) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <h2 className="text-2xl font-bold text-slate-800">Contrato não encontrado</h2>
        <Button onClick={() => navigate('/contracts')}>Voltar para lista</Button>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate('/contracts')}
            className="shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{contract.title}</h1>
              <StatusBadge status={contract.status} />
            </div>
            <p className="text-muted-foreground text-sm flex items-center gap-2 mt-1">
              <span>{contract.contractNumber}</span>
              <span>•</span>
              <span>{contract.category}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link to={`/contracts/${contract.id}/edit`}>
              <Edit2 className="mr-2 h-4 w-4" /> Editar
            </Link>
          </Button>
          <Button className="bg-blue-600 hover:bg-blue-700">
            <Download className="mr-2 h-4 w-4" /> Exportar PDF
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card className="shadow-subtle">
            <CardHeader className="bg-slate-50/50 border-b pb-4">
              <CardTitle className="text-lg">Detalhes do Contrato</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1">
                  <Building className="h-4 w-4" /> Parceiro
                </p>
                <p className="text-base font-semibold text-slate-900">{contract.partner}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1">
                  <DollarSign className="h-4 w-4" /> Valor Total
                </p>
                <p className="text-base font-semibold text-emerald-600">
                  {formatBRL(contract.value)}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1">
                  <Calendar className="h-4 w-4" /> Data de Início
                </p>
                <p className="text-base font-medium text-slate-900">
                  {formatDate(contract.startDate)}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1">
                  <Calendar className="h-4 w-4" /> Data de Vencimento
                </p>
                <p className="text-base font-medium text-slate-900">
                  {formatDate(contract.endDate)}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-subtle">
            <CardHeader className="bg-slate-50/50 border-b pb-4">
              <CardTitle className="text-lg">Documentos Anexados</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-100 p-2 rounded text-blue-700">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      contrato_assinado_final.pdf
                    </p>
                    <p className="text-xs text-slate-500">
                      Adicionado em {formatDate(contract.createdAt)} • 2.4 MB
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="icon">
                  <Download className="h-4 w-4 text-slate-500" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="shadow-subtle">
            <CardHeader className="bg-slate-50/50 border-b pb-4">
              <CardTitle className="text-lg">Histórico</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-6 border-l-2 border-slate-200 ml-3 pl-6 relative">
                {contract.status === 'active' ||
                contract.status === 'expired' ||
                contract.status === 'expiring_soon' ? (
                  <div className="relative">
                    <span className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full bg-blue-600 ring-4 ring-white" />
                    <p className="text-sm font-semibold text-slate-900">Contrato Assinado</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDate(contract.startDate)}
                    </p>
                  </div>
                ) : null}

                <div className="relative">
                  <span className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full bg-slate-300 ring-4 ring-white" />
                  <p className="text-sm font-medium text-slate-900">Rascunho Criado</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatDate(contract.createdAt)}
                  </p>
                </div>

                <div className="relative">
                  <span className="absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full bg-slate-200 ring-4 ring-white" />
                  <p className="text-sm font-medium text-slate-500">Início da Negociação</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Sistema</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
