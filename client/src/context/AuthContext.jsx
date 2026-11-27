// Holds the logged-in user. The JWT lives in localStorage ('token') and the
// user JSON in localStorage ('user'). A window event 'auth-expired' (fired by
// the api service on any 401) logs the user out everywhere.
import { createContext, useContext, useEffect, useState } from 'react';
import { me } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch {
      return null;
    }
  });

  function login(token, nextUser) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(nextUser));
    setUser(nextUser);
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }

  // If the server says our token is no longer valid, log out.
  useEffect(() => {
    function onExpired() {
      logout();
    }
    window.addEventListener('auth-expired', onExpired);
    return () => window.removeEventListener('auth-expired', onExpired);
  }, []);

  // Refresh the user from the server once on load (the role may have changed
  // since login). A 401 triggers 'auth-expired' above; network errors are ignored.
  useEffect(() => {
    me()
      .then((data) => {
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
      })
      .catch(() => { /* handled by the auth-expired event if it was a 401 */ });
  }, []);

  const value = {
    user,
    isRep: !!user && (user.role === 'rep' || user.role === 'admin'),
    login,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
