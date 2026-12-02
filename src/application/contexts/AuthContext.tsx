import React, { createContext, useContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import { API_BASE_URL } from '../../infrastructure/config/api';
import ApiClient from '../../infrastructure/api/apiClient';

export interface User {
  sub: string;
  email: string;
  jti: string;
  nome: string;
  clinica_id: string;
  clinica_nome: string;
  cro: string;
  perfil?: string;
  contexto_admin?: string;
  exp: number;
  iss: string;
  aud: string;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  paymentLink?: string | null;
  subscriptionStatus?: string | null;
  /** Trial acabou e falta o CPF/CNPJ: os tokens vêm, mas o app fica bloqueado até informar o documento. */
  documentoPendente?: boolean;
  /** A clínica ainda não concluiu (nem pulou) o assistente de configuração inicial. */
  onboardingPendente?: boolean;
  /** Grafia alternativa, aceita por segurança. */
  onBoardingPendente?: boolean;
}

const ONBOARDING_KEY = '@OdonTech:onboardingPendente';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (data: LoginResponse) => void;
  logout: () => void;
  /** Atualiza na hora os dados exibidos do usuário (ex.: depois de editar o perfil), antes do novo token chegar. */
  updateUser: (patch: Partial<Pick<User, 'nome' | 'email' | 'cro'>>) => void;
  /** Pede um novo access token (com os claims atuais) usando o refresh token. Devolve false se falhar. */
  refreshSession: () => Promise<boolean>;
  isAuthenticated: boolean;
  /** Secretária: acesso restrito a agenda, pacientes, pagamentos e termos. */
  isSecretaria: boolean;
  /** Vem do login. Fica salvo até o assistente ser concluído/pulado ou até o logout. */
  onboardingPendente: boolean;
  setOnboardingPendente: (pendente: boolean) => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('@OdonTech:token'));
  const [refreshToken, setRefreshToken] = useState<string | null>(() => localStorage.getItem('@OdonTech:refreshToken'));
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [onboardingPendente, setOnboardingPendenteState] = useState(() => localStorage.getItem(ONBOARDING_KEY) === 'true');

  const setOnboardingPendente = (pendente: boolean) => {
    if (pendente) localStorage.setItem(ONBOARDING_KEY, 'true');
    else localStorage.removeItem(ONBOARDING_KEY);
    setOnboardingPendenteState(pendente);
  };

  const initializeAuth = async () => {
    if (token) {
      try {
        const decoded = jwtDecode<User>(token);
        // Verifica se o access token expirou (folga de 1 minuto)
        const isExpired = decoded.exp * 1000 < (Date.now() + 60000);
        
        if (isExpired) {
          // Tenta fazer o refresh se tiver refresh token
          await handleRefresh();
        } else {
          setUser(decoded);
          setLoading(false);
        }
      } catch (error) {
        console.error('Token inválido', error);
        logout();
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleUnauthorized = () => logout();
    const handleTokenUpdated = () => {
      const newToken = localStorage.getItem('@OdonTech:token');
      if (newToken) {
        setToken(newToken);
        setRefreshToken(localStorage.getItem('@OdonTech:refreshToken'));
        try {
          const decoded = jwtDecode<User>(newToken);
          setUser(decoded);
        } catch (e) {
          console.error('Erro ao decodificar token atualizado', e);
        }
      }
    };

    window.addEventListener('unauthorized', handleUnauthorized);
    window.addEventListener('tokenUpdated', handleTokenUpdated);
    
    initializeAuth();

    return () => {
      window.removeEventListener('unauthorized', handleUnauthorized);
      window.removeEventListener('tokenUpdated', handleTokenUpdated);
    };
  }, []);

  const handleRefresh = async () => {
    const currentRefreshToken = refreshToken || localStorage.getItem('@OdonTech:refreshToken');
    if (!currentRefreshToken) {
      logout();
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: currentRefreshToken })
      });

      if (!response.ok) throw new Error('Refresh failed');

      const json = await response.json();
      if (!json.isSuccess || !json.data) throw new Error('Refresh failed');

      login(json.data);
    } catch (error) {
      console.error('Refresh error', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = (data: LoginResponse) => {
    localStorage.setItem('@OdonTech:token', data.accessToken);
    localStorage.setItem('@OdonTech:refreshToken', data.refreshToken);
    localStorage.setItem('@OdonTech:expiresAt', data.expiresAt);

    // O refresh também passa por aqui e pode não trazer o campo: só atualiza quando vier.
    const pendente = data.onboardingPendente ?? data.onBoardingPendente;
    if (typeof pendente === 'boolean') setOnboardingPendente(pendente);

    setToken(data.accessToken);
    setRefreshToken(data.refreshToken);

    try {
      const decoded = jwtDecode<User>(data.accessToken);
      setUser(decoded);
    } catch (e) {
      console.error('Erro ao decodificar token no login', e);
    }
  };

  const updateUser = (patch: Partial<Pick<User, 'nome' | 'email' | 'cro'>>) => {
    setUser(current => (current ? { ...current, ...patch } : current));
  };

  // Reaproveita o refresh do ApiClient: ele salva os tokens e dispara `tokenUpdated`,
  // que o listener acima usa para decodificar o novo token.
  const refreshSession = async () => !!(await ApiClient.refreshAccessToken());

  const logout = () => {
    localStorage.removeItem('@OdonTech:token');
    localStorage.removeItem('@OdonTech:refreshToken');
    localStorage.removeItem('@OdonTech:expiresAt');
    localStorage.removeItem(ONBOARDING_KEY);
    setOnboardingPendenteState(false);

    setToken(null);
    setRefreshToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      login,
      logout,
      updateUser,
      refreshSession,
      isAuthenticated: !!user,
      isSecretaria: user?.perfil?.toLowerCase() === 'secretaria',
      onboardingPendente,
      setOnboardingPendente,
      loading
    }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
