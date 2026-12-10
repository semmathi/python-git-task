import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('bank_token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me')
      .then(({ data }) => setSession({ ...data, token }))
      .catch(() => localStorage.removeItem('bank_token'))
      .finally(() => setLoading(false));
  }, []);

  function saveSession(data) {
    localStorage.setItem('bank_token', data.token);
    setSession(data);
  }
  function logout() {
    localStorage.removeItem('bank_token');
    setSession(null);
  }

  return (
    <AuthContext.Provider value={{ session, loading, saveSession, logout, setSession }}>
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
