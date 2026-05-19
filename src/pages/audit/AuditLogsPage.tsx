import { useMemo, useState, useEffect } from 'react'
import { FileText, Search, ShieldAlert } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getAuditLogs, AuditLogRecord } from '@/services/audit_logs'
import { useRealtime } from '@/hooks/use-realtime'

export default function AuditLogsPage() {
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([])
  const [search, setSearch] = useState('')

  const loadLogs = async () => {
    try {
      const data = await getAuditLogs()
      setAuditLogs(data)
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    loadLogs()
  }, [])
  useRealtime('audit_logs', () => {
    loadLogs()
  })

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const name = log.expand?.user?.name || log.user
      return (
        log.action.toLowerCase().includes(search.toLowerCase()) ||
        log.resource.toLowerCase().includes(search.toLowerCase()) ||
        name.toLowerCase().includes(search.toLowerCase()) ||
        (log.details && log.details.toLowerCase().includes(search.toLowerCase()))
      )
    })
  }, [auditLogs, search])

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
          <ShieldAlert className="h-8 w-8 text-blue-600" /> Logs de Auditoria
        </h1>
        <p className="text-muted-foreground">
          Rastreamento imutável de todas as ações realizadas no sistema.
        </p>
      </div>

      <div className="bg-card border rounded-lg shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-slate-50/50 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por usuário, ação ou entidade..."
              className="pl-9 bg-white"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="text-sm text-muted-foreground md:ml-auto">
            Mostrando {filteredLogs.length} registros
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-16 text-center text-muted-foreground flex flex-col items-center">
            <div className="bg-slate-100 p-4 rounded-full mb-4">
              <FileText className="h-8 w-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-medium text-slate-800">Nenhum registro encontrado</h3>
            <p className="mt-1">Tente ajustar seus termos de busca.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/50 hover:bg-slate-50/50">
                <TableHead className="font-semibold text-slate-900">Data e Hora</TableHead>
                <TableHead className="font-semibold text-slate-900">Usuário</TableHead>
                <TableHead className="font-semibold text-slate-900">Ação</TableHead>
                <TableHead className="font-semibold text-slate-900">Entidade Alvo</TableHead>
                <TableHead className="font-semibold text-slate-900">Detalhes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((log) => {
                const dateObj = new Date(log.created)
                const dateStr = dateObj.toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                })
                const timeStr = dateObj.toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })

                return (
                  <TableRow key={log.id} className="group">
                    <TableCell className="text-sm whitespace-nowrap">
                      <span className="font-medium text-slate-700">{dateStr}</span>{' '}
                      <span className="text-slate-500">{timeStr}</span>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-slate-900 text-sm">
                        {log.expand?.user?.name || log.user}
                      </div>
                      <div className="text-xs text-slate-500">{log.expand?.user?.email}</div>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
                        {log.action}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-slate-700 font-medium">
                      {log.resource}
                    </TableCell>
                    <TableCell
                      className="text-sm text-slate-500 truncate max-w-[300px]"
                      title={log.details}
                    >
                      {log.details || '-'}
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
