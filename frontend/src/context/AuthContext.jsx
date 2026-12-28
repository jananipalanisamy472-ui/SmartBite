import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const ROLE_HOME = {
  student: '/student',
  admin: '/admin',
  kitchen: '/kitchen',
  delivery: '/delivery',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('smartbite_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('smartbite_token') || null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('smartbite_token')));

  const persist = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    if (newToken) localStorage.setItem('smartbite_token', newToken);
    else localStorage.removeItem('smartbite_token');
    if (newUser) localStorage.setItem('smartbite_user', JSON.stringify(newUser));
    else localStorage.removeItem('smartbite_user');
  };

  const refreshMe = useCallback(async () => {
    if (!localStorage.getItem('smartbite_token')) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      persist(localStorage.getItem('smartbite_token'), data.user);
      return data.user;
    } catch {
      persist(null, null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    persist(data.token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    persist(data.token, data.user);
    return data.user;
  };

  const logout = () => {
    persist(null, null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
