import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import type { User } from "../types";

interface AuthContextValue {
  user: User | null; loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { fullName: string; email: string; password: string; phone?: string }) => Promise<void>;
  logout: () => void;
}
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem("carequeue_user");
    return raw ? JSON.parse(raw) as User : null;
  });
  const [loading] = useState(false);
  const save = (data: { token: string; user: User }) => {
    localStorage.setItem("carequeue_token", data.token);
    localStorage.setItem("carequeue_user", JSON.stringify(data.user));
    setUser(data.user);
  };
  const login = async (email: string, password: string) => {
    const { data } = await api.post("/auth/login", { email, password }); save(data);
  };
  const register = async (payload: { fullName: string; email: string; password: string; phone?: string }) => {
    const { data } = await api.post("/auth/register", payload); save(data);
  };
  const logout = () => {
    localStorage.removeItem("carequeue_token"); localStorage.removeItem("carequeue_user"); setUser(null);
  };
  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
