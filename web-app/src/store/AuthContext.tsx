import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { AuthUser, UserRole } from '../types';
import { authService } from '../services/authService';

const SESSION_KEY = 'smart_salon_web_session';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (email: string, password: string, role: UserRole) => Promise<AuthUser>;
  updateUsername: (username: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredSession(): AuthUser | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (
      typeof parsed.email === 'string' &&
      parsed.email.trim() &&
      (parsed.role === 'customer' || parsed.role === 'admin')
    ) {
      return {
        userId: typeof parsed.userId === 'number' ? parsed.userId : 0,
        username: typeof parsed.username === 'string' ? parsed.username : 'Guest',
        email: parsed.email,
        role: parsed.role,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => loadStoredSession());

  const login = useCallback(async (email: string, password: string, role: UserRole) => {
    const authenticated = await authService.login(email, password, role);
    setUser(authenticated);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(authenticated));
    } catch {
      // ignore storage quota issues
    }
    return authenticated;
  }, []);

  const updateUsername = useCallback((username: string) => {
    const trimmed = username.trim();
    if (!trimmed) return;
    setUser((prev) => {
      if (!prev || prev.username === trimmed) return prev;
      const updated = { ...prev, username: trimmed };
      try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage quota issues
      }
      return updated;
    });
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      updateUsername,
      logout,
    }),
    [user, login, updateUsername, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
