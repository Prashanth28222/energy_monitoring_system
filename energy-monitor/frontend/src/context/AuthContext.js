// src/context/AuthContext.js
import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

const API = axios.create({ baseURL: '/api' });

// Attach JWT to every request
API.interceptors.request.use(config => {
  const token = localStorage.getItem('em_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('em_token');
    const savedUser = localStorage.getItem('em_user');
    const savedDark = localStorage.getItem('em_dark') === 'true';

    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
      setDarkMode(savedDark);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem('em_dark', darkMode);
  }, [darkMode]);

  const login = async (email, password) => {
    const { data } = await API.post('/auth/login', { email, password });
    localStorage.setItem('em_token', data.token);
    localStorage.setItem('em_user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  const register = async (formData) => {
    const { data } = await API.post('/auth/register', formData);
    localStorage.setItem('em_token', data.token);
    localStorage.setItem('em_user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('em_token');
    localStorage.removeItem('em_user');
    setUser(null);
  };

  const updateSettings = async (settings) => {
    const { data } = await API.put('/auth/settings', settings);
    const updated = { ...user, ...settings };
    setUser(updated);
    localStorage.setItem('em_user', JSON.stringify(updated));
    if (settings.darkMode !== undefined) setDarkMode(settings.darkMode);
    return data;
  };

  const toggleDarkMode = () => setDarkMode(d => !d);

  return (
    <AuthContext.Provider value={{ user, loading, darkMode, login, register, logout, updateSettings, toggleDarkMode, API }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export { API };
