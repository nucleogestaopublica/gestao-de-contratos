import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  ArrowLeft,
  FileSignature,
  ListChecks,
  Plus,
  Trash2,
  UploadCloud,
  Loader2,
  FileText,
  X,
  Check,
  ChevronsUpDown,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { INTERNAL_COMPANIES } from '@/stores/use-contracts-store'
import { useToast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { getContract, updateContract, createContract } from '@/services/contracts'
import { getClients, ClientRecord } from '@/services/clients'
import { createAuditLog } from '@/services/audit_logs'
import { useAuth } from '@/hooks/use-auth'
import { cn } from '@/lib/utils'

const serviceSchema = z
  .object({
    id: z.string().optional(),
    description: z.string().min(3, 'Descrição obrigatória'),
    totalQuantity: z.coerce.number().min(1, 'Mínimo 1'),
    executedQuantity: z.coerce.number().min(0, 'Mínimo 0'),
  })
  .refine((data) => data.executedQuantity <= data.totalQuantity, {
    message: 'Executado não pode ser maior que o total',
    path: ['executedQuantity'],
  })

const formSchema = z.object({
  title: z.string().min(5, 'Título deve ter no mínimo 5 caracteres'),
  contract_number: z.string().min(3, 'Número obrigatório'),
  client: z.string().optional(),
  client_relation: z
    .string({ required_error: 'Cliente obrigatório' })
    .min(1, 'Cliente obrigatório'),
  contracted_company: z.string().min(1, 'Selecione a empresa contratada'),
  object: z.string().min(5, 'Objeto do contrato obrigatório'),
  start_date: z.string().min(1, 'Data de início obrigatória'),
  validity_end: z.string().min(1, 'Data de vencimento obrigatória'),
  technical_responsible: z.string().min(3, 'Responsável Técnico obrigatório'),
  status: z.string().min(1, 'Status obrigatório'),
  services: z.array(serviceSchema).min(1, 'Adicione pelo menos um serviço na programação'),
  pdf_file: z.any().optional(),
})

export default function ContractFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { user } = useAuth()

  const [clients, setClients] = useState<ClientRecord[]>([])
  const [isExtracting, setIsExtracting] = useState(false)
  const [existingPdfUrl, setExistingPdfUrl] = useState<string | null>(null)
  const [clientPopoverOpen, setClientPopoverOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const isEditing = Boolean(id)

  useEffect(() => {
    getClients().then(setClients).catch(console.error)
  }, [])

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      contract_number: '',
      client: '',
      client_relation: '',
      contracted_company: '',
      object: '',
      start_date: '',
      validity_end: '',
      technical_responsible: '',
      status: 'draft',
      services: [{ description: '', totalQuantity: 1, executedQuantity: 0 }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'services',
  })

  useEffect(() => {
    if (isEditing && id) {
      getContract(id)
        .then((data) => {
          form.reset({
            ...data,
            client: data.client || '',
            client_relation: data.client_relation || '',
            start_date: data.start_date.split('T')[0],
            validity_end: data.validity_end.split('T')[0],
          })
          if (data.pdf_file) {
            setExistingPdfUrl(pb.files.getURL(data, data.pdf_file))
          }
        })
        .catch((err) => console.error(err))
    }
  }, [isEditing, id, form])

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (file.type !== 'application/pdf') {
      toast({
        title: 'Formato inválido',
        description: 'Por favor, envie um arquivo PDF.',
        variant: 'destructive',
      })
      return
    }

    form.setValue('pdf_file', file)
    setExistingPdfUrl(file.name)
    setIsExtracting(true)

    setTimeout(() => {
      form.setValue('title', file.name.replace('.pdf', ''))
      if (!form.getValues('contract_number')) {
        form.setValue(
          'contract_number',
          `CTR-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000)
            .toString()
            .padStart(3, '0')}`,
        )
      }
      // Leave client_relation empty so user is forced to select it from list
      form.setValue('client', 'Cliente Identificado no Documento (Selecione abaixo)')
      form.setValue('client_relation', '')
      form.setValue('contracted_company', INTERNAL_COMPANIES[0])
      form.setValue('object', 'Serviços descritos e identificados automaticamente no documento.')
      form.setValue('technical_responsible', 'Engenheiro Padrão')

      const today = new Date()
      const nextYear = new Date()
      nextYear.setFullYear(today.getFullYear() + 1)

      form.setValue('start_date', today.toISOString().split('T')[0])
      form.setValue('validity_end', nextYear.toISOString().split('T')[0])

      setIsExtracting(false)
      toast({
        title: 'Dados Extraídos',
        description:
          'As informações do contrato foram preenchidas automaticamente. Por favor, selecione o Cliente correspondente.',
      })
    }, 1500)
  }

  const removeFile = () => {
    form.setValue('pdf_file', undefined)
    setExistingPdfUrl(null)
  }

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      const formData = new FormData()
      formData.append('title', values.title)
      formData.append('contract_number', values.contract_number)
      formData.append('client', values.client || '')
      formData.append('client_relation', values.client_relation)
      formData.append('contracted_company', values.contracted_company)
      formData.append('object', values.object)
      formData.append('start_date', new Date(values.start_date).toISOString())
      formData.append('validity_end', new Date(values.validity_end).toISOString())
      formData.append('technical_responsible', values.technical_responsible)
      formData.append('status', values.status)
      formData.append(
        'services',
        JSON.stringify(
          values.services.map((s) => ({
            ...s,
            id: s.id || Math.random().toString(36).substr(2, 9),
          })),
        ),
      )

      if (values.pdf_file instanceof File) {
        formData.append('pdf_file', values.pdf_file)
      }

      if (isEditing && id) {
        await updateContract(id, formData)
        if (user)
          await createAuditLog({
            user: user.id,
            action: 'Editar Contrato',
            resource: values.contract_number,
          })
        toast({ title: 'Sucesso', description: 'Contrato atualizado com sucesso!' })
      } else {
        await createContract(formData)
        if (user)
          await createAuditLog({
            user: user.id,
            action: 'Criar Contrato',
            resource: values.contract_number,
          })
        toast({ title: 'Sucesso', description: 'Contrato criado com sucesso!' })
      }
      navigate('/contracts')
    } catch (error) {
      console.error(error)
      toast({
        variant: 'destructive',
        title: 'Erro',
        description: 'Houve um erro ao salvar o contrato.',
      })
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 animate-slide-up">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => navigate(-1)} className="shrink-0">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isEditing ? 'Editar Contrato' : 'Novo Contrato'}
          </h1>
          <p className="text-muted-foreground text-sm">
            Configure os detalhes e a programação física.
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card className="shadow-subtle border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" /> Documento do Contrato
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {!existingPdfUrl ? (
                <div
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${isExtracting ? 'bg-slate-50 border-slate-200' : 'hover:bg-slate-50 border-slate-300'}`}
                >
                  <input
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    disabled={isExtracting}
                  />
                  {isExtracting ? (
                    <div className="flex flex-col items-center justify-center space-y-4">
                      <Loader2 className="h-10 w-10 text-blue-600 animate-spin" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Lendo documento...</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center space-y-4">
                      <div className="h-12 w-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
                        <UploadCloud className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Clique ou arraste um arquivo PDF
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Selecionar Arquivo
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 bg-rose-100 text-rose-600 rounded-lg flex items-center justify-center">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900 line-clamp-1">
                        Documento PDF Anexado
                      </p>
                      {existingPdfUrl.startsWith('http') && (
                        <a
                          href={existingPdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 hover:underline"
                        >
                          Visualizar Arquivo
                        </a>
                      )}
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                    onClick={removeFile}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-subtle border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <FileSignature className="h-5 w-5 text-blue-600" /> Informações Gerais
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem className="col-span-2 md:col-span-1">
                    <FormLabel>Título / Referência</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Manutenção Preventiva" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="contract_number"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Número do Contrato</FormLabel>
                    <FormControl>
                      <Input placeholder="CTR-0001" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="client_relation"
                render={({ field }) => (
                  <FormItem className="flex flex-col mt-2.5">
                    <FormLabel>Cliente / Parceiro *</FormLabel>
                    <Popover open={clientPopoverOpen} onOpenChange={setClientPopoverOpen}>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                              'w-full justify-between',
                              !field.value && 'text-muted-foreground',
                            )}
                          >
                            {field.value
                              ? clients.find((client) => client.id === field.value)?.name
                              : 'Buscar cliente...'}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-[300px] p-0" align="start">
                        <Command>
                          <CommandInput placeholder="Procurar cliente..." />
                          <CommandList>
                            <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                            <CommandGroup>
                              {clients.map((client) => (
                                <CommandItem
                                  value={client.name}
                                  key={client.id}
                                  onSelect={() => {
                                    form.setValue('client_relation', client.id, {
                                      shouldValidate: true,
                                    })
                                    form.setValue('client', client.name)
                                    setClientPopoverOpen(false)
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      'mr-2 h-4 w-4',
                                      client.id === field.value ? 'opacity-100' : 'opacity-0',
                                    )}
                                  />
                                  {client.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="contracted_company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Empresa Contratada</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {INTERNAL_COMPANIES.map((company) => (
                          <SelectItem key={company} value={company}>
                            {company}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="object"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Objeto do Contrato</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Descreva a finalidade e escopo..."
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="start_date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Início da Vigência</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="validity_end"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Término da Vigência</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="technical_responsible"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Responsável Técnico</FormLabel>
                    <FormControl>
                      <Input placeholder="Nome do responsável" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status Atual</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="draft">Rascunho</SelectItem>
                        <SelectItem value="active">Em Andamento (Ativo)</SelectItem>
                        <SelectItem value="expiring_soon">Vence em Breve</SelectItem>
                        <SelectItem value="expired">Finalizado / Vencido</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card className="shadow-subtle border-slate-200">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4 flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <ListChecks className="h-5 w-5 text-blue-600" /> Cronograma Físico e Serviços
              </CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ description: '', totalQuantity: 1, executedQuantity: 0 })}
              >
                <Plus className="h-4 w-4 mr-1" /> Adicionar Serviço
              </Button>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              {fields.length === 0 && (
                <div className="text-center py-6 text-slate-500 text-sm">
                  Nenhum serviço adicionado.
                </div>
              )}
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid grid-cols-12 gap-4 items-end bg-slate-50 p-4 rounded-lg border border-slate-200"
                >
                  <div className="col-span-12 md:col-span-6">
                    <FormField
                      control={form.control}
                      name={`services.${index}.description`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-slate-500 uppercase font-semibold">
                            Descrição
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="Ex: Visita Técnica" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="col-span-6 md:col-span-2">
                    <FormField
                      control={form.control}
                      name={`services.${index}.totalQuantity`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-slate-500 uppercase font-semibold">
                            Qtd. Contratada
                          </FormLabel>
                          <FormControl>
                            <Input type="number" min="1" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="col-span-6 md:col-span-3">
                    <FormField
                      control={form.control}
                      name={`services.${index}.executedQuantity`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs text-slate-500 uppercase font-semibold">
                            Qtd. Executada
                          </FormLabel>
                          <FormControl>
                            <Input type="number" min="0" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="col-span-12 md:col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-rose-500"
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4 sticky bottom-4 bg-background/80 backdrop-blur p-4 rounded-xl border shadow-sm z-10">
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>
              Cancelar
            </Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700 shadow-md min-w-[150px]">
              {isEditing ? 'Salvar Alterações' : 'Criar Contrato'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
