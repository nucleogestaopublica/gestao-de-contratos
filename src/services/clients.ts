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
  relationship_status?: 'Lead' | 'Client' | 'Inactive'
  lead_source?: string
  last_contact_date?: string
  next_action_date?: string
  next_action_description?: string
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
