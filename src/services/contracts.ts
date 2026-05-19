import pb from '@/lib/pocketbase/client'

export interface ServiceItem {
  id: string
  description: string
  totalQuantity: number
  executedQuantity: number
}

import { ClientRecord } from './clients'

export interface ContractRecord {
  id: string
  title: string
  contract_number: string
  client: string
  client_relation?: string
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
  expand?: {
    client_relation?: ClientRecord
  }
}

export const getContracts = () =>
  pb
    .collection<ContractRecord>('contracts')
    .getFullList({ sort: '-created', expand: 'client_relation' })
export const getContract = (id: string) =>
  pb.collection<ContractRecord>('contracts').getOne(id, { expand: 'client_relation' })
export const createContract = (data: FormData | Partial<ContractRecord>) =>
  pb.collection<ContractRecord>('contracts').create(data)
export const updateContract = (id: string, data: FormData | Partial<ContractRecord>) =>
  pb.collection<ContractRecord>('contracts').update(id, data)
export const deleteContract = (id: string) => pb.collection<ContractRecord>('contracts').delete(id)
