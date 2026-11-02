import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { api, setToken, removeToken, getToken, getCachedUser, setCachedUser, User, RegisterPending } from "@/lib/api";

export type { User };

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string, role?: "student" | "admin") => Promise<boolean>;
  register: (email: string, password: string, name: string | undefined, phone: string) => Promise<RegisterPending>;
  acceptSession: (token: string, user: User) => void;
  logout: () => void;
  refreshUser: () => Promise<void>; // FEATURE 9: reload profile after identity photo upload
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(() => (getToken() ? getCachedUser() : null));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = getToken();
      if (!token) {
        setCachedUser(null);
        setUser(null);
        setIsLoading(false);
        return;
      }

      const cached = getCachedUser();
      if (cached) setUser(cached);

      try {
        const data = await api.auth.getMe();
        setUser(data.user);
        setCachedUser(data.user);
      } catch (err: any) {
        const status = err?.status;
        // Keep the session on refresh if the API is briefly down. Only clear on real auth failure.
        if (status === 401 || status === 403) {
          console.warn("Session expired or invalid:", err);
          removeToken();
          setUser(null);
        } else if (cached) {
          console.warn("Could not refresh profile; staying signed in with cached session.", err);
        } else {
          console.warn("Session restore failed:", err);
        }
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string, role?: "student" | "admin"): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await api.auth.login(email, password, role);
      if (res.token && res.user) {
        setToken(res.token);
        setCachedUser(res.user);
        setUser(res.user);
        setIsLoading(false);
        return true;
      }
    } catch (error: any) {
      console.error("Login failed:", error);
      setIsLoading(false);
      throw error;
    }
    setIsLoading(false);
    return false;
  };

  const register = async (
    email: string,
    password: string,
    name: string | undefined,
    phone: string
  ): Promise<RegisterPending> => {
    return api.auth.register(email, password, name, phone);
  };

  const acceptSession = (token: string, nextUser: User) => {
    setToken(token);
    setCachedUser(nextUser);
    setUser(nextUser);
  };

  const logout = () => {
    removeToken();
    setUser(null);
  };

  // FEATURE 9
  const refreshUser = async () => {
    const data = await api.auth.getMe();
    setUser(data.user);
    setCachedUser(data.user);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, acceptSession, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
