import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import RegistrarServico from './pages/RegistrarServico';
import RepassesPendentes from './pages/RepassesPendentes';
import HistoricoServicos from './pages/HistoricoServicos';

export default function App() {
  return (
    <AuthProvider>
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

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
