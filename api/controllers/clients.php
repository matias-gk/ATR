<?php
// controllers/clients.php

// Seguridad: Si no viene del index, matar proceso
if (!isset($pdo)) exit;

if ($method === 'GET') {
    try {
        // Agregué 'nombre' explícito además de 'nombre as name' para que el buscador
        // del frontend (que busca c.nombre) nunca falle.
        $sql = "
            SELECT 
                id, 
                nombre,
                nombre as name, 
                rut,
                tipo,
                razon_social,
                giro,
                telefono as phone, 
                email, 
                direccion as address,
                comuna,
                instagram,
                notas,
                origen,
                estado
            FROM clientes 
            ORDER BY nombre ASC
        ";

        $stmt = $pdo->query($sql);
        echo json_encode($stmt->fetchAll());
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
    exit;
}

if ($method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($data['id'])) {
        http_response_code(400);
        echo json_encode(["error" => "ID de cliente no proporcionado"]);
        exit;
    }

    try {
        $sql = "UPDATE clientes SET 
                    nombre = ?, 
                    rut = ?, 
                    tipo = ?, 
                    razon_social = ?, 
                    giro = ?, 
                    telefono = ?, 
                    email = ?, 
                    direccion = ?, 
                    comuna = ?, 
                    instagram = ?, 
                    notas = ?, 
                    origen = ?, 
                    estado = ?
                WHERE id = ?";
        
        $stmt = $pdo->prepare($sql);
        $stmt->execute([
            $data['nombre'] ?? '',
            $data['rut'] ?? '',
            $data['tipo'] ?? '',
            $data['razon_social'] ?? '',
            $data['giro'] ?? '',
            $data['phone'] ?? $data['telefono'] ?? '',
            $data['email'] ?? '',
            $data['address'] ?? $data['direccion'] ?? '',
            $data['comuna'] ?? '',
            $data['instagram'] ?? '',
            $data['notas'] ?? '',
            $data['origen'] ?? '',
            $data['estado'] ?? '',
            $data['id']
        ]);

        echo json_encode(["success" => true, "message" => "Cliente actualizado correctamente"]);
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
    exit;
}

// Si intentas hacer otro tipo de petición:
http_response_code(405);
echo json_encode(["error" => "Método $method no permitido en Clients"]);
exit;

?>