import pb from '@/lib/pocketbase/client'

export interface ClientRecord {
  id: string
  name: string
  url?: string
  summary?: string
  contact_role?: string
  phone?: string
  email?: string
  type: string
  status: string
  relationship_status?: 'Ativo' | 'Prospecção' | 'Inativo'
  created?: string
  updated?: string
}

export const getClients = () =>
  pb.collection('clients').getFullList<ClientRecord>({ sort: '-created' })
export const getClient = (id: string) => pb.collection('clients').getOne<ClientRecord>(id)
export const createClient = (data: Partial<ClientRecord>) =>
  pb.collection('clients').create<ClientRecord>(data)
export const updateClient = (id: string, data: Partial<ClientRecord>) =>
  pb.collection('clients').update<ClientRecord>(id, data)
export const deleteClient = (id: string) => pb.collection('clients').delete(id)
