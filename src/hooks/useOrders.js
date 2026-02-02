import { useState, useCallback, useEffect } from "react";
import { apiGet, apiPost, apiPatch } from "../utils/api";

export function useOrders() {
  const [activeOrders, setActiveOrders] = useState([]);
  const [historyOrders, setHistoryOrders] = useState([]);
  const [productionStates, setProductionStates] = useState([]); // <--- Faltaba esto
  const [loading, setLoading] = useState(false);

  // 1. CARGAR PEDIDOS (Genérico)
  const loadOrdersByScope = useCallback(async (scope) => {
    setLoading(true);
    try {
      const data = await apiGet(`/orders?scope=${scope}`);
      if (Array.isArray(data)) {
        if (scope === "history") {
          setHistoryOrders(data);
        } else {
          setActiveOrders(data);
        }
      }
    } catch (error) {
      console.error(`Error cargando orders (${scope}):`, error);
    } finally {
      setLoading(false);
    }
  }, []);

  // 2. CARGAR ESTADOS DEL KANBAN (Esta era la función que faltaba)
  const loadProductionStates = useCallback(async () => {
    try {
      // Usamos la ruta limpia "/estados" que auditamos antes
      const data = await apiGet("/estados");
      if (Array.isArray(data)) {
        setProductionStates(data);
      }
    } catch (error) {
      console.error("Error cargando estados de producción:", error);
    }
  }, []);

  // Carga inicial automática
  useEffect(() => {
    loadOrdersByScope("active");
    loadProductionStates(); // Cargamos las columnas al iniciar
  }, [loadOrdersByScope, loadProductionStates]);

  // 3. CREAR PEDIDO
  const createOrder = useCallback(async (orderData) => {
    try {
      const response = await apiPost("/orders", orderData);
      if (response && response.ok) {
        await loadOrdersByScope("active");
      }
      return response;
    } catch (error) {
      console.error("Error creando pedido:", error);
      throw error;
    }
  }, [loadOrdersByScope]);

  // 4. ACTUALIZAR ESTADO O MOVER (Kanban / Cerrar)
  const updateOrder = useCallback(async (orderId, patch, scopeHint = "active") => {
      // Actualización optimista
      const updateList = (prev) => (prev || []).map((o) => (o.id === orderId ? { ...o, ...patch } : o));
      
      if (scopeHint === "history") {
        setHistoryOrders(updateList);
      } else {
        setActiveOrders(updateList);
      }

      try {
        // A. Cerrar Pedido
        if (patch.status === 'COMPLETADO' || patch.status === 'CANCELADO') {
             await apiPost(`/orders/${orderId}/close`, { reason: patch.status });
             await Promise.all([loadOrdersByScope("active"), loadOrdersByScope("history")]);
        } 
        
        // B. Mover en Kanban
        else if (patch.estado_produccion_codigo) {
             await apiPost(`/orders/${orderId}/move`, { status_code: patch.estado_produccion_codigo });
        }

        return true;
      } catch (e) {
        console.error("Error en updateOrder:", e);
        await loadOrdersByScope(scopeHint); 
        return false;
      }
    },
    [loadOrdersByScope]
  );

  // 5. EDITAR PEDIDO COMPLETO
  const editOrderFull = useCallback(async (orderId, orderData) => {
    try {
      const response = await apiPatch(`/orders/${orderId}`, orderData);
      if (response && response.ok) {
        await Promise.all([
            loadOrdersByScope("active"), 
            loadOrdersByScope("history")
        ]);
      }
      return response;
    } catch (e) {
      console.error("Error editando pedido:", e);
      throw e;
    }
  }, [loadOrdersByScope]);

  return { 
    activeOrders, 
    historyOrders,
    productionStates, // <--- Exportamos el estado
    loading, 
    loadOrdersByScope, 
    loadProductionStates, // <--- Exportamos la función
    createOrder, 
    updateOrder,
    editOrderFull
  };
}