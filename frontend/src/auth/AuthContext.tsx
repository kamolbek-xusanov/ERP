import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, api, tokens } from '../api/client';
import { Role, User } from '../api/types';

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (login: string, password: string) => Promise<User>;
  /** Server bilan aloqa yo'q, lekin sessiya saqlanib turibdi. */
  offline: boolean;
  reload: () => void;
  logout: () => Promise<void>;
  updateUser: (patch: Partial<User>) => void;
}

const AuthContext = createContext<AuthState>(null as unknown as AuthState);

export const HOME: Record<Role, string> = { STUDENT: '/', TEACHER: '/teacher', ADMIN: '/admin' };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(!!tokens.access);
  const [offline, setOffline] = useState(false);
  const qc = useQueryClient();

  const load = useCallback(() => {
    if (!tokens.access) return;
    setLoading(true);
    setOffline(false);
    api
      .get<User>('/me')
      .then(setUser)
      .catch((e) => {
        // Faqat server rad etsa chiqaramiz. Internet uzilishi yoki 429/5xx sessiyani tugatmaydi.
        const refused = e instanceof ApiError && e.status < 500 && e.status !== 429;
        if (refused) tokens.clear();
        else setOffline(true);
      })
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  useEffect(() => {
    const onExpired = () => {
      setOffline(false);
      setUser(null);
      qc.clear();
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [qc]);

  const login = useCallback(
    async (loginValue: string, password: string) => {
      const data = await api.login(loginValue.trim(), password);
      tokens.set(data.token, data.refreshToken);
      qc.clear();
      const me = await api.get<User>('/me');
      setUser(me);
      return me;
    },
    [qc],
  );

  const logout = useCallback(async () => {
    await api.logout();
    tokens.clear();
    qc.clear();
    setUser(null);
  }, [qc]);

  const updateUser = useCallback((patch: Partial<User>) => setUser((prev) => (prev ? { ...prev, ...patch } : prev)), []);

  const value = useMemo(() => ({ user, loading, offline, reload: load, login, logout, updateUser }), [user, loading, offline, load, login, logout, updateUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
