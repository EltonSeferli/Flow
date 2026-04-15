/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useMemo, useState } from "react";
import { useCallback } from "react";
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

  const login = useCallback((authPayload) => {
    const nextState = {
      token: authPayload?.token || "",
      user: authPayload?.user || null,
    };

    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextState));
    setAuthState(nextState);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuthState({ token: "", user: null });
  }, []);

  const updateUser = useCallback((nextUser) => {
    setAuthState((prev) => {
      const mergedState = {
        ...prev,
        user: {
          ...(prev.user || {}),
          ...(nextUser || {}),
        },
      };

      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(mergedState));
      return mergedState;
    });
  }, []);

  const value = useMemo(
    () => ({
      token: authState.token,
      user: authState.user,
      isAuthenticated: Boolean(authState.token),
      login,
      logout,
      updateUser,
    }),
    [authState.token, authState.user, login, logout, updateUser],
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
