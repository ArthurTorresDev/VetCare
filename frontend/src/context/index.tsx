'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import dynamic from 'next/dynamic';
import type { PublicUser } from '@vetcare/shared';
import {
  getStoredToken,
  getStoredUser,
  loginUser as apiLogin,
  logoutUser as apiLogout,
  fetchCurrentUser,
  clearStoredAuth,
} from '../services/auth.service';
import type {
  SessionTerminationDetails,
  SessionTerminationReason,
} from '../components/modals/SessionTerminatedModal';
import { useRouteTransition } from '../components/RouteTransition';

const SessionTerminatedModal = dynamic(
  () => import('../components/modals/SessionTerminatedModal').then((module) => module.SessionTerminatedModal),
);

/** Intervalo de revalidação periódica da sessão (ms). */
const SESSION_REVALIDATION_INTERVAL_MS = 30_000;

interface AuthContextType {
  user: PublicUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isSessionTerminated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (user: PublicUser | null) => void;
  triggerSessionTermination: (reason: SessionTerminationReason, message?: string) => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  isSessionTerminated: false,
  login: async () => { },
  logout: async () => { },
  refreshUser: async () => { },
  setUser: () => { },
  triggerSessionTermination: () => { },
});

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { navigate } = useRouteTransition();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [terminationDetails, setTerminationDetails] = useState<SessionTerminationDetails | null>(null);
  const [isTerminationModalOpen, setIsTerminationModalOpen] = useState(false);

  // ─── Inicialização: valida sessão persistida contra o backend ───────────────
  const initAuth = useCallback(async () => {
    const token = getStoredToken();

    if (!token) {
      clearStoredAuth();
      setUser(null);
      setIsLoading(false);
      return;
    }

    // Reusa a identidade já validada nesta sessão para exibir o painel sem
    // aguardar uma ida ao servidor; a confirmação atualiza ou encerra a sessão em segundo plano.
    const cachedUser = getStoredUser();
    if (cachedUser) {
      setUser(cachedUser);
      setIsLoading(false);
    }

    try {
      const fresh = await fetchCurrentUser();
      setUser(fresh);
    } catch {
      clearStoredAuth();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // ─── Revalidação periódica: detecta conta excluída/desativada em background ─
  useEffect(() => {
    const interval = setInterval(async () => {
      if (!getStoredToken()) return;

      try {
        const fresh = await fetchCurrentUser();
        setUser(fresh);
      } catch {
        // fetchCurrentUser limpa auth e dispara evento capturado pelo listener abaixo
        clearStoredAuth();
        setUser(null);
      }
    }, SESSION_REVALIDATION_INTERVAL_MS);

    return () => clearInterval(interval);
  }, []);

  // ─── Listener global de invalidação de sessão (401 / credenciais / exclusão) ─
  useEffect(() => {
    const handleSessionInvalidated = (event: Event) => {
      const customEvt = event as CustomEvent<{ code?: string; message?: string }>;
      const code = (customEvt.detail?.code || 'GENERIC') as SessionTerminationReason;
      const message = customEvt.detail?.message;

      // Se já estiver na tela de login, não abre o modal sobreposto
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/login')) {
        return;
      }

      setTerminationDetails({
        reason: code,
        customMessage: message,
      });
      setIsTerminationModalOpen(true);
      setUser(null);
    };

    window.addEventListener('auth:session-invalidated', handleSessionInvalidated);
    return () => window.removeEventListener('auth:session-invalidated', handleSessionInvalidated);
  }, []);

  // ─── Redirecionamento explícito a partir do modal ───────────────────────────
  const handleConfirmTermination = () => {
    setIsTerminationModalOpen(false);
    setTerminationDetails(null);
    clearStoredAuth();
    setUser(null);
    navigate('/login', 'replace');
  };

  const triggerSessionTermination = (reason: SessionTerminationReason, message?: string) => {
    clearStoredAuth();
    setTerminationDetails({ reason, customMessage: message });
    setIsTerminationModalOpen(true);
    setUser(null);
  };

  // ─── Ações ──────────────────────────────────────────────────────────────────
  const login = async (email: string, password: string) => {
    const res = await apiLogin({ email, password });
    sessionStorage.removeItem(`vetcare.dashboard.quick-tip.dismissed.${res.user.id}`);
    setUser(res.user);
    setIsTerminationModalOpen(false);
    setTerminationDetails(null);
  };

  const logout = async () => {
    const logoutRequest = apiLogout();
    setUser(null);
    await logoutRequest;
  };

  const refreshUser = async () => {
    try {
      const fresh = await fetchCurrentUser();
      setUser(fresh);
    } catch {
      clearStoredAuth();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        isSessionTerminated: isTerminationModalOpen,
        login,
        logout,
        refreshUser,
        setUser,
        triggerSessionTermination,
      }}
    >
      {children}
      {isTerminationModalOpen && <SessionTerminatedModal
        isOpen={isTerminationModalOpen}
        details={terminationDetails}
        onConfirm={handleConfirmTermination}
      />}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
