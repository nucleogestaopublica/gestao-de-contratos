import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft,
  Edit2,
  Building,
  Calendar,
  FileText,
  Activity,
  Plus,
  Minus,
  Save,
  User as UserIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/formatters'
import { StatusBadge } from '@/components/StatusBadge'
import { useToast } from '@/hooks/use-toast'
import { getContract, updateContract, ContractRecord } from '@/services/contracts'
import { createAuditLog } from '@/services/audit_logs'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/hooks/use-auth'
import { useRealtime } from '@/hooks/use-realtime'

export default function ContractDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { user } = useAuth()

  const [contract, setContract] = useState<ContractRecord | null>(null)
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null)
  const [tempExecVal, setTempExecVal] = useState<number>(0)

  const canEdit = true

  const loadContract = async () => {
    if (!id) return
    try {
      const data = await getContract(id)
      setContract(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadContract()
  }, [id])
  useRealtime('contracts', (e) => {
    if (e.record.id === id) loadContract()
  })

  if (!contract) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <h2 className="text-2xl font-bold text-slate-800">Carregando...</h2>
      </div>
    )
  }

  let totalPlanned = 0
  let totalExecuted = 0
  contract.services?.forEach((s) => {
    totalPlanned += s.totalQuantity
    totalExecuted += s.executedQuantity
  })
  const overallPct = totalPlanned > 0 ? Math.round((totalExecuted / totalPlanned) * 100) : 0

  const handleStartEdit = (serviceId: string, currentVal: number) => {
    setEditingServiceId(serviceId)
    setTempExecVal(currentVal)
  }

  const handleSaveEdit = async (serviceId: string, maxVal: number) => {
    let finalVal = tempExecVal
    if (finalVal < 0) finalVal = 0
    if (finalVal > maxVal) finalVal = maxVal

    const newServices = contract.services.map((s) =>
      s.id === serviceId ? { ...s, executedQuantity: finalVal } : s,
    )
    try {
      await updateContract(contract.id, { services: newServices })
      if (user) {
        await createAuditLog({
          user: user.id,
          action: 'Lançar Execução',
          resource: contract.contract_number,
        })
      }
      setEditingServiceId(null)
      toast({ title: 'Atualizado', description: 'Progresso do serviço atualizado com sucesso.' })
    } catch (e) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Falha ao atualizar progresso.' })
    }
  }

  const fileUrl = contract.pdf_file ? pb.files.getURL(contract, contract.pdf_file) : null

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 animate-fade-in">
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
              <StatusBadge status={contract.status as any} />
            </div>
            <p className="text-muted-foreground text-sm flex items-center gap-2 mt-1 font-medium">
              <span>{contract.contract_number}</span>
              <span>•</span>
              <span>{contract.contracted_company}</span>
            </p>
          </div>
        </div>
        {canEdit && (
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link to={`/contracts/${contract.id}/edit`}>
                <Edit2 className="mr-2 h-4 w-4" /> Editar
              </Link>
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-subtle border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-600" /> Progresso Físico dos Serviços
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-8 overflow-x-auto">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-6">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-sm font-semibold text-slate-700 uppercase tracking-wider">
                    Progresso Geral
                  </span>
                  <span className="text-xl font-bold text-blue-700">{overallPct}%</span>
                </div>
                <Progress value={overallPct} className="h-3 bg-slate-200" />
                <p className="text-xs text-slate-500 mt-2 text-right">
                  {totalExecuted} executados de {totalPlanned} totais
                </p>
              </div>

              <div className="space-y-6 min-w-[600px]">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead>Serviço / Descrição</TableHead>
                      <TableHead className="text-right">Qtd. Contratada</TableHead>
                      <TableHead className="text-right">Qtd. Executada</TableHead>
                      <TableHead className="text-right">Restante</TableHead>
                      <TableHead className="text-center w-[120px]">% Execução</TableHead>
                      {canEdit && <TableHead className="text-right w-[150px]">Ações</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contract.services?.map((service) => {
                      const remaining = service.totalQuantity - service.executedQuantity
                      const pct = Math.round(
                        (service.executedQuantity / service.totalQuantity) * 100,
                      )
                      const isEditing = editingServiceId === service.id
                      return (
                        <TableRow key={service.id}>
                          <TableCell className="font-medium text-slate-900">
                            {service.description}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {service.totalQuantity}
                          </TableCell>
                          <TableCell className="text-right">{service.executedQuantity}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant="secondary">{remaining}</Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex flex-col items-center justify-center gap-1.5">
                              <span className="text-xs font-semibold text-slate-700">{pct}%</span>
                              <Progress value={pct} className="h-2 w-full" />
                            </div>
                          </TableCell>
                          {canEdit && (
                            <TableCell className="text-right">
                              {isEditing ? (
                                <div className="flex items-center justify-end gap-1 bg-white border rounded shadow-sm p-1 w-max ml-auto">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6"
                                    onClick={() => setTempExecVal(Math.max(0, tempExecVal - 1))}
                                  >
                                    <Minus className="h-3 w-3" />
                                  </Button>
                                  <span className="w-8 text-center text-sm font-semibold">
                                    {tempExecVal}
                                  </span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6"
                                    onClick={() =>
                                      setTempExecVal(
                                        Math.min(service.totalQuantity, tempExecVal + 1),
                                      )
                                    }
                                  >
                                    <Plus className="h-3 w-3" />
                                  </Button>
                                  <Separator orientation="vertical" className="h-4 mx-1" />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6 text-emerald-600"
                                    onClick={() =>
                                      handleSaveEdit(service.id, service.totalQuantity)
                                    }
                                  >
                                    <Save className="h-3 w-3" />
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-8"
                                  onClick={() =>
                                    handleStartEdit(service.id, service.executedQuantity)
                                  }
                                >
                                  Lançar
                                </Button>
                              )}
                            </TableCell>
                          )}
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="shadow-subtle">
            <CardHeader className="bg-slate-50/50 border-b pb-4">
              <CardTitle className="text-lg">Informações do Contrato</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1">
                  <Building className="h-4 w-4" /> Cliente
                </p>
                <p className="text-base font-semibold text-slate-900">{contract.client}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1">
                  <UserIcon className="h-4 w-4" /> Responsável Técnico
                </p>
                <p className="text-base font-semibold text-slate-900">
                  {contract.technical_responsible}
                </p>
              </div>
              <Separator />
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1">
                  <FileText className="h-4 w-4" /> Objeto
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{contract.object}</p>
              </div>
              <Separator />
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-500 flex items-center gap-1">
                  <FileText className="h-4 w-4" /> Documento Anexo
                </p>
                {fileUrl ? (
                  <Button variant="outline" size="sm" asChild className="w-full justify-start mt-2">
                    <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                      <FileText className="h-4 w-4 mr-2" /> Visualizar PDF
                    </a>
                  </Button>
                ) : (
                  <p className="text-sm text-slate-500 italic mt-1">Nenhum documento anexado.</p>
                )}
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-500 flex items-center gap-1">
                    <Calendar className="h-4 w-4" /> Início
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {formatDate(contract.start_date)}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-500 flex items-center gap-1">
                    <Calendar className="h-4 w-4" /> Vencimento
                  </p>
                  <p className="text-sm font-medium text-slate-900">
                    {formatDate(contract.validity_end)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
