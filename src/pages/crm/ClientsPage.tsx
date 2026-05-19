import { useState, useMemo, useEffect } from 'react'
import { Plus, Search, MoreHorizontal, Edit2, Trash2, Building2 } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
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

import { useToast } from '@/hooks/use-toast'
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
  type: z.enum(['Client', 'Partner'], { required_error: 'Selecione o tipo' }),
  tax_id: z.string().optional(),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  phone: z.string().optional(),
  contact_person: z.string().optional(),
  address: z.string().optional(),
  status: z.enum(['Active', 'Inactive'], { required_error: 'Selecione o status' }),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof formSchema>

export default function ClientsPage() {
  const { toast } = useToast()
  const { user } = useAuth()

  const [clients, setClients] = useState<ClientRecord[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')

  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null)

  const loadClients = async () => {
    try {
      const data = await getClients()
      setClients(data)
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
    defaultValues: {
      name: '',
      legal_name: '',
      type: 'Client',
      tax_id: '',
      email: '',
      phone: '',
      contact_person: '',
      address: '',
      status: 'Active',
      notes: '',
    },
  })

  const handleOpenSheet = (client?: ClientRecord) => {
    if (client) {
      setEditingClient(client)
      form.reset({
        name: client.name,
        legal_name: client.legal_name || '',
        type: client.type,
        tax_id: client.tax_id || '',
        email: client.email || '',
        phone: client.phone || '',
        contact_person: client.contact_person || '',
        address: client.address || '',
        status: client.status,
        notes: client.notes || '',
      })
    } else {
      setEditingClient(null)
      form.reset({
        name: '',
        legal_name: '',
        type: 'Client',
        tax_id: '',
        email: '',
        phone: '',
        contact_person: '',
        address: '',
        status: 'Active',
        notes: '',
      })
    }
    setIsSheetOpen(true)
  }

  const onSubmit = async (values: FormValues) => {
    try {
      if (editingClient) {
        await updateClient(editingClient.id, values)
        if (user) {
          await createAuditLog({
            user: user.id,
            action: 'Editar Cliente/Parceiro',
            resource: values.name,
          })
        }
        toast({ title: 'Sucesso', description: 'Registro atualizado.' })
      } else {
        await createClient(values)
        if (user) {
          await createAuditLog({
            user: user.id,
            action: 'Criar Cliente/Parceiro',
            resource: values.name,
          })
        }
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
      if (user) {
        await createAuditLog({
          user: user.id,
          action: 'Excluir Cliente/Parceiro',
          resource: name,
        })
      }
      toast({ title: 'Sucesso', description: 'Registro excluído.' })
    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'O registro pode estar vinculado a contratos.',
      })
    }
  }

  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        (c.tax_id && c.tax_id.toLowerCase().includes(search.toLowerCase()))

      const matchesStatus = statusFilter === 'all' || c.status === statusFilter
      const matchesType = typeFilter === 'all' || c.type === typeFilter

      return matchesSearch && matchesStatus && matchesType
    })
  }, [clients, search, statusFilter, typeFilter])

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Clientes e Parceiros</h1>
          <p className="text-muted-foreground mt-1">Gerencie os dados e o relacionamento do CRM.</p>
        </div>
        <Button
          onClick={() => handleOpenSheet()}
          className="bg-blue-600 hover:bg-blue-700 shadow-md"
        >
          <Plus className="mr-2 h-4 w-4" /> Adicionar
        </Button>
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
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full sm:w-[150px] bg-white">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Tipos</SelectItem>
                <SelectItem value="Client">Cliente</SelectItem>
                <SelectItem value="Partner">Parceiro</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[150px] bg-white">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Status</SelectItem>
                <SelectItem value="Active">Ativo</SelectItem>
                <SelectItem value="Inactive">Inativo</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {filteredClients.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center">
            <div className="h-20 w-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <Building2 className="h-10 w-10 text-slate-300" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">Nenhum registro encontrado</h3>
            <p className="text-muted-foreground mt-1">
              Ajuste os filtros ou crie um novo cadastro.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/50 hover:bg-slate-50/50">
                <TableHead className="font-semibold text-slate-900">Nome</TableHead>
                <TableHead className="font-semibold text-slate-900">Tipo</TableHead>
                <TableHead className="font-semibold text-slate-900">Documento (CNPJ/CPF)</TableHead>
                <TableHead className="font-semibold text-slate-900">Contato</TableHead>
                <TableHead className="font-semibold text-slate-900">Status</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClients.map((client) => (
                <TableRow
                  key={client.id}
                  className="group cursor-pointer"
                  onClick={() => handleOpenSheet(client)}
                >
                  <TableCell>
                    <div className="font-medium text-slate-900">{client.name}</div>
                    {client.legal_name && (
                      <div className="text-xs text-muted-foreground">{client.legal_name}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        client.type === 'Client'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-purple-50 text-purple-700 border-purple-200'
                      }
                    >
                      {client.type === 'Client' ? 'Cliente' : 'Parceiro'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-slate-600">{client.tax_id || '-'}</TableCell>
                  <TableCell>
                    <div className="text-sm text-slate-700 font-medium">
                      {client.contact_person || '-'}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {client.email || client.phone}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        client.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }
                    >
                      {client.status === 'Active' ? 'Ativo' : 'Inativo'}
                    </Badge>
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
                      <DropdownMenuContent align="end" className="w-[160px]">
                        <DropdownMenuLabel>Ações</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => handleOpenSheet(client)}>
                          <Edit2 className="mr-2 h-4 w-4 text-blue-500" /> Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDelete(client.id, client.name)}
                          className="text-rose-600 focus:text-rose-600 focus:bg-rose-50"
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="w-[400px] sm:w-[540px] sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{editingClient ? 'Editar Cadastro' : 'Novo Cadastro'}</SheetTitle>
            <SheetDescription>Preencha os dados do cliente ou parceiro no CRM.</SheetDescription>
          </SheetHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de Relação</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Tipo" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Client">Cliente</SelectItem>
                          <SelectItem value="Partner">Parceiro</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Active">Ativo</SelectItem>
                          <SelectItem value="Inactive">Inativo</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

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

              <FormField
                control={form.control}
                name="legal_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Razão Social</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Tech Corp Ltda" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="tax_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>CNPJ / CPF</FormLabel>
                    <FormControl>
                      <Input placeholder="00.000.000/0001-00" {...field} />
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
                      <FormLabel>Pessoa de Contato</FormLabel>
                      <FormControl>
                        <Input placeholder="Nome do contato" {...field} />
                      </FormControl>
                      <FormMessage />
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
                        <Input placeholder="(11) 99999-9999" {...field} />
                      </FormControl>
                      <FormMessage />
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
                      <Input type="email" placeholder="contato@empresa.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Endereço Completo</FormLabel>
                    <FormControl>
                      <Input placeholder="Rua, número, bairro, cidade, uf" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observações Adicionais</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Detalhes do relacionamento..."
                        className="resize-none h-24"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="pt-4 flex justify-end gap-2">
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
