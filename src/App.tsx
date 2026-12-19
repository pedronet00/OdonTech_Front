import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './presentation/components/Layout';
import { Login } from './presentation/pages/Login';
import { AdminLogin } from './presentation/pages/AdminLogin';
import { RegistroClinica } from './presentation/pages/RegistroClinica';
import { CadastroIntegrado } from './presentation/pages/CadastroIntegrado';
import { Patients } from './presentation/pages/Patients';
import { Schedule } from './presentation/pages/Schedule';
import { Records } from './presentation/pages/Records';
import { Finance } from './presentation/pages/Finance';
import { Professionals } from './presentation/pages/Professionals';
import { Settings } from './presentation/pages/Settings';
import { Profile } from './presentation/pages/Profile';
import { DocumentoPendente } from './presentation/pages/DocumentoPendente';
import { Dashboard } from './presentation/pages/Dashboard';
import { obterMinhaAssinatura } from './infrastructure/api/assinaturaService';
import { AuthProvider, useAuth } from './application/contexts/AuthContext';
import { ForceLightTheme, ThemeProvider } from './application/contexts/ThemeContext';
import { Toaster } from 'react-hot-toast';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/entrar" replace />;
}

/** Telas que a secretária não acessa (a API responde 403). */
function ProfissionalRoute({ children }: { children: React.ReactNode }) {
  const { isSecretaria } = useAuth();
  return isSecretaria ? <Navigate to="/agenda" replace /> : children;
}

/**
 * Ao abrir o app, o profissional consulta /minha uma vez (funciona mesmo com a clínica bloqueada).
 * Se o trial acabou e só falta o CPF/CNPJ, vai para /documento-pendente em vez do app.
 */
function AssinaturaGuard({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const isProfissional = user?.perfil?.toLowerCase() === 'profissional';
  const [estado, setEstado] = useState<'verificando' | 'liberado' | 'aguardandoDocumento'>(
    isProfissional ? 'verificando' : 'liberado'
  );

  useEffect(() => {
    if (!isProfissional) return;
    let ativo = true;
    obterMinhaAssinatura()
      .then(a => { if (ativo) setEstado(a.aguardandoDocumento ? 'aguardandoDocumento' : 'liberado'); })
      // Se a consulta falhar, não trava o app: as rotas continuam respondendo como antes.
      .catch(err => { console.error('Erro ao verificar assinatura:', err); if (ativo) setEstado('liberado'); });
    return () => { ativo = false; };
  }, [isProfissional]);

  if (estado === 'aguardandoDocumento') return <Navigate to="/documento-pendente" replace />;
  if (estado === 'verificando') return null;
  return children;
}

/** A tela inicial é o Dashboard, para todos os perfis. */
function HomeRedirect() {
  return <Navigate to="/dashboard" replace />;
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{ style: { background: 'var(--bg-surface)', color: 'var(--text-main)', border: '1px solid var(--border-subtle)' } }}
          />
          <Routes>
            <Route path="/entrar" element={<ForceLightTheme><Login /></ForceLightTheme>} />
            <Route path="/entrar/admin" element={<ForceLightTheme><AdminLogin /></ForceLightTheme>} />
            <Route path="/registro" element={<ForceLightTheme><RegistroClinica /></ForceLightTheme>} />
            <Route path="/cadastro-integrado/:guid" element={<ForceLightTheme><CadastroIntegrado /></ForceLightTheme>} />

            <Route path="/documento-pendente" element={<PrivateRoute><DocumentoPendente /></PrivateRoute>} />

            <Route path="/" element={<PrivateRoute><AssinaturaGuard><Layout /></AssinaturaGuard></PrivateRoute>}>
              <Route index element={<HomeRedirect />} />
              <Route path="pacientes" element={<Patients />} />
              <Route path="prontuarios/:id" element={<Records />} />
              <Route path="agenda" element={<Schedule />} />
              <Route path="financeiro" element={<ProfissionalRoute><Finance /></ProfissionalRoute>} />
              <Route path="profissionais" element={<Professionals />} />
              <Route path="configuracoes" element={<Settings />} />
              <Route path="perfil" element={<Profile />} />
              <Route path="dashboard" element={<Dashboard />} />
              {/* O assistente de onboarding agora fica dentro do Dashboard. */}
              <Route path="onboarding" element={<Navigate to="/dashboard" replace />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
