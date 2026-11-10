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
import UsuariosLista from './pages/usuarios/UsuariosLista';
import UsuarioCadastro from './pages/usuarios/UsuarioCadastro';
import UsuarioDetalhe from './pages/usuarios/UsuarioDetalhe';
import DentistasLista from './pages/dentistas/DentistasLista';
import DentistaCadastro from './pages/dentistas/DentistaCadastro';
import DentistaDetalhe from './pages/dentistas/DentistaDetalhe';
import RelatorioPeriodo from './pages/RelatorioPeriodo';
import Auditoria from './pages/Auditoria';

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
              path="/relatorio-periodo"
              element={
                <ProtectedRoute somenteAdmin>
                  <RelatorioPeriodo />
                </ProtectedRoute>
              }
            />
            <Route
              path="/auditoria"
              element={
                <ProtectedRoute somenteAdmin>
                  <Auditoria />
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
                <ProtectedRoute somenteAdmin>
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

            <Route
              path="/usuarios"
              element={
                <ProtectedRoute somenteAdmin>
                  <UsuariosLista />
                </ProtectedRoute>
              }
            />
            <Route
              path="/usuarios/novo"
              element={
                <ProtectedRoute somenteAdmin>
                  <UsuarioCadastro />
                </ProtectedRoute>
              }
            />
            <Route
              path="/usuarios/:id"
              element={
                <ProtectedRoute somenteAdmin>
                  <UsuarioDetalhe />
                </ProtectedRoute>
              }
            />

            <Route
              path="/dentistas"
              element={
                <ProtectedRoute>
                  <DentistasLista />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dentistas/novo"
              element={
                <ProtectedRoute somenteAdmin>
                  <DentistaCadastro />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dentistas/:id"
              element={
                <ProtectedRoute>
                  <DentistaDetalhe />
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
