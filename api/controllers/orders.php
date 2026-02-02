<?php
// controllers/orders.php

if (!isset($pdo)) {
    http_response_code(500);
    echo json_encode(["error" => "Error de conexión interna"]);
    exit;
}

/**
 * ==========================================
 * GET: LISTAR PEDIDOS
 * ==========================================
 */
if ($method === 'GET') {
    $scope = $_GET['scope'] ?? 'active';

    $whereClause = "WHERE 1=1";
    if ($scope === 'active') {
        $whereClause .= " AND UPPER(p.estado_pedido) NOT IN ('COMPLETADO', 'CANCELADO')";
    } elseif ($scope === 'history') {
        $whereClause .= " AND UPPER(p.estado_pedido) IN ('COMPLETADO', 'CANCELADO')";
    }

    try {
        $sql = "
            SELECT 
                p.id, 
                p.cliente_id as clientId, 
                c.nombre as clientName, 
                c.telefono as phone, 
                c.email, 
                p.direccion_envio as address, 
                p.comuna_envio,
                p.estado_pedido as estado_pedido, 
                p.estado_produccion_codigo,
                p.fecha_compromiso as deadline, 
                p.notas,
                p.total_bruto,
                p.pagado,
                p.created_at,
                p.cerrado_at
            FROM pedidos p
            LEFT JOIN clientes c ON p.cliente_id = c.id
            $whereClause
            ORDER BY p.id DESC
        ";

        $stmt = $pdo->prepare($sql);
        $stmt->execute();
        $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($orders as &$order) {
            $oid = $order['id'];

            // Items del pedido
            $sqlItems = "
                SELECT 
                    id, 
                    producto_id as productId, 
                    descripcion as name, 
                    cantidad as qty, 
                    precio_unit_neto as unitPrice
                FROM pedido_items
                WHERE pedido_id = ?
            ";
            $stmtI = $pdo->prepare($sqlItems);
            $stmtI->execute([$oid]);
            $order['items'] = $stmtI->fetchAll(PDO::FETCH_ASSOC);

            // Estructura financiera
            $order['financials'] = [
                'total' => (float)($order['total_bruto'] ?? 0),
                'paid'  => (float)($order['pagado'] ?? 0)
            ];
        }

        echo json_encode($orders);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => "Error al cargar pedidos: " . $e->getMessage()]);
    }
    exit;
}

/**
 * ==========================================
 * POST: CREAR, CERRAR, PAGAR
 * ==========================================
 */
