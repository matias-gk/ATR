// src/utils/api.js

// Define la URL base única. 
// Al apuntar a /api, el .htaccess lo mandará a index.php
const BASE_URL = "https://atr.atrevido.cl/api";

/**
 * Función genérica para peticiones GET
 */
export async function apiGet(endpoint) {
  // Quitamos la barra inicial si viene, para evitar dobles barras //
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;
  const url = `${BASE_URL}/${cleanEndpoint}`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
    });

    if (!res.ok) {
      // Intentamos leer el error que manda el PHP
      const errorData = await res.json().catch(() => ({})); 
      throw new Error(errorData.error || `Error GET ${res.status}: ${res.statusText}`);
    }

    return await res.json();
  } catch (error) {
    console.error("API GET Error:", error);
    throw error;
  }
}

/**
 * Función genérica para peticiones POST (Crear/Acciones)
 */
export async function apiPost(endpoint, body = {}) {
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;
  const url = `${BASE_URL}/${cleanEndpoint}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || `Error POST ${res.status}: ${res.statusText}`);
    }

    return data;
  } catch (error) {
    console.error("API POST Error:", error);
    throw error;
  }
}

/**
 * Función genérica para peticiones PATCH/PUT (Actualizar)
 */
export async function apiPatch(endpoint, body = {}) {
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;
  const url = `${BASE_URL}/${cleanEndpoint}`;

  try {
    const res = await fetch(url, {
      method: "PATCH", // O PUT, según prefieras, pero index.php acepta ambos
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || `Error PATCH ${res.status}: ${res.statusText}`);
    }

    return data;
  } catch (error) {
    console.error("API PATCH Error:", error);
    throw error;
  }
}