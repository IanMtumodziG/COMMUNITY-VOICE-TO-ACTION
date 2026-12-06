import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { api } from "../lib/api";
import type { User, AuthResponse } from "../types";

interface MfaChallenge {
  mfa_required: true;
  email: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<MfaChallenge | void>;
  verifyMfa: (email: string, code: string) => Promise<void>;
  register: (data: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    community_id: number;
    phone?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      api
        .get<User>("/user")
        .then(setUser)
        .catch(() => localStorage.removeItem("token"))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  async function login(email: string, password: string): Promise<MfaChallenge | void> {
    const res = await api.post<AuthResponse & { mfa_required?: boolean; email?: string }>("/login", { email, password });
    if (res.mfa_required) {
      return { mfa_required: true, email: res.email! };
    }
    localStorage.setItem("token", res.token);
    setUser(res.user);
  }

  async function verifyMfa(email: string, code: string) {
    const res = await api.post<AuthResponse>("/login/verify-mfa", { email, code });
    localStorage.setItem("token", res.token);
    setUser(res.user);
  }

  async function register(data: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    community_id: number;
    phone?: string;
  }) {
    const res = await api.post<AuthResponse>("/register", data);
    localStorage.setItem("token", res.token);
    setUser(res.user);
  }

  async function logout() {
    try {
      await api.post("/logout", {});
    } finally {
      localStorage.removeItem("token");
      setUser(null);
    }
  }

  async function refreshUser() {
    try {
      const u = await api.get<User>("/user");
      setUser(u);
    } catch {}
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, verifyMfa, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
