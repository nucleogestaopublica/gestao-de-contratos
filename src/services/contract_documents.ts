import pb from '@/lib/pocketbase/client'
import { RecordModel } from 'pocketbase'

export interface ContractDocumentRecord extends RecordModel {
  contract: string
  file: string
  name: string
}

export const getContractDocuments = (contractId: string) => {
  return pb.collection('contract_documents').getFullList<ContractDocumentRecord>({
    filter: `contract = "${contractId}"`,
    sort: '-created',
  })
}

export const createContractDocument = (data: FormData) => {
  return pb.collection('contract_documents').create<ContractDocumentRecord>(data)
}

export const deleteContractDocument = (id: string) => {
  return pb.collection('contract_documents').delete(id)
}
