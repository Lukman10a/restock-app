import {
  login as apiLogin,
  logout as apiLogout,
  signup as apiSignup,
  UserProfile,
} from "@/services/authService";
import * as SecureStore from "expo-secure-store";
import React, { createContext, useContext, useEffect, useState } from "react";

export type User = UserProfile;

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Rehydrate user from stored token on boot
  useEffect(() => {
    async function loadUser() {
      console.log("[AuthContext] loadUser: checking stored session...");
      try {
        const stored = await SecureStore.getItemAsync("user");
        if (stored) {
          const parsed = JSON.parse(stored);
          console.log("[AuthContext] loadUser: found stored user =", parsed?.email);
          setUser(parsed);
        } else {
          console.log("[AuthContext] loadUser: no stored user found");
        }
      } catch (e: any) {
        console.error("[AuthContext] loadUser: error parsing stored user", e?.message ?? e);
      } finally {
        setIsLoading(false);
        console.log("[AuthContext] loadUser: done");
      }
    }
    loadUser();
  }, []);

  const login = async (email: string, password: string) => {
    setError(null);
    console.log("[AuthContext] login: started for", email);
    try {
      const { user } = await apiLogin(email, password);
      console.log("[AuthContext] login: apiLogin succeeded, user =", user);
      await SecureStore.setItemAsync("user", JSON.stringify(user));
      setUser(user);
      console.log("[AuthContext] login: user set in state — auth complete");
    } catch (e: any) {
      console.error("[AuthContext] login: FAILED →", e?.message ?? e);
      setError(e.message ?? "Login failed. Please try again.");
      throw e;
    }
  };

  const signup = async (name: string, email: string, password: string) => {
    setError(null);
    console.log("[AuthContext] signup: started for", email);
    try {
      const { user } = await apiSignup(name, email, password);
      console.log("[AuthContext] signup: apiSignup succeeded, user =", user);
      await SecureStore.setItemAsync("user", JSON.stringify(user));
      setUser(user);
      console.log("[AuthContext] signup: user set in state — auth complete");
    } catch (e: any) {
      console.error("[AuthContext] signup: FAILED →", e?.message ?? e);
      setError(e.message ?? "Sign up failed. Please try again.");
      throw e;
    }
  };

  const logout = async () => {
    await apiLogout();
    await SecureStore.deleteItemAsync("user");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, isLoading, error, login, signup, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
