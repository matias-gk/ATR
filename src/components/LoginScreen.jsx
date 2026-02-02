import React, { useState } from "react"; // <--- FALTABA ESTO
import { apiPost } from "../utils/api";
import { AlertCircle, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export default function LoginScreen() {
  const { login } = useAuth();

  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // CORRECCIÓN DE RUTA:
      // Usamos "/auth/login" limpio. api.js se encarga de poner https://.../api
      const res = await apiPost("/auth/login", {
        usuario: user,
        password: pass,
      });

      if (!res?.ok) {
        setError(res?.error || "Credenciales incorrectas");
        return;
      }

      // Si todo sale bien, logueamos
      login(res.user);
    } catch (err) {
      console.error(err);
      setError("Error de conexión o credenciales inválidas");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tighter">
            ATREVIDO<span className="text-blue-600">.</span>
          </h1>
          <p className="text-slate-500 mt-2">Sistema de Gestión de Pedidos</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Usuario</label>
            <input
              type="text"
              className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 ring-blue-500 outline-none transition-all"
              placeholder="Ej: admin"
              value={user}
              onChange={(e) => setUser(e.target.value)}
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
            <input
              type="password"
              className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 ring-blue-500 outline-none transition-all"
              placeholder="••••••••"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              disabled={loading}
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2">
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <button
            disabled={loading}
            className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Verificando..." : (<><Lock size={18} /> Ingresar al Sistema</>)}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400 mt-6">AtrevidoManager</p>
      </div>
    </div>
  );
}