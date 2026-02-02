<?php
// api/controllers/close_order.php
header('Content-Type: application/json; charset=utf-8');

try {
    require_once __DIR__ . '/../config.php';

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception("Método no permitido");
    }

    $input = json_decode(file_get_contents('php://input'), true);
    $pedido_id = $input['order_id'] ?? null;
    $razon = $input['reason'] ?? 'Completado'; // Viene del modal: 'Completado' o 'Cancelado'

    if (!$pedido_id) {
        throw new Exception("ID de pedido no proporcionado");
    }

    // Convertimos la razón al formato de tu base de datos (mayúsculas)
    $nuevoEstado = strtoupper($razon);

    // Actualizamos el pedido. Marcamos 'cerrado_at' para el historial.
    $sql = "UPDATE pedidos 
            SET estado_pedido = :estado_pedido, 
                cerrado_at = NOW() 
            WHERE id = :id";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        'estado_pedido' => $nuevoEstado,
        'id'     => $pedido_id
    ]);

    echo json_encode(["ok" => true, "message" => "Pedido cerrado como $nuevoEstado"]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["ok" => false, "error" => $e->getMessage()]);
}