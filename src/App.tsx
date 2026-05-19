import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { ContractsProvider } from '@/stores/use-contracts-store'

import Layout from './components/Layout'
import Index from './pages/Index'
import ContractsPage from './pages/contracts/ContractsPage'
import ContractFormPage from './pages/contracts/ContractFormPage'
import ContractDetailsPage from './pages/contracts/ContractDetailsPage'
import AuditLogsPage from './pages/audit/AuditLogsPage'
import RolesPage from './pages/settings/RolesPage'
import NotFound from './pages/NotFound'

const App = () => (
  <BrowserRouter future={{ v7_startTransition: false, v7_relativeSplatPath: false }}>
    <ContractsProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Index />} />
            <Route path="/contracts" element={<ContractsPage />} />
            <Route path="/contracts/new" element={<ContractFormPage />} />
            <Route path="/contracts/:id" element={<ContractDetailsPage />} />
            <Route path="/contracts/:id/edit" element={<ContractFormPage />} />
            <Route path="/audit" element={<AuditLogsPage />} />
            <Route path="/settings/roles" element={<RolesPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </ContractsProvider>
  </BrowserRouter>
)

export default App
