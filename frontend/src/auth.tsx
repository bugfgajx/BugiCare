import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, TOKEN_KEY } from "./api";
import type { Account } from "./types";
type Auth = {
  user: Account | null;
  loading: boolean;
  error: string;
  login: (email: string, password: string, otp: string) => Promise<void>;
  logout: () => void;
  retry: () => void;
};
const Context = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Account | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setError("");
    setLoading(false);
    window.location.hash = "dashboard";
  }
  useEffect(() => {
    const expired = () => {
      logout();
      setError(
        "Your session has expired or your account changed. Please sign in again.",
      );
    };
    window.addEventListener("bugicare:expired", expired);
    return () => window.removeEventListener("bugicare:expired", expired);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    if (!sessionStorage.getItem(TOKEN_KEY)) {
      setLoading(false);
      return;
    }
    api<Account>("/auth/me", { signal: controller.signal })
      .then((account) => {
        if (
          !["Admin", "Receptionist", "Dentist", "Patient"].includes(
            account.role,
          )
        )
          throw new Error("This account role is not supported.");
        setUser(account);
        setError("");
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);
  async function login(email: string, password: string, otp: string) {
    const result = await api<{ accessToken: string }>("/auth/login", {
      method: "POST",
      token: null,
      body: { email: email.trim(), password, ...(otp ? { otp } : {}) },
    });
    const account = await api<Account>("/auth/me", {
      token: result.accessToken,
    });
    if (!["Admin", "Receptionist", "Dentist", "Patient"].includes(account.role))
      throw new Error("This account role is not supported.");
    sessionStorage.setItem(TOKEN_KEY, result.accessToken);
    setUser(account);
    setError("");
    window.location.hash = "dashboard";
  }
  return (
    <Context.Provider
      value={{
        user,
        loading,
        error,
        login,
        logout,
        retry: () => setAttempt((x) => x + 1),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useAuth() {
  const context = useContext(Context);
  if (!context) throw new Error("AuthProvider required");
  return context;
}
