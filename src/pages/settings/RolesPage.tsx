import { Shield } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import useContractsStore, { Role } from '@/stores/use-contracts-store'

export default function RolesPage() {
  const { roles, updateRole, users, currentUser } = useContractsStore()

  const userRole = roles.find((r) => r.id === currentUser?.roleId)
  const canManageRoles = userRole?.permissions.manageRoles

  if (!canManageRoles) {
    return (
      <div className="max-w-7xl mx-auto py-20 flex flex-col items-center text-center space-y-4 animate-fade-in-up">
        <div className="bg-rose-50 p-4 rounded-full">
          <Shield className="h-12 w-12 text-rose-500" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Acesso Negado</h2>
        <p className="text-muted-foreground max-w-md">
          O seu perfil de acesso atual ({userRole?.name}) não possui permissão para visualizar ou
          gerenciar perfis de acesso.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Perfis de Acesso (RBAC)
        </h1>
        <p className="text-muted-foreground">
          Configure as permissões granulares para cada perfil de usuário.
        </p>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 space-y-6">
          {roles.map((role) => (
            <RoleCard
              key={role.id}
              role={role}
              onUpdate={(permissions) => updateRole(role.id, permissions)}
            />
          ))}
        </div>
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-sm sticky top-20">
            <CardHeader className="bg-slate-50/50 border-b">
              <CardTitle>Usuários Ativos</CardTitle>
              <CardDescription>Usuários do sistema e seus perfis vinculados.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                {users.map((user) => {
                  const r = roles.find((ro) => ro.id === user.roleId)
                  return (
                    <div
                      key={user.id}
                      className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                    >
                      <div>
                        <p className="font-medium text-sm text-slate-900">{user.name}</p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </div>
                      <Badge
                        variant={r?.name === 'Administrador' ? 'default' : 'secondary'}
                        className="shrink-0"
                      >
                        {r?.name}
                      </Badge>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function RoleCard({ role, onUpdate }: { role: Role; onUpdate: (p: Role['permissions']) => void }) {
  const handleToggle = (key: keyof Role['permissions']) => {
    if (role.name === 'Administrador' && key === 'manageRoles') {
      alert('Não é possível remover a permissão de gerenciar acessos do Administrador primário.')
      return
    }
    onUpdate({ ...role.permissions, [key]: !role.permissions[key] })
  }

  const permLabels: Record<keyof Role['permissions'], string> = {
    viewContracts: 'Visualizar Contratos e Detalhes',
    editContracts: 'Criar / Editar Contratos (e Lançar Execução Física)',
    deleteContracts: 'Excluir Contratos',
    viewAuditLogs: 'Visualizar Logs de Auditoria',
    manageRoles: 'Gerenciar Perfis de Acesso',
  }

  const permKeys = Object.keys(role.permissions) as Array<keyof Role['permissions']>
  const activeCount = permKeys.filter((k) => role.permissions[k]).length

  return (
    <Card className="shadow-sm overflow-hidden border-slate-200">
      <CardHeader className="bg-slate-50/50 border-b py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600" />
            <CardTitle className="text-lg text-slate-800">{role.name}</CardTitle>
          </div>
          <Badge variant="outline" className="bg-white">
            {activeCount} permissões
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-5">
          {permKeys.map((key) => {
            const disabled = role.name === 'Administrador' && key === 'manageRoles'
            return (
              <div key={key} className="flex items-center justify-between group">
                <Label
                  htmlFor={`${role.id}-${key}`}
                  className={`flex-1 text-sm font-medium ${disabled ? 'text-slate-400 cursor-not-allowed' : 'text-slate-700 cursor-pointer group-hover:text-slate-900'}`}
                >
                  {permLabels[key]}
                </Label>
                <Switch
                  id={`${role.id}-${key}`}
                  checked={role.permissions[key]}
                  onCheckedChange={() => handleToggle(key)}
                  disabled={disabled}
                />
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
