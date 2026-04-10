/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useMemo, useState } from "react";
import { AUTH_STORAGE_KEY } from "../constants/auth";

const AuthContext = createContext(null);

const parseStoredAuth = () => {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return { token: "", user: null };
    }

    const parsed = JSON.parse(raw);
    return {
      token: parsed?.token || "",
      user: parsed?.user || null,
    };
  } catch {
    return { token: "", user: null };
  }
};

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(parseStoredAuth);

  const login = (authPayload) => {
    const nextState = {
      token: authPayload?.token || "",
      user: authPayload?.user || null,
    };

    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextState));
    setAuthState(nextState);
  };

  const logout = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuthState({ token: "", user: null });
  };

  const value = useMemo(
    () => ({
      token: authState.token,
      user: authState.user,
      isAuthenticated: Boolean(authState.token),
      login,
      logout,
    }),
    [authState.token, authState.user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = React.useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
