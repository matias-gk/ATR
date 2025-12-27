// src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const AuthContext = createContext(null);

// Clave donde guardamos la sesión en el navegador
const STORAGE_KEY = "atrevido_auth";

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Al iniciar la app, intentamos restaurar sesión
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);

        // Opcional: si quieres expiración simple
        // if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        //   localStorage.removeItem(STORAGE_KEY);
        // } else {
        //   setAuth(parsed);
        // }

        setAuth(parsed);
      }
    } catch (e) {
      // Si está corrupto, lo limpiamos
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  function login(sessionData) {
    // sessionData: lo que devuelva tu API (ej: { user: {id, usuario}, token? })
    setAuth(sessionData);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));
  }

  function logout() {
    setAuth(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  const value = useMemo(
    () => ({
      auth,          // datos de sesión (user, token, etc.)
      isLoggedIn: !!auth,
      loadingAuth,   // útil para no “parpadear” pantallas al recargar
      login,
      logout,
    }),
    [auth, loadingAuth]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}