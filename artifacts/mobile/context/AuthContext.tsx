import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export type UserRole = "patient" | "admin";

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  dob?: string;
  gender?: string;
  consentForHistory: boolean;
  consentForResearch: boolean;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: RegisterData) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

interface RegisterData {
  email: string;
  password: string;
  name: string;
  phone?: string;
}

const AuthContext = createContext<AuthContextType | null>(null);

const MOCK_USERS: (User & { password: string })[] = [
  {
    id: "admin-1",
    email: "admin@healthsense.ai",
    password: "admin123",
    name: "Dr. Admin",
    role: "admin",
    consentForHistory: true,
    consentForResearch: true,
  },
  {
    id: "patient-1",
    email: "sara@example.com",
    password: "patient123",
    name: "Sara Ahmed",
    role: "patient",
    phone: "+20 100 123 4567",
    dob: "2003-05-15",
    gender: "Female",
    consentForHistory: true,
    consentForResearch: false,
  },
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  async function loadUser() {
    try {
      const stored = await AsyncStorage.getItem("@healthsense:user");
      if (stored) {
        setUser(JSON.parse(stored));
      }
    } catch {}
    setIsLoading(false);
  }

  async function login(email: string, password: string) {
    const found = MOCK_USERS.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );
    if (!found) {
      return { success: false, error: "Invalid email or password." };
    }
    const { password: _, ...userData } = found;
    const registered = await AsyncStorage.getItem("@healthsense:registered:" + email.toLowerCase());
    if (registered) {
      const registeredUser = JSON.parse(registered);
      setUser(registeredUser);
      await AsyncStorage.setItem("@healthsense:user", JSON.stringify(registeredUser));
    } else {
      setUser(userData);
      await AsyncStorage.setItem("@healthsense:user", JSON.stringify(userData));
    }
    return { success: true };
  }

  async function register(data: RegisterData) {
    if (!data.email || !data.password || !data.name) {
      return { success: false, error: "All fields are required." };
    }
    if (data.password.length < 8) {
      return { success: false, error: "Password must be at least 8 characters." };
    }
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    const newUser: User = {
      id,
      email: data.email,
      name: data.name,
      role: "patient",
      phone: data.phone,
      consentForHistory: true,
      consentForResearch: false,
    };
    await AsyncStorage.setItem("@healthsense:registered:" + data.email.toLowerCase(), JSON.stringify(newUser));
    setUser(newUser);
    await AsyncStorage.setItem("@healthsense:user", JSON.stringify(newUser));
    return { success: true };
  }

  async function logout() {
    await AsyncStorage.removeItem("@healthsense:user");
    setUser(null);
  }

  async function updateProfile(data: Partial<User>) {
    if (!user) return;
    const updated = { ...user, ...data };
    setUser(updated);
    await AsyncStorage.setItem("@healthsense:user", JSON.stringify(updated));
    if (user.email) {
      await AsyncStorage.setItem("@healthsense:registered:" + user.email.toLowerCase(), JSON.stringify(updated));
    }
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
