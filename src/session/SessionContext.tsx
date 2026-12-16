import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
  setUnauthorizedHandler,
} from '../api/client';
import { authApi } from '../api/endpoints';
import type { ApiAuthUser, ApiSession, LoginBody, RegisterBody } from '../api/types';

type SessionStatus = 'loading' | 'ready';
type EditableAccountProfile = Pick<ApiAuthUser, 'fullName' | 'phone'>;

interface SessionContextValue {
  user: ApiAuthUser | null;
  status: SessionStatus;
  login: (body: LoginBody) => Promise<ApiAuthUser>;
  register: (body: RegisterBody) => Promise<ApiAuthUser>;
  updateUserProfile: (updates: Partial<EditableAccountProfile>) => void;
  logout: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiAuthUser | null>(null);
  const [status, setStatus] = useState<SessionStatus>('loading');

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    if (!getAccessToken()) {
      setStatus('ready');
      return;
    }
    const controller = new AbortController();
    authApi
      .me(controller.signal)
      .then((account) => setUser(account))
      .catch(() => setUser(null))
      .finally(() => {
        if (!controller.signal.aborted) setStatus('ready');
      });
    return () => controller.abort();
  }, []);

  const startSession = useCallback((session: ApiSession): ApiAuthUser => {
    setAccessToken(session.accessToken);
    setUser(session.user);
    return session.user;
  }, []);

  const login = useCallback(
    async (body: LoginBody) => startSession(await authApi.login(body)),
    [startSession],
  );

  const register = useCallback(
    async (body: RegisterBody) => startSession(await authApi.register(body)),
    [startSession],
  );

  const updateUserProfile = useCallback((updates: Partial<EditableAccountProfile>) => {
    setUser((current) => (current ? { ...current, ...updates } : current));
  }, []);

  const logout = useCallback(() => {
    clearAccessToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, status, login, register, updateUserProfile, logout }),
    [user, status, login, register, updateUserProfile, logout],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession deve ser usado dentro de SessionProvider');
  return context;
}
