import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ContractsProvider } from '@/stores/use-contracts-store'
import { AuthProvider, useAuth } from '@/hooks/use-auth'

import Layout from './components/Layout'
import Index from './pages/Index'
import ContractsPage from './pages/contracts/ContractsPage'
import ContractFormPage from './pages/contracts/ContractFormPage'
import ContractDetailsPage from './pages/contracts/ContractDetailsPage'
import AuditLogsPage from './pages/audit/AuditLogsPage'
import ClientsPage from './pages/crm/ClientsPage'
import ClientDetailsPage from './pages/crm/ClientDetailsPage'
import RolesPage from './pages/settings/RolesPage'
import NotFound from './pages/NotFound'
import LoginPage from './pages/auth/LoginPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth()
  if (loading) return null
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

const App = () => (
  <BrowserRouter future={{ v7_startTransition: false, v7_relativeSplatPath: false }}>
    <AuthProvider>
      <ContractsProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Index />} />
              <Route path="/contracts" element={<ContractsPage />} />
              <Route path="/contracts/new" element={<ContractFormPage />} />
              <Route path="/contracts/:id" element={<ContractDetailsPage />} />
              <Route path="/contracts/:id/edit" element={<ContractFormPage />} />
              <Route path="/partners" element={<ClientsPage />} />
              <Route path="/partners/:id" element={<ClientDetailsPage />} />
              <Route path="/audit" element={<AuditLogsPage />} />
              <Route path="/settings/roles" element={<RolesPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </TooltipProvider>
      </ContractsProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App
