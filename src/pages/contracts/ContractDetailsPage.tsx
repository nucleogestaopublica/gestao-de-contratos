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
  Download,
  Trash2,
  Upload,
  File as FileIcon,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { formatDate } from '@/lib/formatters'
import { StatusBadge } from '@/components/StatusBadge'
import { useToast } from '@/hooks/use-toast'
import { getContract, updateContract, ContractRecord } from '@/services/contracts'
import { createAuditLog } from '@/services/audit_logs'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/hooks/use-auth'
import { useRealtime } from '@/hooks/use-realtime'
import { extractFieldErrors, getErrorMessage } from '@/lib/pocketbase/errors'
import {
  createContractDocument,
  deleteContractDocument,
  getContractDocuments,
  ContractDocumentRecord,
} from '@/services/contract_documents'

export default function ContractDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { user } = useAuth()

  const [contract, setContract] = useState<ContractRecord | null>(null)
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null)
  const [tempExecVal, setTempExecVal] = useState<number>(0)

  const [documents, setDocuments] = useState<ContractDocumentRecord[]>([])
  const [uploading, setUploading] = useState(false)
  const [docName, setDocName] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const canEdit = true

  const loadContract = async () => {
    if (!id) return
    try {
      setContract(await getContract(id))
    } catch (e) {
      console.error(e)
    }
  }

  const loadDocuments = async () => {
    if (!id) return
    try {
      setDocuments(await getContractDocuments(id))
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadContract()
    loadDocuments()
  }, [id])

  useRealtime('contracts', (e) => {
    if (e.record.id === id) loadContract()
  })
  useRealtime('contract_documents', (e) => {
    if (e.record.contract === id) loadDocuments()
  })

  if (!contract)
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <h2 className="text-2xl font-bold text-slate-800">Carregando...</h2>
      </div>
    )

  let totalPlanned = 0
  let totalExecuted = 0
  contract.services?.forEach((s) => {
    totalPlanned += s.totalQuantity
    totalExecuted += s.executedQuantity
  })
  const overallPct = totalPlanned > 0 ? Math.round((totalExecuted / totalPlanned) * 100) : 0

  const handleSaveEdit = async (serviceId: string, maxVal: number) => {
    let finalVal = tempExecVal
    if (finalVal < 0) finalVal = 0
    if (finalVal > maxVal) finalVal = maxVal
    const newServices = contract.services.map((s) =>
      s.id === serviceId ? { ...s, executedQuantity: finalVal } : s,
    )
    try {
      await updateContract(contract.id, { services: newServices })
      if (user)
        await createAuditLog({
          user: user.id,
          action: 'Lançar Execução',
          resource: contract.contract_number,
        })
      setEditingServiceId(null)
      toast({ title: 'Atualizado', description: 'Progresso atualizado.' })
    } catch (e) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Falha ao atualizar.' })
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile || !docName.trim() || !id) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('contract', id)
      formData.append('name', docName)
      formData.append('file', selectedFile)
      await createContractDocument(formData)
      if (user)
        await createAuditLog({
          user: user.id,
          action: 'Upload Documento',
          resource: contract.contract_number,
          details: docName,
        })
      toast({ title: 'Sucesso', description: 'Documento enviado.' })
      setDocName('')
      setSelectedFile(null)
      const fileInput = document.getElementById('file-upload') as HTMLInputElement
      if (fileInput) fileInput.value = ''
    } catch (error) {
      const fieldErrors = extractFieldErrors(error)
      const desc =
        Object.keys(fieldErrors).length > 0
          ? Object.values(fieldErrors).join(', ')
          : getErrorMessage(error)
      toast({ variant: 'destructive', title: 'Erro de Validação', description: desc })
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteDoc = async (docId: string, name: string) => {
    if (!confirm(`Deseja excluir o documento "${name}"?`)) return
    try {
      await deleteContractDocument(docId)
      if (user)
        await createAuditLog({
          user: user.id,
          action: 'Excluir Documento',
          resource: contract.contract_number,
          details: name,
        })
      toast({ title: 'Sucesso', description: 'Documento excluído.' })
    } catch (error) {
      toast({ variant: 'destructive', title: 'Erro', description: getErrorMessage(error) })
    }
  }

  const fileUrl = contract.pdf_file ? pb.files.getURL(contract, contract.pdf_file) : null

  return (
    <div className="max-w-7xl mx-auto pb-12 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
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
          <Button variant="outline" asChild>
            <Link to={`/contracts/${contract.id}/edit`}>
              <Edit2 className="mr-2 h-4 w-4" /> Editar
            </Link>
          </Button>
        )}
      </div>

      <Tabs defaultValue="details" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-[400px] mb-6">
          <TabsTrigger value="details">Detalhes e Serviços</TabsTrigger>
          <TabsTrigger value="documents">Documentos</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-6 pt-2">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card className="shadow-subtle border-slate-200">
                <CardHeader className="bg-slate-50/50 border-b pb-4">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Activity className="h-5 w-5 text-blue-600" /> Progresso Físico dos Serviços
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 overflow-x-auto">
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
                  <Table className="min-w-[600px]">
                    <TableHeader className="bg-slate-50">
                      <TableRow>
                        <TableHead>Serviço / Descrição</TableHead>
                        <TableHead className="text-right">Qtd. Total</TableHead>
                        <TableHead className="text-right">Executada</TableHead>
                        <TableHead className="text-center w-[120px]">% Execução</TableHead>
                        {canEdit && <TableHead className="text-right w-[150px]">Ações</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {contract.services?.map((service) => {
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
                                    variant="outline"
                                    size="sm"
                                    className="h-8"
                                    onClick={() => {
                                      setEditingServiceId(service.id)
                                      setTempExecVal(service.executedQuantity)
                                    }}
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
                    <p className="text-base font-semibold text-slate-900">
                      {contract.expand?.client_relation?.name || contract.client}
                    </p>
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
        </TabsContent>

        <TabsContent value="documents" className="space-y-6 pt-2">
          {canEdit && (
            <Card className="shadow-subtle border-slate-200">
              <CardHeader>
                <CardTitle>Adicionar Documento</CardTitle>
                <CardDescription>
                  Faça upload de PDFs, imagens ou planilhas referentes a este contrato.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpload} className="flex flex-col sm:flex-row items-end gap-4">
                  <div className="space-y-2 flex-1 w-full">
                    <Label htmlFor="doc-name">Nome do Documento</Label>
                    <Input
                      id="doc-name"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      placeholder="Ex: Termo de Aditivo"
                      required
                    />
                  </div>
                  <div className="space-y-2 flex-1 w-full">
                    <Label htmlFor="file-upload">Arquivo</Label>
                    <Input
                      id="file-upload"
                      type="file"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      accept=".pdf,.jpg,.jpeg,.png,.xlsx,.docx"
                      required
                    />
                  </div>
                  <Button type="submit" disabled={uploading} className="w-full sm:w-auto">
                    {uploading ? (
                      'Enviando...'
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" /> Fazer Upload
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Arquivo</TableHead>
                  <TableHead>Data de Upload</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      Nenhum documento anexado a este contrato.
                    </TableCell>
                  </TableRow>
                ) : (
                  documents.map((doc) => (
                    <TableRow key={doc.id}>
                      <TableCell className="font-medium text-slate-900">{doc.name}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <FileIcon className="h-4 w-4 text-blue-500" />
                          {doc.file}
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-500 text-sm">
                        {formatDate(doc.created)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" asChild className="h-8">
                            <a
                              href={pb.files.getURL(doc, doc.file)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Download className="h-3 w-3 mr-2" /> Baixar
                            </a>
                          </Button>
                          {canEdit && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                              onClick={() => handleDeleteDoc(doc.id, doc.name)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
