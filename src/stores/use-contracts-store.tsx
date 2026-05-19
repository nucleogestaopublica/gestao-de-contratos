import React, { createContext, useContext, useState, useMemo } from 'react'

export type ContractStatus = 'active' | 'expiring_soon' | 'expired' | 'draft'

export interface ServiceItem {
  id: string
  description: string
  totalQuantity: number
  executedQuantity: number
}

export interface Contract {
  id: string
  title: string
  contractNumber: string
  client: string
  contractedCompany: string
  objectDescription: string
  startDate: string
  endDate: string
  status: ContractStatus
  services: ServiceItem[]
  createdAt: string
  fileUrl?: string
  fileName?: string
}

export const INTERNAL_COMPANIES = [
  'TechCorp Solutions (Matriz)',
  'TechCorp Security (Filial)',
  'TechCorp Consulting',
  'TechCorp Infra',
]

const initialContracts: Contract[] = [
  {
    id: '1',
    title: 'Manutenção Preventiva SP',
    contractNumber: 'CTR-2023-001',
    client: 'Alpha S.A.',
    contractedCompany: 'TechCorp Infra',
    objectDescription: 'Serviços de manutenção preventiva mensal em equipamentos de rede.',
    startDate: '2023-01-15',
    endDate: '2024-01-15',
    status: 'expired',
    services: [
      { id: 's1', description: 'Visitas Técnicas', totalQuantity: 12, executedQuantity: 12 },
      { id: 's2', description: 'Laudos Emitidos', totalQuantity: 12, executedQuantity: 12 },
    ],
    createdAt: '2023-01-10',
  },
  {
    id: '2',
    title: 'Treinamento de Cibersegurança',
    contractNumber: 'CTR-2023-045',
    client: 'Banco Beta',
    contractedCompany: 'TechCorp Security',
    objectDescription: 'Treinamento corporativo sobre segurança da informação para colaboradores.',
    startDate: '2023-11-01',
    endDate: '2024-11-01',
    status: 'active',
    services: [
      { id: 's3', description: 'Horas de Treinamento', totalQuantity: 100, executedQuantity: 45 },
      {
        id: 's4',
        description: 'Material Didático (Kits)',
        totalQuantity: 50,
        executedQuantity: 50,
      },
      { id: 's5', description: 'Certificados Emitidos', totalQuantity: 50, executedQuantity: 20 },
    ],
    createdAt: '2023-10-25',
  },
  {
    id: '3',
    title: 'Consultoria de Migração Cloud',
    contractNumber: 'CTR-2024-012',
    client: 'Gama Varejo',
    contractedCompany: 'TechCorp Consulting',
    objectDescription: 'Apoio na migração de 50 servidores físicos para infraestrutura em nuvem.',
    startDate: '2024-02-01',
    endDate: new Date(new Date().getTime() + 15 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'expiring_soon',
    services: [
      { id: 's6', description: 'Servidores Migrados', totalQuantity: 50, executedQuantity: 42 },
      { id: 's7', description: 'Horas de Consultoria', totalQuantity: 200, executedQuantity: 180 },
    ],
    createdAt: '2024-01-15',
  },
]

interface ContractsState {
  contracts: Contract[]
  addContract: (contract: Omit<Contract, 'id' | 'createdAt'>) => void
  updateContract: (id: string, contract: Partial<Contract>) => void
  deleteContract: (id: string) => void
  updateServiceExecution: (contractId: string, serviceId: string, executedQuantity: number) => void
}

const ContractsContext = createContext<ContractsState | undefined>(undefined)

export function ContractsProvider({ children }: { children: React.ReactNode }) {
  const [contracts, setContracts] = useState<Contract[]>(initialContracts)

  const addContract = (contractData: Omit<Contract, 'id' | 'createdAt'>) => {
    const newContract: Contract = {
      ...contractData,
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
    }
    setContracts((prev) => [newContract, ...prev])
  }

  const updateContract = (id: string, updates: Partial<Contract>) => {
    setContracts((prev) =>
      prev.map((contract) => (contract.id === id ? { ...contract, ...updates } : contract)),
    )
  }

  const deleteContract = (id: string) => {
    setContracts((prev) => prev.filter((contract) => contract.id !== id))
  }

  const updateServiceExecution = (
    contractId: string,
    serviceId: string,
    executedQuantity: number,
  ) => {
    setContracts((prev) =>
      prev.map((contract) => {
        if (contract.id !== contractId) return contract
        return {
          ...contract,
          services: contract.services.map((s) =>
            s.id === serviceId ? { ...s, executedQuantity } : s,
          ),
        }
      }),
    )
  }

  const value = useMemo(
    () => ({ contracts, addContract, updateContract, deleteContract, updateServiceExecution }),
    [contracts],
  )

  return React.createElement(ContractsContext.Provider, { value }, children)
}

export default function useContractsStore() {
  const context = useContext(ContractsContext)
  if (!context) {
    throw new Error('useContractsStore must be used within a ContractsProvider')
  }
  return context
}
