import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  Bell,
  Search,
  FileText,
  Users,
  UserCircle,
  BriefcaseBusiness,
  Activity,
  ShieldAlert,
  Shield,
  LayoutDashboard,
} from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import useContractsStore from '@/stores/use-contracts-store'

export default function Layout() {
  const location = useLocation()
  const { currentUser, setCurrentUser, users, roles } = useContractsStore()

  const userRole = roles.find((r) => r.id === currentUser?.roleId)
  const permissions = userRole?.permissions

  return (
    <SidebarProvider>
      <Sidebar variant="sidebar" collapsible="icon">
        <SidebarHeader className="py-4">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shrink-0">
              <BriefcaseBusiness className="h-5 w-5" />
            </div>
            <span className="font-semibold text-lg tracking-tight group-data-[collapsible=icon]:hidden truncate">
              TechCorp Contratos
            </span>
          </div>
        </SidebarHeader>
        <SidebarContent className="px-2 mt-4">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={location.pathname === '/'}>
                <Link to="/">
                  <LayoutDashboard />
                  <span>Dashboard</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton asChild isActive={location.pathname.startsWith('/clients')}>
                <Link to="/clients">
                  <Users />
                  <span>Clientes</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            {permissions?.viewContracts && (
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location.pathname.startsWith('/contracts')}>
                  <Link to="/contracts">
                    <FileText />
                    <span>Contratos</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}

            {permissions?.viewAuditLogs && (
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location.pathname === '/audit'}>
                  <Link to="/audit">
                    <ShieldAlert />
                    <span>Logs de Auditoria</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}

            {permissions?.manageRoles && (
              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location.pathname === '/settings/roles'}>
                  <Link to="/settings/roles">
                    <Shield />
                    <span>Perfis de Acesso</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>

      <SidebarInset className="flex flex-col flex-1 overflow-hidden bg-slate-50/50">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b bg-background/80 px-6 backdrop-blur shadow-sm gap-4">
          <div className="flex items-center gap-4 flex-1">
            <SidebarTrigger className="hidden md:flex text-slate-500 hover:text-slate-900" />
            <div className="relative w-full max-w-md hidden sm:block">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Buscar contratos por título ou cliente..."
                className="w-full bg-muted/50 pl-9 rounded-full focus-visible:ring-blue-600"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 md:gap-4 shrink-0">
            <Select value={currentUser?.id} onValueChange={setCurrentUser}>
              <SelectTrigger className="w-fit h-9 bg-slate-100 border-none rounded-full px-3 gap-2 shadow-none hover:bg-slate-200 transition-colors">
                <SelectValue placeholder="Usuário" />
              </SelectTrigger>
              <SelectContent align="end">
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}{' '}
                    <span className="text-muted-foreground text-xs ml-1">
                      ({roles.find((r) => r.id === u.roleId)?.name})
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="ghost"
              size="icon"
              className="relative text-slate-500 hover:text-slate-900 hidden sm:flex"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
            </Button>
            <div className="h-9 w-9 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 shrink-0">
              <UserCircle className="h-6 w-6" />
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-8 animate-fade-in-up">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
