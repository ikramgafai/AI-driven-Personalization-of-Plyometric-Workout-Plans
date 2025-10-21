import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  full_name: string;
  email: string;
  role: 'athlete' | 'coach';
  phone_full: string | null;
  photo_url: string | null;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  hydrateFromStorage: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const hydrateFromStorage = () => {
    try {
      const storedToken = localStorage.getItem('plyoai_auth_token');
      const storedUser = localStorage.getItem('plyoai_auth_user');

      if (storedToken && storedUser) {
        const userData = JSON.parse(storedUser);
        setToken(storedToken);
        setUser(userData);
        return true;
      }
    } catch (error) {
      console.error('Error hydrating auth from storage:', error);
      // Clear invalid data
      localStorage.removeItem('plyoai_auth_token');
      localStorage.removeItem('plyoai_auth_user');
    }
    return false;
  };

  // Check for existing auth on mount
  useEffect(() => {
    hydrateFromStorage();
    setLoading(false);
  }, []);

  const login = (newToken: string, userData: User) => {
    setToken(newToken);
    setUser(userData);
    localStorage.setItem('plyoai_auth_token', newToken);
    localStorage.setItem('plyoai_auth_user', JSON.stringify(userData));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('plyoai_auth_token');
    localStorage.removeItem('plyoai_auth_user');
  };

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: !!token && !!user,
    login,
    logout,
    hydrateFromStorage,
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
