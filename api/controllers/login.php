<?php
// controllers/login.php

// 1. SEGURIDAD: Verificar que venimos del index.php y tenemos conexión
if (!isset($pdo)) {
    http_response_code(500);
    echo json_encode(["ok" => false, "error" => "Error de conexión interna"]);
    exit;
}

// 2. RECUPERAR DATOS
// NOTA: Usamos la variable $input que ya definió index.php. 
// No leemos 'php://input' de nuevo para evitar que llegue vacío.
$userIngresado = $input['usuario'] ?? '';
$passIngresado = $input['password'] ?? '';

if (empty($userIngresado) || empty($passIngresado)) {
    echo json_encode(["ok" => false, "error" => "Debes ingresar usuario y contraseña"]);
    exit;
}

try {
    // 3. BUSCAR USUARIO EN BASE DE DATOS
    $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE usuario = ? LIMIT 1");
    $stmt->execute([$userIngresado]);
    $usuarioDb = $stmt->fetch(PDO::FETCH_ASSOC);

    // 4. VERIFICAR HASH DE CONTRASEÑA
    // password_verify compara texto plano con el hash de la BD
    if ($usuarioDb && password_verify($passIngresado, $usuarioDb['password_hash'])) {
        
        // Verificar si está activo (opcional, pero recomendado)
        if (isset($usuarioDb['activo']) && $usuarioDb['activo'] == 0) {
             echo json_encode(["ok" => false, "error" => "Usuario desactivado."]);
             exit;
        }

        // LOGIN EXITOSO
        echo json_encode([
            "ok" => true,
            "user" => [
                "id" => $usuarioDb['id'],
                "name" => $usuarioDb['usuario'],
                // Si tienes columna rol úsala, si no, dejamos admin por defecto
                "role" => $usuarioDb['rol'] ?? "admin" 
            ]
        ]);

    } else {
        // ERROR DE CREDENCIALES
        echo json_encode([
            "ok" => false, 
            "error" => "Usuario o contraseña incorrectos."
        ]);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["ok" => false, "error" => "Error del servidor: " . $e->getMessage()]);
}
exit;
?>