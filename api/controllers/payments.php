<?php
// api/controllers/payments.php
header('Content-Type: application/json; charset=utf-8');

try {
    require_once __DIR__ . '/../config.php';

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception("Método no permitido");
    }

    // Leer datos del JSON enviado por el modal
    $input = json_decode(file_get_contents('php://input'), true);
    $pedido_id = $input['order_id'] ?? null;
    $monto = $input['amount'] ?? 0;
    $metodo = $input['method'] ?? 'Transferencia';

    if (!$pedido_id || $monto <= 0) {
        throw new Exception("Datos insuficientes (ID o Monto)");
    }

    $pdo->beginTransaction();

    // 1. Insertar en la tabla transacciones_pago
    $sqlPago = "INSERT INTO transacciones_pago (pedido_id, tipo, metodo, monto, estado, created_at) 
                VALUES (:pedido_id, 'ABONO', :metodo, :monto, 'COMPLETADO', NOW())";
    
    $stmtPago = $pdo->prepare($sqlPago);
    $stmtPago->execute([
        'pedido_id' => $pedido_id,
        'metodo'    => $metodo,
        'monto'     => $monto
    ]);

    // 2. Actualizar el campo 'pagado' en la tabla pedidos (sumamos el nuevo monto)
    // Asumo que tu tabla se llama 'pedidos' y el campo de dinero pagado es 'pagado' dentro de financials o similar.
    // Si tu estructura guarda el pagado en una columna directa:
    $sqlUpdate = "UPDATE pedidos SET pagado = pagado + :monto WHERE id = :id";
    $stmtUpdate = $pdo->prepare($sqlUpdate);
    $stmtUpdate->execute(['monto' => $monto, 'id' => $pedido_id]);

    $pdo->commit();

    echo json_encode(["ok" => true, "message" => "Pago registrado exitosamente"]);

} catch (Exception $e) {
    if (isset($pdo)) $pdo->rollBack();
    http_response_code(500);
    echo json_encode(["ok" => false, "error" => $e->getMessage()]);
}