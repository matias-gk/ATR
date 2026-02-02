import { useState, useCallback, useEffect } from "react";
import { apiGet, apiPost } from "../utils/api";

export function useClients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      // RUTA LIMPIA
      const data = await apiGet("/clients");
      setClients(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error cargando clientes:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Carga automática al montar
  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const updateClient = useCallback(async (id, data) => {
    try {
      const res = await apiPost("/clients", { ...data, id });
      if (res.error) throw new Error(res.error);
      await loadClients();
      return res;
    } catch (error) {
      console.error("Error actualizando cliente:", error);
      throw error;
    }
  }, [loadClients]);

  return { clients, loadClients, updateClient, loading };
}