<?php
// api/bootstrap.php

// --- CORS ---
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

$allowed = [
  "http://localhost:5173",
  "https://atr.atrevido.cl",
];

if (in_array($origin, $allowed, true)) {
  header("Access-Control-Allow-Origin: $origin");
  header("Access-Control-Allow-Credentials: true");
} else {
  // Si no hay origin, igual damos una respuesta segura para producción
  header("Access-Control-Allow-Origin: https://atr.atrevido.cl");
}

header("Vary: Origin");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Access-Control-Allow-Methods: GET, POST, PATCH, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

// Preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(200);
  exit();
}

// --- DB ---
require_once __DIR__ . '/config.php';