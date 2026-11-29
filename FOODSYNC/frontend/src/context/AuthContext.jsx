import React, { createContext, useContext, useMemo, useState } from 'react';
import appConfig from '../config/appConfig';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

function loadStoredSession() {
  try {
    const raw = sessionStorage.getItem(appConfig.storageKeys.auth);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => loadStoredSession());

  const persistSession = (nextSession) => {
    setSession(nextSession);
    try {
      if (nextSession) {
        sessionStorage.setItem(appConfig.storageKeys.auth, JSON.stringify(nextSession));
      } else {
        sessionStorage.removeItem(appConfig.storageKeys.auth);
      }
    } catch {
      // Ignore storage errors safely
    }
  };

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    persistSession({ user: res.data.user, token: res.data.token });
    return res;
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    persistSession({ user: res.data.user, token: res.data.token });
    return res;
  };

  const logout = () => {
    persistSession(null);
  };

  const updateProfile = (updates) => {
    if (!session) return;
    persistSession({ ...session, user: { ...session.user, ...updates } });
  };

  const value = useMemo(
    () => ({
      user: session?.user || null,
      token: session?.token || null,
      isAuthenticated: Boolean(session?.user),
      login,
      register,
      logout,
      updateProfile,
    }),
    [session]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
