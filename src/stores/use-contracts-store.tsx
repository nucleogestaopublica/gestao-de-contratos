import React, { createContext, useContext, useState, useMemo } from 'react'

export type ContractStatus = 'active' | 'expiring_soon' | 'expired' | 'draft'

export interface Contract {
  id: string
  title: string
  contractNumber: string
  category: string
  partner: string
  startDate: string
  endDate: string
  value: number
  status: ContractStatus
  createdAt: string
}

const initialContracts: Contract[] = [
  {
    id: '1',
    title: 'Prestação de Serviços AWS',
    contractNumber: 'CTR-2023-001',
    category: 'Serviços',
    partner: 'Amazon Web Services',
    startDate: '2023-01-15',
    endDate: '2024-01-15',
    value: 150000,
    status: 'expired',
    createdAt: '2023-01-10',
  },
  {
    id: '2',
    title: 'Licenciamento Microsoft 365',
    contractNumber: 'CTR-2023-045',
    category: 'Licenciamento',
    partner: 'Microsoft Brasil',
    startDate: '2023-11-01',
    endDate: '2024-11-01',
    value: 85000,
    status: 'active',
    createdAt: '2023-10-25',
  },
  {
    id: '3',
    title: 'Aluguel Escritório SP',
    contractNumber: 'CTR-2024-012',
    category: 'Imobiliário',
    partner: 'WeWork',
    startDate: '2024-02-01',
    endDate: new Date(new Date().getTime() + 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 days from now
    value: 240000,
    status: 'expiring_soon',
    createdAt: '2024-01-15',
  },
  {
    id: '4',
    title: 'Consultoria Jurídica',
    contractNumber: 'CTR-2024-088',
    category: 'Consultoria',
    partner: 'Machado Meyer',
    startDate: '2024-05-01',
    endDate: '2025-05-01',
    value: 320000,
    status: 'active',
    createdAt: '2024-04-20',
  },
  {
    id: '5',
    title: 'Fornecimento de Equipamentos',
    contractNumber: 'CTR-2024-102',
    category: 'Aquisição',
    partner: 'Dell Computadores',
    startDate: '',
    endDate: '',
    value: 95000,
    status: 'draft',
    createdAt: new Date().toISOString(),
  },
]

interface ContractsState {
  contracts: Contract[]
  addContract: (contract: Omit<Contract, 'id' | 'createdAt'>) => void
  updateContract: (id: string, contract: Partial<Contract>) => void
  deleteContract: (id: string) => void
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

  const value = useMemo(
    () => ({ contracts, addContract, updateContract, deleteContract }),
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
