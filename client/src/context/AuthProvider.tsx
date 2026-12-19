import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useBanner } from '../hooks/useBanner';
import { refreshSession } from '../lib/apiClient';
import { authApi } from '../lib/authApi';
import { setAccessToken, setSessionExpiredHandler } from '../lib/tokenStore';
import type { LoginInput, RegisterInput, User } from '../types/auth';
import { AuthContext, type AuthContextValue, type AuthStatus } from './AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const { showBanner } = useBanner();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  // On first load there is no access token in memory, so ask the server to
  // restore the session from the httpOnly refresh cookie.
  // (In development React runs this effect twice; refreshSession() is single flight,
  // so both calls share one request and the refresh token is only used once.)
  useEffect(() => {
    let active = true;

    refreshSession().then((session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setStatus(session ? 'authenticated' : 'anonymous');
    });

    return () => {
      active = false;
    };
  }, []);

  // The API client calls this when a token expired and could not be renewed.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      setStatus('anonymous');
      showBanner({ variant: 'info', title: 'Session expired', message: 'Please sign in again to continue.' });
    });
    return () => setSessionExpiredHandler(null);
  }, [showBanner]);

  const login = useCallback(async (input: LoginInput) => {
    const response = await authApi.login(input);
    setAccessToken(response.data.accessToken);
    setUser(response.data.user);
    setStatus('authenticated');
  }, []);

  const register = useCallback(
    async (input: RegisterInput) => {
      await authApi.register(input);
      await login({ email: input.email, password: input.password });
    },
    [login],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      showBanner({ variant: 'error', title: 'Sign out failed', message: 'Your session may still be active. Check your connection and retry.' });
      return;
    }
    setAccessToken(null);
    setUser(null);
    setStatus('anonymous');
  }, [showBanner]);

  const syncUser = useCallback((updated: User) => {
    setUser((current) => current?._id === updated._id ? updated : current);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, register, logout, syncUser }),
    [user, status, login, register, logout, syncUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
