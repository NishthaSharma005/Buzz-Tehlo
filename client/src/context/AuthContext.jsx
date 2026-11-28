import { createContext, useContext, useEffect, useState, useCallback } from "react";
import apiClient from "../api/apiClient.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem("bt_token") || null);
  const [loading, setLoading] = useState(true);

  // Attach token to every request whenever it changes
  useEffect(() => {
    if (token) {
      apiClient.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      localStorage.setItem("bt_token", token);
    } else {
      delete apiClient.defaults.headers.common["Authorization"];
      localStorage.removeItem("bt_token");
    }
  }, [token]);

  // Rehydrate user on first load if token exists
  useEffect(() => {
    if (!token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }
    apiClient
      .get("/auth/me")
      // Backend returns { user: {...} }
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback(async (credentials) => {
    const { data } = await apiClient.post("/auth/login", credentials);
    // Backend returns { token, user: {...} }
    localStorage.setItem("bt_token", data.token);
    apiClient.defaults.headers.common["Authorization"] = `Bearer ${data.token}`;
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (formData) => {
    const { data } = await apiClient.post("/auth/register", formData);
    // Backend returns { token, user: {...} }
    localStorage.setItem("bt_token", data.token);
    apiClient.defaults.headers.common["Authorization"] = `Bearer ${data.token}`;
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const googleLogin = useCallback(async (credential) => {
    const { data } = await apiClient.post("/auth/google", { credential });
    localStorage.setItem("bt_token", data.token);
    apiClient.defaults.headers.common["Authorization"] = `Bearer ${data.token}`;
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      /* ignore network errors on logout */
    } finally {
      localStorage.removeItem("bt_token");
      delete apiClient.defaults.headers.common["Authorization"];
      setToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, googleLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
