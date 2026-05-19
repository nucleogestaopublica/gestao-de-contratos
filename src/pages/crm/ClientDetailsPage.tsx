import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  FileText,
  Activity,
  Hash,
  AlertCircle,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { getClient, ClientRecord } from '@/services/clients'
import { useRealtime } from '@/hooks/use-realtime'
import { formatDate } from '@/lib/formatters'

export default function ClientDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [client, setClient] = useState<ClientRecord | null>(null)
  const [loading, setLoading] = useState(true)

  const loadClient = async () => {
    if (!id) return
    try {
      const data = await getClient(id)
      setClient(data)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadClient()
  }, [id])

  useRealtime('clients', (e) => {
    if (e.record.id === id) {
      loadClient()
    }
  })

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <Skeleton className="h-12 w-1/3" />
        <div className="grid gap-6 md:grid-cols-3">
          <Skeleton className="h-64 md:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    )
  }

  if (!client) {
    return (
      <div className="max-w-5xl mx-auto text-center py-20">
        <AlertCircle className="mx-auto h-12 w-12 text-slate-400 mb-4" />
        <h2 className="text-xl font-semibold">Cliente não encontrado</h2>
        <Button variant="link" onClick={() => navigate('/partners')}>
          Voltar para lista
        </Button>
      </div>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Lead':
        return 'bg-amber-100 text-amber-800 border-amber-200'
      case 'Client':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200'
      case 'Inactive':
        return 'bg-slate-100 text-slate-800 border-slate-200'
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'Lead':
        return 'Lead'
      case 'Client':
        return 'Cliente Ativo'
      case 'Inactive':
        return 'Inativo'
      default:
        return status
    }
  }

  const isNextActionOverdue = client.next_action_date
    ? new Date(client.next_action_date) < new Date()
    : false

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/partners')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">{client.name}</h1>
            {client.legal_name && <p className="text-muted-foreground">{client.legal_name}</p>}
          </div>
        </div>
        <div className="sm:ml-auto flex gap-2">
          <Badge variant="outline" className={getStatusColor(client.relationship_status || 'Lead')}>
            {getStatusLabel(client.relationship_status || 'Lead')}
          </Badge>
          <Badge variant="outline">{client.type === 'Client' ? 'Empresa' : 'Parceiro'}</Badge>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Main Details */}
        <div className="space-y-6 md:col-span-2">
          <Card className="shadow-sm border-slate-200">
            <CardHeader className="pb-4 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-blue-500" />
                Dados do Cliente
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid sm:grid-cols-2 gap-y-6 gap-x-8">
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <Hash className="h-4 w-4" /> CNPJ/CPF
                  </span>
                  <p className="font-medium text-slate-800">{client.tax_id || '-'}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <Activity className="h-4 w-4" /> Origem do Lead
                  </span>
                  <p className="font-medium text-slate-800">{client.lead_source || '-'}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <Phone className="h-4 w-4" /> Telefone
                  </span>
                  <p className="font-medium text-slate-800">{client.phone || '-'}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <Mail className="h-4 w-4" /> E-mail
                  </span>
                  <p className="font-medium text-slate-800">{client.email || '-'}</p>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <MapPin className="h-4 w-4" /> Endereço
                  </span>
                  <p className="font-medium text-slate-800">{client.address || '-'}</p>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <span className="text-sm text-muted-foreground flex items-center gap-2">
                    <FileText className="h-4 w-4" /> Anotações CRM
                  </span>
                  <p className="font-medium text-slate-800 whitespace-pre-wrap">
                    {client.notes || 'Nenhuma anotação disponível.'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Actions */}
        <div className="space-y-6">
          <Card
            className={`shadow-sm border-2 ${isNextActionOverdue ? 'border-rose-200 bg-rose-50/30' : 'border-blue-200 bg-blue-50/30'}`}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar
                  className={`h-5 w-5 ${isNextActionOverdue ? 'text-rose-600' : 'text-blue-600'}`}
                />
                Próxima Ação
              </CardTitle>
            </CardHeader>
            <CardContent>
              {client.next_action_date ? (
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="text-xl font-bold text-slate-800">
                      {formatDate(client.next_action_date)}
                    </div>
                    {isNextActionOverdue && (
                      <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                        Atrasado
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {client.next_action_description || 'Sem descrição da ação.'}
                  </p>
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <Calendar className="mx-auto h-8 w-8 mb-2 opacity-20" />
                  <p className="text-sm">Nenhuma ação agendada</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-md text-slate-700">Último Contato</CardTitle>
            </CardHeader>
            <CardContent>
              {client.last_contact_date ? (
                <div className="flex items-center gap-2 text-slate-700">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{formatDate(client.last_contact_date)}</span>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum registro de contato prévio.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
