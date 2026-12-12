import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('fb_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('fb_access_token')));

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('fb_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.data.user);
      localStorage.setItem('fb_user', JSON.stringify(data.data.user));
    } catch {
      localStorage.removeItem('fb_access_token');
      localStorage.removeItem('fb_refresh_token');
      localStorage.removeItem('fb_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    const { user: u, accessToken, refreshToken } = data.data;
    localStorage.setItem('fb_access_token', accessToken);
    localStorage.setItem('fb_refresh_token', refreshToken);
    localStorage.setItem('fb_user', JSON.stringify(u));
    setUser(u);
    return u;
  };

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem('fb_refresh_token');
      await api.post('/auth/logout', { refreshToken });
    } catch {
      // ignore
    }
    localStorage.removeItem('fb_access_token');
    localStorage.removeItem('fb_refresh_token');
    localStorage.removeItem('fb_user');
    setUser(null);
  };

  const hasPermission = useCallback(
    (perm) => {
      if (!user) return false;
      if (user.role === 'SUPER_ADMIN') return true;
      return (user.permissions || []).includes(perm);
    },
    [user]
  );

  const hasRole = useCallback(
    (...roles) => {
      if (!user) return false;
      return roles.includes(user.role);
    },
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshProfile, hasPermission, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
