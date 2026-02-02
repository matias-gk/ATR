<?php
// api/index.php

// 1. CORS Y HEADERS
// IMPORTANTE: Comentamos estas líneas porque tu servidor (Apache/cPanel)
// YA está enviando estos encabezados. Si los descomentas, tendrás el error "*, *".
 header("Access-Control-Allow-Origin: *");
 header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, PATCH, OPTIONS");
 header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

// Este SÍ lo dejamos, porque define el formato de respuesta
header("Content-Type: application/json; charset=UTF-8");

// 2. MANEJO DE PRE-FLIGHT (OPTIONS)
// Aunque el servidor maneje CORS, PHP debe responder OK a la pregunta "¿Puedo entrar?"
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// 3. CARGAR CONFIGURACIÓN
require_once 'config.php';

// 4. LEER JSON ENTRANTE
$input = json_decode(file_get_contents('php://input'), true) ?? [];
$method = $_SERVER['REQUEST_METHOD'];

// 5. ENRUTAMIENTO
$requestUri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$scriptName = dirname($_SERVER['SCRIPT_NAME']); 
$path = str_replace($scriptName, '', $requestUri);
$path = trim($path, '/');

$segments = explode('/', $path);
$resource = $segments[0] ?? null;
$id       = $segments[1] ?? null;
$action   = $segments[2] ?? null;

// 6. SWITCH DE CONTROLADORES
switch ($resource) {
    case 'orders':
        require 'controllers/orders.php';
        break;

    case 'products':
        require 'controllers/products.php';
        break;

    case 'clients':
        require 'controllers/clients.php';
        break;
        
    case 'estados':
        require 'controllers/estados.php';
        break;

    case 'insumos':
        require 'controllers/insumos.php';
        break;

    case 'parametros':
        require 'controllers/parametros.php';
        break;

    case 'payments':
        require 'controllers/payments.php';
        break;
        
    case 'finance':
        require 'controllers/finance.php';
        break;

    case 'auth':
        if ($id === 'login') {
            require 'controllers/login.php';
        } else {
            http_response_code(404);
            echo json_encode(["error" => "Endpoint no válido"]);
        }
        break;

    case 'test':
        echo json_encode(["status" => "API funcionando", "path" => $path]);
        break;

    default:
        http_response_code(404);
        echo json_encode(["error" => "Recurso no encontrado: $resource"]);
        break;
}
?>