import React, { createContext, useContext, useState, useMemo, useRef, useEffect } from 'react'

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

export interface AuditLog {
  id: string
  timestamp: string
  userName: string
  userEmail: string
  actionType: string
  targetEntity: string
  details?: string
}

export interface Role {
  id: string
  name: string
  permissions: {
    viewContracts: boolean
    editContracts: boolean
    deleteContracts: boolean
    manageRoles: boolean
    viewAuditLogs: boolean
  }
}

export interface User {
  id: string
  name: string
  email: string
  roleId: string
}

export const INTERNAL_COMPANIES = [
  'TechCorp Solutions (Matriz)',
  'TechCorp Security (Filial)',
  'TechCorp Consulting',
  'TechCorp Infra',
]

const defaultRoles: Role[] = [
  {
    id: 'r1',
    name: 'Administrador',
    permissions: {
      viewContracts: true,
      editContracts: true,
      deleteContracts: true,
      manageRoles: true,
      viewAuditLogs: true,
    },
  },
  {
    id: 'r2',
    name: 'Editor',
    permissions: {
      viewContracts: true,
      editContracts: true,
      deleteContracts: false,
      manageRoles: false,
      viewAuditLogs: false,
    },
  },
  {
    id: 'r3',
    name: 'Visualizador',
    permissions: {
      viewContracts: true,
      editContracts: false,
      deleteContracts: false,
      manageRoles: false,
      viewAuditLogs: false,
    },
  },
]

const defaultUsers: User[] = [
  { id: 'u1', name: 'Ana Admin', email: 'ana@techcorp.com', roleId: 'r1' },
  { id: 'u2', name: 'Carlos Editor', email: 'carlos@techcorp.com', roleId: 'r2' },
  { id: 'u3', name: 'Bia Visualizadora', email: 'bia@techcorp.com', roleId: 'r3' },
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
  auditLogs: AuditLog[]
  roles: Role[]
  users: User[]
  currentUser: User | null
  setCurrentUser: (userId: string) => void
  addContract: (contract: Omit<Contract, 'id' | 'createdAt'>) => void
  updateContract: (id: string, contract: Partial<Contract>) => void
  deleteContract: (id: string) => void
  updateServiceExecution: (contractId: string, serviceId: string, executedQuantity: number) => void
  updateRole: (roleId: string, permissions: Role['permissions']) => void
}

const ContractsContext = createContext<ContractsState | undefined>(undefined)

export function ContractsProvider({ children }: { children: React.ReactNode }) {
  const [contracts, setContracts] = useState<Contract[]>(initialContracts)
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([
    {
      id: 'log1',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      userName: 'Ana Admin',
      userEmail: 'ana@techcorp.com',
      actionType: 'Início do Sistema',
      targetEntity: 'Sistema',
      details: 'Configuração inicial',
    },
  ])
  const [roles, setRoles] = useState<Role[]>(defaultRoles)
  const [users] = useState<User[]>(defaultUsers)
  const [currentUser, setCurrentUser] = useState<User | null>(defaultUsers[0])

  const currentUserRef = useRef(currentUser)
  useEffect(() => {
    currentUserRef.current = currentUser
  }, [currentUser])

  const logAction = (actionType: string, targetEntity: string, details?: string) => {
    const user = currentUserRef.current
    setAuditLogs((prev) => [
      {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toISOString(),
        userName: user?.name || 'Sistema',
        userEmail: user?.email || 'system@techcorp.com',
        actionType,
        targetEntity,
        details,
      },
      ...prev,
    ])
  }

  const handleSetCurrentUser = (userId: string) => {
    const user = users.find((u) => u.id === userId) || null
    setCurrentUser(user)
  }

  const addContract = (contractData: Omit<Contract, 'id' | 'createdAt'>) => {
    const newContract: Contract = {
      ...contractData,
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
    }
    setContracts((prev) => [newContract, ...prev])
    logAction('Criar Contrato', newContract.contractNumber, `Cliente: ${newContract.client}`)
  }

  const updateContract = (id: string, updates: Partial<Contract>) => {
    setContracts((prev) => {
      const target = prev.find((c) => c.id === id)
      if (target) logAction('Editar Contrato', target.contractNumber, 'Dados atualizados')
      return prev.map((contract) => (contract.id === id ? { ...contract, ...updates } : contract))
    })
  }

  const deleteContract = (id: string) => {
    setContracts((prev) => {
      const target = prev.find((c) => c.id === id)
      if (target) logAction('Excluir Contrato', target.contractNumber)
      return prev.filter((contract) => contract.id !== id)
    })
  }

  const updateServiceExecution = (
    contractId: string,
    serviceId: string,
    executedQuantity: number,
  ) => {
    setContracts((prev) =>
      prev.map((contract) => {
        if (contract.id !== contractId) return contract
        const s = contract.services.find((x) => x.id === serviceId)
        if (s) {
          logAction(
            'Lançar Execução',
            contract.contractNumber,
            `Serviço: ${s.description} -> ${executedQuantity} itens`,
          )
        }
        return {
          ...contract,
          services: contract.services.map((svc) =>
            svc.id === serviceId ? { ...svc, executedQuantity } : svc,
          ),
        }
      }),
    )
  }

  const updateRole = (roleId: string, permissions: Role['permissions']) => {
    setRoles((prev) => {
      const target = prev.find((r) => r.id === roleId)
      if (target) logAction('Editar Perfil', target.name, 'Permissões alteradas')
      return prev.map((r) => (r.id === roleId ? { ...r, permissions } : r))
    })
  }

  const value = useMemo(
    () => ({
      contracts,
      auditLogs,
      roles,
      users,
      currentUser,
      setCurrentUser: handleSetCurrentUser,
      addContract,
      updateContract,
      deleteContract,
      updateServiceExecution,
      updateRole,
    }),
    [contracts, auditLogs, roles, users, currentUser],
  )

  return React.createElement(ContractsContext.Provider, { value }, children)
}

export default function useContractsStore() {
  const context = useContext(ContractsContext)
  if (!context) throw new Error('useContractsStore must be used within a ContractsProvider')
  return context
}
