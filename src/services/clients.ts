import pb from '@/lib/pocketbase/client'

export interface ClientRecord {
  id: string
  name: string
  legal_name?: string
  type: 'Client' | 'Partner'
  tax_id?: string
  email?: string
  phone?: string
  contact_person?: string
  address?: string
  status: 'Active' | 'Inactive'
  notes?: string
  created: string
  updated: string
}

export const getClients = () => pb.collection<ClientRecord>('clients').getFullList({ sort: 'name' })

export const getClient = (id: string) => pb.collection<ClientRecord>('clients').getOne(id)

export const createClient = (data: Partial<ClientRecord>) =>
  pb.collection<ClientRecord>('clients').create(data)

export const updateClient = (id: string, data: Partial<ClientRecord>) =>
  pb.collection<ClientRecord>('clients').update(id, data)

export const deleteClient = (id: string) => pb.collection<ClientRecord>('clients').delete(id)
