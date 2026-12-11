import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import RegistrarServico from './pages/RegistrarServico';
import RepassesPendentes from './pages/RepassesPendentes';
import ServicoDetalhe from './pages/ServicoDetalhe';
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
import RecuperarSenha from './pages/RecuperarSenha';
import FechamentoDiario from './pages/FechamentoDiario';
import EnvioRelatorio from './pages/EnvioRelatorio';
import PacientesLista from './pages/pacientes/PacientesLista';
import PacienteCadastro from './pages/pacientes/PacienteCadastro';
import PacienteDetalhe from './pages/pacientes/PacienteDetalhe';
import GerenciamentoDadosLgpd from './pages/GerenciamentoDadosLgpd';
import SolicitacoesLgpd from './pages/SolicitacoesLgpd';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/recuperar-senha" element={<RecuperarSenha />} />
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
              path="/registrar-servico/:id"
              element={
                <ProtectedRoute>
                  <ServicoDetalhe />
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
              path="/repasses-pendentes/:id"
              element={
                <ProtectedRoute>
                  <ServicoDetalhe />
                </ProtectedRoute>
              }
            />

            <Route
              path="/historico-servicos/:id"
              element={
                <ProtectedRoute>
                  <ServicoDetalhe />
                </ProtectedRoute>
              }
            />

            <Route
              path="/dentistas/:dentistaId/servicos/:id"
              element={
                <ProtectedRoute somenteAdmin>
                  <ServicoDetalhe />
                </ProtectedRoute>
              }
            />

            <Route
              path="/pacientes/:pacienteId/atendimentos/:id"
              element={
                <ProtectedRoute>
                  <ServicoDetalhe />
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
              path="/fechamento-diario"
              element={
                <ProtectedRoute>
                  <FechamentoDiario />
                </ProtectedRoute>
              }
            />
            <Route
              path="/relatorio-periodo/:id"
              element={
                <ProtectedRoute somenteAdmin>
                  <ServicoDetalhe />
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
              path="/solicitacoes-lgpd"
              element={
                <ProtectedRoute somenteAdmin>
                  <SolicitacoesLgpd />
                </ProtectedRoute>
              }
            />
            <Route
              path="/gerenciamento-dados"
              element={
                <ProtectedRoute somenteAdmin>
                  <GerenciamentoDadosLgpd />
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

            <Route
              path="/pacientes"
              element={
                <ProtectedRoute>
                  <PacientesLista />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pacientes/novo"
              element={
                <ProtectedRoute>
                  <PacienteCadastro />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pacientes/:id"
              element={
                <ProtectedRoute>
                  <PacienteDetalhe />
                </ProtectedRoute>
              }
            />

            <Route
              path="/envio-relatorio"
              element={
                <ProtectedRoute somenteAdmin>
                  <EnvioRelatorio />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
