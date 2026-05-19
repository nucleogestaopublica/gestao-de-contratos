import pb from '@/lib/pocketbase/client'

export interface AuditLogRecord {
  id: string
  user: string
  action: string
  resource: string
  details?: string
  created: string
  expand?: {
    user?: {
      name: string
      email: string
    }
  }
}

export const getAuditLogs = () =>
  pb.collection<AuditLogRecord>('audit_logs').getFullList({ sort: '-created', expand: 'user' })
export const createAuditLog = (data: {
  user: string
  action: string
  resource: string
  details?: string
}) => pb.collection<AuditLogRecord>('audit_logs').create(data)
