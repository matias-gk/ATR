import { useState, useCallback, useEffect } from "react";
import { apiGet } from "../utils/api";

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGet("/products");
      // CORRECCIÓN: Aquí decía setClients, ahora dice setProducts
      setProducts(Array.isArray(data) ? data : []); 
    } catch (error) {
      console.error("Error cargando productos:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Carga automática al montar
  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  return { products, loadProducts, loading };
}