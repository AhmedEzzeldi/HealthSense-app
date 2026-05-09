import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/services/api";

export type UserRole = "patient" | "admin" | "doctor";

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status?: string;
  phone?: string | null;
  dateOfBirth?: string | null;
  gender?: "male" | "female" | "other" | null;
  consentForHistory: boolean;
  consentForResearch: boolean;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  googleLogin: (token: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: RegisterData) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<{ success: boolean; error?: string }>;
}

interface RegisterData {
  email: string;
  password: string;
  name: string;
  phone?: string;
  dateOfBirth?: string | null;
  gender?: "male" | "female" | "other" | null;
}

interface ApiUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status?: string;
  phone?: string | null;
  dateOfBirth?: string | null;
  date_of_birth?: string | null;
  gender?: "male" | "female" | "other" | null;
  consentForHistory?: boolean;
  consentForResearch?: boolean;
  consent_for_history?: boolean;
  consent_for_research?: boolean;
}

function normalize(u: ApiUser): User {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    status: u.status,
    phone: u.phone ?? null,
    dateOfBirth: u.dateOfBirth ?? u.date_of_birth ?? null,
    gender: u.gender ?? null,
    consentForHistory: u.consentForHistory ?? u.consent_for_history ?? true,
    consentForResearch: u.consentForResearch ?? u.consent_for_research ?? false,
  };
}

const STORAGE_KEY = "@healthsense:user";
const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setUser(JSON.parse(stored));
      } catch {}
      setIsLoading(false);
    })();
  }, []);

  async function persist(u: User | null) {
    if (u) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    else await AsyncStorage.removeItem(STORAGE_KEY);
    setUser(u);
  }

  async function login(email: string, password: string) {
    try {
      const data = await api.post<{ user: ApiUser }>("/auth/login", {
        email,
        password,
      });
      await persist(normalize(data.user));
      return { success: true };
    } catch (e) {
      return { success: false, error: (e as Error).message };
    }
  }

  async function googleLogin(token: string) {
    try {
      const data = await api.post<{ user: ApiUser }>("/auth/google", { token });
      await persist(normalize(data.user));
      return { success: true };
    } catch (e) {
      return { success: false, error: (e as Error).message };
    }
  }

  async function register(data: RegisterData) {
    if (!data.email || !data.password || !data.name) {
      return { success: false, error: "All fields are required." };
    }
    if (data.password.length < 6) {
      return { success: false, error: "Password must be at least 6 characters." };
    }
    try {
      const res = await api.post<{ user: ApiUser }>("/auth/register", data);
      await persist(normalize(res.user));
      return { success: true };
    } catch (e) {
      return { success: false, error: (e as Error).message };
    }
  }

  async function logout() {
    await persist(null);
  }

  async function updateProfile(data: Partial<User>) {
    if (!user) return { success: false, error: "Not signed in" };
    try {
      const res = await api.patch<{ user: ApiUser }>(`/auth/profile/${user.id}`, {
        name: data.name,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        consentForHistory: data.consentForHistory,
        consentForResearch: data.consentForResearch,
      });
      await persist(normalize(res.user));
      return { success: true };
    } catch (e) {
      return { success: false, error: (e as Error).message };
    }
  }

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, googleLogin, register, logout, updateProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
