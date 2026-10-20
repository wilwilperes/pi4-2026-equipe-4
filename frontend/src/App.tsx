import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import RegistrarServico from './pages/RegistrarServico';
import RepassesPendentes from './pages/RepassesPendentes';
import HistoricoServicos from './pages/HistoricoServicos';
import ProcedimentosLista from './pages/procedimentos/ProcedimentosLista';
import ProcedimentoCadastro from './pages/procedimentos/ProcedimentoCadastro';
import ProcedimentoDetalhe from './pages/procedimentos/ProcedimentoDetalhe';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/registrar-servico"
              element={
                <ProtectedRoute>
                  <RegistrarServico />
                </ProtectedRoute>
              }
            />

            <Route
              path="/repasses-pendentes"
              element={
                <ProtectedRoute>
                  <RepassesPendentes />
                </ProtectedRoute>
              }
            />

            <Route
              path="/historico-servicos"
              element={
                <ProtectedRoute>
                  <HistoricoServicos />
                </ProtectedRoute>
              }
            />

            <Route
              path="/procedimentos"
              element={
                <ProtectedRoute>
                  <ProcedimentosLista />
                </ProtectedRoute>
              }
            />
            <Route
              path="/procedimentos/novo"
              element={
                <ProtectedRoute>
                  <ProcedimentoCadastro />
                </ProtectedRoute>
              }
            />
            <Route
              path="/procedimentos/:id"
              element={
                <ProtectedRoute>
                  <ProcedimentoDetalhe />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