if ($method === 'POST') {

    // 1. CERRAR PEDIDO
    if (!empty($id) && $action === 'close') {
        try {
            $nuevoEstado = strtoupper($input['reason'] ?? '');
            if (!in_array($nuevoEstado, ['COMPLETADO', 'CANCELADO'], true)) {
                http_response_code(400);
                echo json_encode(["error" => "El estado debe ser COMPLETADO o CANCELADO"]);
                exit;
            }
            $stmt = $pdo->prepare("UPDATE pedidos SET estado_pedido = ?, cerrado_at = NOW(), updated_at = NOW() WHERE id = ?");
            $stmt->execute([$nuevoEstado, $id]);
            echo json_encode(["ok" => true, "success" => true]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(["error" => $e->getMessage()]);
        }
        exit;
    }

    // 2. REGISTRAR PAGO
    if (!empty($id) && $action === 'payment') {
        try {
            $pdo->beginTransaction();
            $monto = (float)($input['amount'] ?? 0);
            if ($monto <= 0) throw new Exception("Monto inválido");

            $metodo = $input['method'] ?? 'Transferencia';
            $stmt = $pdo->prepare("INSERT INTO transacciones_pago (pedido_id, tipo, metodo, monto, estado, created_at) VALUES (?, 'ABONO', ?, ?, 'COMPLETADO', NOW())");
            $stmt->execute([$id, $metodo, $monto]);

            $stmtUpd = $pdo->prepare("UPDATE pedidos SET pagado = COALESCE(pagado,0) + ? WHERE id = ?");
            $stmtUpd->execute([$monto, $id]);

            $pdo->commit();
            echo json_encode(["ok" => true, "success" => true]);
        } catch (Exception $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            http_response_code(500);
            echo json_encode(["error" => $e->getMessage()]);
        }
        exit;
    }

// ------------------------------------------
    // X. MOVER DE ESTADO (KANBAN): POST /orders/{id}/move
    // ------------------------------------------
    if (!empty($id) && $action === 'move') {
        try {
            $nuevoCodigo = $input['status_code'] ?? null;

            if (empty($nuevoCodigo)) {
                http_response_code(400);
                echo json_encode(["error" => "Falta el código de estado"]);
                exit;
            }

            // Validamos que el estado exista (opcional, pero recomendado)
            // Si confías en tu frontend, puedes saltar este SELECT
            $stmtCheck = $pdo->prepare("SELECT id FROM estados_produccion WHERE codigo = ?");
            $stmtCheck->execute([$nuevoCodigo]);
            if (!$stmtCheck->fetch()) {
                throw new Exception("Código de producción inválido: " . $nuevoCodigo);
            }

            $stmt = $pdo->prepare("UPDATE pedidos SET estado_produccion_codigo = ?, updated_at = NOW() WHERE id = ?");
            $stmt->execute([$nuevoCodigo, $id]);

            echo json_encode(["ok" => true, "success" => true]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(["error" => $e->getMessage()]);
        }
        exit;
    }

    // 3. CREAR NUEVO PEDIDO
    if (empty($id)) {
        try {
            $pdo->beginTransaction();

            // A) Cliente
            $clientId = $input['clientId'] ?? $input['client_id'] ?? null;
            if (empty($clientId)) {
                $nombreNuevo = $input['clientName'] ?? $input['client_name'] ?? $input['cliente_nombre'] ?? $input['searchTerm'] ?? null;
                if (!$nombreNuevo || trim($nombreNuevo) === '') {
                     $nombreNuevo = 'Cliente Nuevo ' . date('d/m H:i');
                }
                $stmtC = $pdo->prepare("INSERT INTO clientes (nombre, telefono, email, direccion, created_at) VALUES (?, ?, ?, ?, NOW())");
                $stmtC->execute([$nombreNuevo, $input['phone'] ?? '', $input['email'] ?? '', $input['address'] ?? '']);
                $clientId = $pdo->lastInsertId();
            }

            // B) Pedido
            $totalBruto = (float)($input['financials']['total'] ?? 0);
            $subtotal = $totalBruto / 1.19;
            $impuesto = $totalBruto - $subtotal;
            $initialPayment = (float)($input['initial_payment'] ?? 0);

            $stmtP = $pdo->prepare("
                INSERT INTO pedidos (
                    cliente_id, estado_pedido, estado_produccion_codigo, fecha_compromiso, 
                    direccion_envio, subtotal_neto, impuesto_monto, total_bruto, pagado, notas, created_at
                ) VALUES (?, 'ACTIVO', 'SOLICITUD_RECIBIDA', ?, ?, ?, ?, ?, ?, ?, NOW())
            ");
            
            $stmtP->execute([
                $clientId, 
                $input['deadline'] ?? null,
                $input['address'] ?? '',
                $subtotal, $impuesto, $totalBruto,
                $initialPayment,
                $input['notes'] ?? ''
            ]);
            $orderId = $pdo->lastInsertId();
            
            if ($initialPayment > 0) {
                $stmtT = $pdo->prepare("INSERT INTO transacciones_pago (pedido_id, tipo, metodo, monto, estado, created_at) VALUES (?, 'ABONO', ?, ?, 'COMPLETADO', NOW())");
                $stmtT->execute([$orderId, 'Transferencia', $initialPayment]);
            }

            // C) Items (AQUÍ ESTÁ LA CORRECCIÓN)
            if (!empty($input['items']) && is_array($input['items'])) {
                $stmtI = $pdo->prepare("INSERT INTO pedido_items (pedido_id, producto_id, descripcion, cantidad, precio_unit_neto, subtotal_item_neto) VALUES (?, ?, ?, ?, ?, ?)");
                
                foreach ($input['items'] as $it) {
                    $qty = (int)($it['qty'] ?? 1);
                    $unit = (float)($it['unit_price'] ?? $it['unitPrice'] ?? 0);
                    
                    // CORRECCIÓN: Si el ID es 0 o vacío, mandamos NULL a la BD
                    $rawId = $it['product_id'] ?? $it['productId'] ?? null;
                    $productId = (empty($rawId) || $rawId == 0) ? null : $rawId;
                    
                    $stmtI->execute([
                        $orderId, 
                        $productId, // Ahora esto puede ser NULL en vez de 0
                        $it['name'] ?? $it['descripcion'] ?? 'Sin descripción', 
                        $qty, 
                        $unit,
                        ($qty * $unit)
                    ]);
                }
            }

            $pdo->commit();
            echo json_encode(["ok" => true, "id" => $orderId]);

        } catch (Exception $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            http_response_code(500);
            echo json_encode(["error" => $e->getMessage()]);
        }
        exit;
    }

    http_response_code(400);
    echo json_encode(["error" => "Acción POST no reconocida"]);
    exit;
}

/**
 * ==========================================
 * PUT: EDITAR PEDIDO COMPLETO
 * ==========================================
 */
if ($method === 'PUT') {
    if (empty($id)) {
        http_response_code(400); echo json_encode(["error" => "ID de pedido requerido"]); exit;
    }

    try {
        $pdo->beginTransaction();

        // 1. Validar / Crear Cliente (Igual que en crear)
        $clientId = $input['clientId'] ?? $input['client_id'] ?? null;
        if (empty($clientId)) {
            // Si editó el nombre y lo dejó como texto libre, buscamos o creamos
            $nombreNuevo = $input['clientName'] ?? $input['client_name'] ?? 'Cliente Editado';
            $stmtC = $pdo->prepare("INSERT INTO clientes (nombre, telefono, email, direccion, created_at) VALUES (?, ?, ?, ?, NOW())");
            $stmtC->execute([$nombreNuevo, $input['phone']??'', $input['email']??'', $input['address']??'']);
            $clientId = $pdo->lastInsertId();
        }

        // 2. Cálculos Financieros
        $totalBruto = (float)($input['financials']['total'] ?? 0);
        $subtotal = $totalBruto / 1.19;
        $impuesto = $totalBruto - $subtotal;

        // 3. Actualizar Cabecera del Pedido
        $stmtUpd = $pdo->prepare("
            UPDATE pedidos SET 
                cliente_id = ?, 
                fecha_compromiso = ?,
                direccion_envio = ?,
                subtotal_neto = ?,
                impuesto_monto = ?,
                total_bruto = ?,
                notas = ?,
                updated_at = NOW()
            WHERE id = ?
        ");
        
        $stmtUpd->execute([
            $clientId,
            $input['deadline'] ?? null,
            $input['address'] ?? '',
            $subtotal, $impuesto, $totalBruto,
            $input['notes'] ?? '',
            $id
        ]);

        // 4. Actualizar Items (Estrategia: Borrar y Recrear)
        // Es lo más seguro para evitar inconsistencias de IDs
        $pdo->prepare("DELETE FROM pedido_items WHERE pedido_id = ?")->execute([$id]);

        if (!empty($input['items']) && is_array($input['items'])) {
            $stmtI = $pdo->prepare("INSERT INTO pedido_items (pedido_id, producto_id, descripcion, cantidad, precio_unit_neto, subtotal_item_neto) VALUES (?, ?, ?, ?, ?, ?)");
            
            foreach ($input['items'] as $it) {
                $qty = (int)($it['qty'] ?? 1);
                $unit = (float)($it['unit_price'] ?? $it['unitPrice'] ?? 0);
                
                // Manejo de ID genérico para ítems manuales
                $rawId = $it['product_id'] ?? $it['productId'] ?? null;
                $productId = (empty($rawId) || $rawId == 0) ? null : $rawId; // O usa tu ID genérico si preferiste esa opción

                $stmtI->execute([
                    $id, 
                    $productId, 
                    $it['name'] ?? $it['descripcion'] ?? 'Item', 
                    $qty, 
                    $unit,
                    ($qty * $unit)
                ]);
            }
        }

        $pdo->commit();
        echo json_encode(["ok" => true, "message" => "Pedido actualizado"]);

    } catch (Exception $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
    exit;
}

http_response_code(405);
echo json_encode(["error" => "Método HTTP no permitido"]);
exit;
?>