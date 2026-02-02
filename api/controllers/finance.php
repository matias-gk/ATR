<?php
// controllers/finance.php
if (!isset($pdo)) exit;

if ($method === 'GET') {
    try {
        // 1. OBTENER INGRESOS (Pagos recibidos)
        // Hacemos JOIN con pedidos y clientes para saber quién pagó
        $sqlIngresos = "
            SELECT 
                t.id, 
                t.monto, 
                t.metodo, 
                t.created_at, 
                p.id as pedido_id,
                c.nombre as cliente
            FROM transacciones_pago t
            JOIN pedidos p ON t.pedido_id = p.id
            LEFT JOIN clientes c ON p.cliente_id = c.id
            WHERE t.estado = 'COMPLETADO'
            ORDER BY t.created_at DESC
        ";
        $ingresos = $pdo->query($sqlIngresos)->fetchAll(PDO::FETCH_ASSOC);

        // 2. OBTENER EGRESOS (Compras de Insumos)
        // Calculamos el total gastado (cantidad * costo_unitario)
        $sqlEgresos = "
            SELECT 
                m.id, 
                (m.cantidad * m.costo_unit) as monto, 
                m.created_at, 
                i.nombre as item
            FROM insumo_movimientos m
            JOIN insumos i ON m.insumo_id = i.id
            WHERE m.tipo = 'COMPRA'
            ORDER BY m.created_at DESC
        ";
        $egresos = $pdo->query($sqlEgresos)->fetchAll(PDO::FETCH_ASSOC);

        // 3. Formatear números
        foreach ($ingresos as &$i) $i['monto'] = (float)$i['monto'];
        foreach ($egresos as &$e)  $e['monto'] = (float)$e['monto'];

        echo json_encode([
            "ingresos" => $ingresos,
            "egresos" => $egresos
        ]);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
    exit;
}

http_response_code(405);
echo json_encode(["error" => "Método no permitido"]);
exit;
?>