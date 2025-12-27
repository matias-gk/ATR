// src/utils/api.js

// 1. Definimos la URL de tu servidor real
const BASE_URL = "https://atr.atrevido.cl";

export async function apiGet(endpoint) {
  // Si endpoint ya trae "https...", lo usa. Si no, le pega la BASE_URL
  const url = endpoint.startsWith("http") ? endpoint : `${BASE_URL}${endpoint}`;
  
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`GET ${url} failed (${res.status})`);
  return res.json();
}

export async function apiPost(endpoint, body) {
  // Lo mismo aquí: aseguramos la ruta completa
  const url = endpoint.startsWith("http") ? endpoint : `${BASE_URL}${endpoint}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  
  const data = await res.json().catch(() => ({}));
  
  if (!res.ok) {
     // Mostramos el error que venga del PHP
     throw new Error(data?.error || `POST ${url} failed (${res.status})`);
  }
  return data;
}

export async function apiPatch(endpoint, body) {
  const url = endpoint.startsWith("http") ? endpoint : `${BASE_URL}${endpoint}`;
  
  const res = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `PATCH ${url} failed (${res.status})`);
  return data;
}