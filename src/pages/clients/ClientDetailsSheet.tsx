import { useEffect, useState } from 'react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { ClientRecord } from '@/services/clients'
import { getContractsByClient, ContractRecord } from '@/services/contracts'
import { StatusBadge } from '@/components/StatusBadge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface ClientDetailsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  client?: ClientRecord
}

export function ClientDetailsSheet({ open, onOpenChange, client }: ClientDetailsSheetProps) {
  const [contracts, setContracts] = useState<ContractRecord[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && client) {
      setLoading(true)
      getContractsByClient(client.id)
        .then(setContracts)
        .catch(console.error)
        .finally(() => setLoading(false))
    }
  }, [open, client])

  if (!client) return null

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>Detalhes do Cliente</SheetTitle>
          <SheetDescription>Informações completas e histórico de contratos.</SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-8">
          <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
            <h3 className="font-semibold text-slate-900 mb-4 text-lg border-b pb-2">
              Informações Gerais
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">Nome</p>
                <p className="text-sm font-semibold text-slate-900">{client.name}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">
                  Status do Relacionamento
                </p>
                <p className="text-sm font-semibold text-slate-900">
                  {client.relationship_status || '-'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">URL</p>
                {client.url ? (
                  <a
                    href={client.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 hover:underline"
                  >
                    {client.url}
                  </a>
                ) : (
                  <p className="text-sm text-slate-900">-</p>
                )}
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-muted-foreground uppercase">Resumo</p>
                <p className="text-sm text-slate-900">{client.summary || '-'}</p>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
            <h3 className="font-semibold text-slate-900 mb-4 text-lg border-b pb-2">Contato</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">Cargo</p>
                <p className="text-sm font-semibold text-slate-900">{client.contact_role || '-'}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">Telefone</p>
                <p className="text-sm font-semibold text-slate-900">{client.phone || '-'}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-muted-foreground uppercase">Email</p>
                <p className="text-sm font-semibold text-slate-900">{client.email || '-'}</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 mb-4 text-lg border-b pb-2">
              Histórico de Contratos
            </h3>
            {loading ? (
              <p className="text-muted-foreground text-sm">Carregando contratos...</p>
            ) : contracts.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                Nenhum contrato encontrado para este cliente.
              </p>
            ) : (
              <div className="rounded-md border bg-white">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Número</TableHead>
                      <TableHead>Título</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contracts.map((contract) => (
                      <TableRow key={contract.id}>
                        <TableCell className="font-medium text-sm">
                          {contract.contract_number}
                        </TableCell>
                        <TableCell className="text-sm">{contract.title}</TableCell>
                        <TableCell>
                          <StatusBadge status={contract.status as any} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
