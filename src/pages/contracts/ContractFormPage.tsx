import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  ArrowLeft,
  Building2,
  Calendar as CalendarIcon,
  FileSignature,
  ListChecks,
  Plus,
  Trash2,
  UploadCloud,
  Loader2,
  FileText,
  X,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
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
import useContractsStore, { ContractStatus, INTERNAL_COMPANIES } from '@/stores/use-contracts-store'
import { useToast } from '@/hooks/use-toast'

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
  contractNumber: z.string().min(3, 'Número obrigatório'),
  client: z.string().min(3, 'Nome do cliente obrigatório'),
  contractedCompany: z.string().min(1, 'Selecione a empresa contratada'),
  objectDescription: z.string().min(5, 'Objeto do contrato obrigatório'),
  startDate: z.string().min(1, 'Data de início obrigatória'),
  endDate: z.string().min(1, 'Data de vencimento obrigatória'),
  status: z.string().min(1, 'Status obrigatório'),
  services: z.array(serviceSchema).min(1, 'Adicione pelo menos um serviço na programação'),
  fileUrl: z.string().optional(),
  fileName: z.string().optional(),
})

export default function ContractFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { contracts, addContract, updateContract } = useContractsStore()

  const [isExtracting, setIsExtracting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const isEditing = Boolean(id)
  const existingContract = useMemo(() => contracts.find((c) => c.id === id), [id, contracts])

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      contractNumber: '',
      client: '',
      contractedCompany: '',
      objectDescription: '',
      startDate: '',
      endDate: '',
      status: 'draft',
      services: [{ description: '', totalQuantity: 1, executedQuantity: 0 }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'services',
  })

  useEffect(() => {
    if (isEditing && existingContract) {
      form.reset({
        ...existingContract,
        startDate: existingContract.startDate.split('T')[0],
        endDate: existingContract.endDate.split('T')[0],
      })
    }
  }, [isEditing, existingContract, form])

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

    const fileUrl = URL.createObjectURL(file)
    form.setValue('fileUrl', fileUrl)
    form.setValue('fileName', file.name)

    setIsExtracting(true)

    // Simula extração de dados do PDF
    setTimeout(() => {
      form.setValue('title', file.name.replace('.pdf', ''))
      if (!form.getValues('contractNumber')) {
        form.setValue(
          'contractNumber',
          `CTR-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000)
            .toString()
            .padStart(3, '0')}`,
        )
      }
      form.setValue('client', 'Cliente Extraído do PDF')
      form.setValue('contractedCompany', INTERNAL_COMPANIES[0])
      form.setValue(
        'objectDescription',
        'Serviços descritos e identificados automaticamente no documento.',
      )

      const today = new Date()
      const nextYear = new Date()
      nextYear.setFullYear(today.getFullYear() + 1)

      form.setValue('startDate', today.toISOString().split('T')[0])
      form.setValue('endDate', nextYear.toISOString().split('T')[0])

      form.setValue('services', [
        { description: 'Consultoria e Serviços Gerais', totalQuantity: 100, executedQuantity: 0 },
      ])

      setIsExtracting(false)
      toast({
        title: 'Dados Extraídos',
        description: 'As informações do contrato foram preenchidas automaticamente.',
      })
    }, 2500)
  }

  const removeFile = () => {
    form.setValue('fileUrl', undefined)
    form.setValue('fileName', undefined)
  }

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    try {
      const dataToSave = {
        ...values,
        startDate: new Date(values.startDate).toISOString(),
        endDate: new Date(values.endDate).toISOString(),
        status: values.status as ContractStatus,
        services: values.services.map((s) => ({
          ...s,
          id: s.id || Math.random().toString(36).substr(2, 9),
        })),
      }

      if (isEditing && id) {
        updateContract(id, dataToSave)
        toast({ title: 'Sucesso', description: 'Contrato atualizado com sucesso!' })
      } else {
        addContract(dataToSave)
        toast({ title: 'Sucesso', description: 'Contrato criado com sucesso!' })
      }
      navigate('/contracts')
    } catch (error) {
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
                <FileText className="h-5 w-5 text-blue-600" />
                Documento do Contrato
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {!form.watch('fileUrl') ? (
                <div
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                    isExtracting
                      ? 'bg-slate-50 border-slate-200'
                      : 'hover:bg-slate-50 border-slate-300'
                  }`}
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
                        <p className="text-sm font-semibold text-slate-900">
                          Lendo documento e extraindo dados...
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Isso pode levar alguns segundos.
                        </p>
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
                        <p className="text-xs text-muted-foreground mt-1">
                          Extrairemos os dados automaticamente para preencher o formulário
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
                        {form.watch('fileName')}
                      </p>
                      <a
                        href={form.watch('fileUrl')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline"
                      >
                        Visualizar Arquivo
                      </a>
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
                <FileSignature className="h-5 w-5 text-blue-600" />
                Informações Gerais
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
                name="contractNumber"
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
                name="client"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cliente</FormLabel>
                    <FormControl>
                      <Input placeholder="Nome da entidade cliente" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="contractedCompany"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Empresa Contratada (Grupo Interno)</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a empresa..." />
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
                name="objectDescription"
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
                name="startDate"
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
                name="endDate"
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
                name="status"
                render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Status Atual</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full md:w-1/2">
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
                <ListChecks className="h-5 w-5 text-blue-600" />
                Cronograma Físico e Serviços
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
                            Descrição do Serviço / Entrega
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
                      className="text-rose-500 hover:text-rose-600 hover:bg-rose-50"
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {form.formState.errors.services?.root && (
                <p className="text-sm font-medium text-destructive">
                  {form.formState.errors.services.root.message}
                </p>
              )}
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
