import pb from '@/lib/pocketbase/client'

export interface ServiceItem {
  id: string
  description: string
  totalQuantity: number
  executedQuantity: number
}

export interface ContractRecord {
  id: string
  title: string
  contract_number: string
  client: string
  contracted_company: string
  object: string
  start_date: string
  validity_end: string
  technical_responsible: string
  status: string
  services: ServiceItem[]
  total_value?: number
  executed_value?: number
  pdf_file?: string
  created: string
  updated: string
}

export const getContracts = () =>
  pb.collection<ContractRecord>('contracts').getFullList({ sort: '-created' })
export const getContract = (id: string) => pb.collection<ContractRecord>('contracts').getOne(id)
export const createContract = (data: FormData | Partial<ContractRecord>) =>
  pb.collection<ContractRecord>('contracts').create(data)
export const updateContract = (id: string, data: FormData | Partial<ContractRecord>) =>
  pb.collection<ContractRecord>('contracts').update(id, data)
export const deleteContract = (id: string) => pb.collection<ContractRecord>('contracts').delete(id)
