import { useState, useMemo, useEffect } from 'react'
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit2,
  Trash2,
  Users,
  UserPlus,
  Calendar as CalendarIcon,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'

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
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { useToast } from '@/hooks/use-toast'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/use-auth'
import { useRealtime } from '@/hooks/use-realtime'
import {
  ClientRecord,
  getClients,
  createClient,
  updateClient,
  deleteClient,
} from '@/services/clients'
import { createAuditLog } from '@/services/audit_logs'

const formSchema = z.object({
  name: z.string().min(3, 'Nome obrigatório'),
  legal_name: z.string().optional(),
  type: z.enum(['Client', 'Partner']),
  tax_id: z.string().optional(),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  phone: z.string().optional(),
  contact_person: z.string().optional(),
  address: z.string().optional(),
  status: z.enum(['Active', 'Inactive']),
  relationship_status: z.enum(['Lead', 'Client', 'Inactive']).optional(),
  lead_source: z.string().optional(),
  last_contact_date: z.string().optional(),
  next_action_date: z.string().optional(),
  next_action_description: z.string().optional(),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof formSchema>

function formatDate(dateStr?: string) {
  if (!dateStr) return '-'
  try {
    const d = new Date(dateStr.replace(' ', 'T'))
    if (isNaN(d.getTime())) return '-'
    return new Intl.DateTimeFormat('pt-BR').format(d)
  } catch {
    return '-'
  }
}

export default function ClientsPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { user } = useAuth()
  const [clients, setClients] = useState<ClientRecord[]>([])
  const [search, setSearch] = useState('')
  const [relStatusFilter, setRelStatusFilter] = useState('all')
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null)

  const loadClients = async () => {
    try {
      setClients(await getClients())
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadClients()
  }, [])
  useRealtime('clients', () => {
    loadClients()
  })

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { type: 'Client', status: 'Active', relationship_status: 'Lead' },
  })

  const handleOpenSheet = (client?: ClientRecord) => {
    setEditingClient(client || null)
    form.reset({
      name: client?.name || '',
      legal_name: client?.legal_name || '',
      type: client?.type || 'Client',
      tax_id: client?.tax_id || '',
      email: client?.email || '',
      phone: client?.phone || '',
      contact_person: client?.contact_person || '',
      address: client?.address || '',
      status: client?.status || 'Active',
      relationship_status: client?.relationship_status || 'Lead',
      lead_source: client?.lead_source || '',
      last_contact_date: client?.last_contact_date || '',
      next_action_date: client?.next_action_date || '',
      next_action_description: client?.next_action_description || '',
      notes: client?.notes || '',
    })
    setIsSheetOpen(true)
  }

  const onSubmit = async (values: FormValues) => {
    try {
      if (editingClient) {
        await updateClient(editingClient.id, values)
        if (user)
          await createAuditLog({
            user: user.id,
            action: 'Editar Registro CRM',
            resource: values.name,
          })
        toast({ title: 'Sucesso', description: 'Registro atualizado.' })
      } else {
        await createClient(values)
        if (user)
          await createAuditLog({
            user: user.id,
            action: 'Criar Registro CRM',
            resource: values.name,
          })
        toast({ title: 'Sucesso', description: 'Registro criado.' })
      }
      setIsSheetOpen(false)
    } catch (e) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Falha ao salvar registro.' })
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir ${name}?`)) return
    try {
      await deleteClient(id)
      if (user)
        await createAuditLog({ user: user.id, action: 'Excluir Registro CRM', resource: name })
      toast({ title: 'Sucesso', description: 'Registro excluído.' })
    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'O registro pode estar vinculado.',
      })
    }
  }

  const handleStatusChange = async (id: string, newStatus: any) => {
    try {
      await updateClient(id, { relationship_status: newStatus })
      toast({ title: 'Status atualizado' })
    } catch (e) {
      toast({ variant: 'destructive', title: 'Erro', description: 'Falha ao atualizar.' })
    }
  }

  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const matchSearch =
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        (c.tax_id && c.tax_id.includes(search))
      const matchStatus = relStatusFilter === 'all' || c.relationship_status === relStatusFilter
      return matchSearch && matchStatus
    })
  }, [clients, search, relStatusFilter])

  const totalLeads = useMemo(
    () => clients.filter((c) => c.relationship_status === 'Lead').length,
    [clients],
  )
  const activeClients = useMemo(
    () => clients.filter((c) => c.relationship_status === 'Client').length,
    [clients],
  )
  const actionsDueToday = useMemo(() => {
    const today = new Date().toISOString().substring(0, 10)
    return clients.filter(
      (c) => c.next_action_date && c.next_action_date.substring(0, 10) === today,
    ).length
  }, [clients])
  const convRate =
    totalLeads + activeClients > 0
      ? Math.round((activeClients / (totalLeads + activeClients)) * 100)
      : 0

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">CRM de Clientes</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie leads, conversões e o relacionamento da empresa.
          </p>
        </div>
        <Button
          onClick={() => handleOpenSheet()}
          className="bg-blue-600 hover:bg-blue-700 shadow-md"
        >
          <Plus className="mr-2 h-4 w-4" /> Novo Lead/Cliente
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total de Leads</CardTitle>
            <UserPlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalLeads}</div>
            <p className="text-xs text-muted-foreground mt-1">Potenciais negócios</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Clientes Ativos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeClients}</div>
            <p className="text-xs text-muted-foreground mt-1">Contratos fechados</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Ações Hoje</CardTitle>
            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{actionsDueToday}</div>
            <p className="text-xs text-muted-foreground mt-1">Follow-ups agendados</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Conversão</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="text-2xl font-bold">{convRate}%</div>
              <Progress value={convRate} className="h-2 w-full" />
            </div>
            <p className="text-xs text-muted-foreground mt-1">Leads para Clientes</p>
          </CardContent>
        </Card>
      </div>

      <div className="bg-card border rounded-lg shadow-sm">
        <div className="p-4 border-b flex flex-col md:flex-row gap-4 items-center bg-slate-50/50 rounded-t-lg">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou documento..."
              className="pl-9 bg-white"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-col sm:flex-row w-full md:w-auto gap-2 md:ml-auto">
            <Select value={relStatusFilter} onValueChange={setRelStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px] bg-white">
                <SelectValue placeholder="Fase do Funil" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Fases</SelectItem>
                <SelectItem value="Lead">Lead (Prospecto)</SelectItem>
                <SelectItem value="Client">Cliente Ativo</SelectItem>
                <SelectItem value="Inactive">Inativo</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50/50">
              <TableHead>Nome/Empresa</TableHead>
              <TableHead>Status CRM</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead>Último Contato</TableHead>
              <TableHead>Próxima Ação</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredClients.map((client) => (
              <TableRow
                key={client.id}
                className="group cursor-pointer"
                onClick={() => navigate(`/partners/${client.id}`)}
              >
                <TableCell>
                  <div className="font-medium">{client.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {client.contact_person || client.email || '-'}
                  </div>
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Select
                    value={client.relationship_status || 'Lead'}
                    onValueChange={(val) => handleStatusChange(client.id, val)}
                  >
                    <SelectTrigger
                      className={`h-7 w-[100px] text-xs font-semibold border-0 focus:ring-0 ${
                        client.relationship_status === 'Lead'
                          ? 'bg-amber-100 text-amber-800'
                          : client.relationship_status === 'Client'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Lead">Lead</SelectItem>
                      <SelectItem value="Client">Cliente</SelectItem>
                      <SelectItem value="Inactive">Inativo</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-sm text-slate-600">
                  {client.lead_source || '-'}
                </TableCell>
                <TableCell className="text-sm text-slate-600">
                  {formatDate(client.last_contact_date)}
                </TableCell>
                <TableCell>
                  <div className="text-sm font-medium">{formatDate(client.next_action_date)}</div>
                  <div className="text-xs text-muted-foreground truncate max-w-[150px]">
                    {client.next_action_description || '-'}
                  </div>
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation()
                          handleOpenSheet(client)
                        }}
                      >
                        <Edit2 className="mr-2 h-4 w-4 text-blue-500" /> Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDelete(client.id, client.name)
                        }}
                        className="text-rose-600"
                      >
                        <Trash2 className="mr-2 h-4 w-4" /> Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {filteredClients.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  Nenhum registro encontrado
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="w-[400px] sm:w-[540px] sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{editingClient ? 'Editar Registro CRM' : 'Novo Lead/Cliente'}</SheetTitle>
            <SheetDescription>
              Gerencie as informações de relacionamento e contato.
            </SheetDescription>
          </SheetHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6">
              <Tabs defaultValue="crm" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="crm">Funil & Ações</TabsTrigger>
                  <TabsTrigger value="info">Dados Básicos</TabsTrigger>
                </TabsList>

                <TabsContent value="crm" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="relationship_status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fase (Status CRM)</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value || 'Lead'}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Lead">Lead</SelectItem>
                              <SelectItem value="Client">Cliente Ativo</SelectItem>
                              <SelectItem value="Inactive">Inativo</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="lead_source"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Origem do Lead</FormLabel>
                          <FormControl>
                            <Input placeholder="Ex: Site, Indicação..." {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="last_contact_date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Último Contato</FormLabel>
                          <FormControl>
                            <Input
                              type="date"
                              value={field.value ? field.value.substring(0, 10) : ''}
                              onChange={(e) =>
                                field.onChange(
                                  e.target.value ? e.target.value + ' 12:00:00.000Z' : '',
                                )
                              }
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="next_action_date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Próxima Ação (Data)</FormLabel>
                          <FormControl>
                            <Input
                              type="date"
                              value={field.value ? field.value.substring(0, 10) : ''}
                              onChange={(e) =>
                                field.onChange(
                                  e.target.value ? e.target.value + ' 12:00:00.000Z' : '',
                                )
                              }
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="next_action_description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Descrição da Próxima Ação</FormLabel>
                        <FormControl>
                          <Input placeholder="Ex: Enviar proposta comercial..." {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Anotações do CRM</FormLabel>
                        <FormControl>
                          <Textarea
                            className="h-20 resize-none"
                            placeholder="Detalhes da negociação..."
                            {...field}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </TabsContent>

                <TabsContent value="info" className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome Fantasia / Nome</FormLabel>
                        <FormControl>
                          <Input placeholder="Ex: Tech Corp" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="contact_person"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Contato</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Telefone</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>E-mail</FormLabel>
                        <FormControl>
                          <Input type="email" {...field} />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="tax_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>CNPJ / CPF</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Categoria</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Client">Empresa</SelectItem>
                              <SelectItem value="Partner">Parceiro</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>
              </Tabs>

              <div className="pt-6 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsSheetOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                  Salvar Registro
                </Button>
              </div>
            </form>
          </Form>
        </SheetContent>
      </Sheet>
    </div>
  )
}
