<?php
// controllers/insumos.php

if (!isset($pdo)) exit;

/**
 * GET: LISTAR INSUMOS
 */
if ($method === 'GET') {
    try {
        $sql = "SELECT id, nombre, unidad, unidad_compra, factor_conversion, 
                merma_pct, stock_actual, stock_minimo, precio_promedio, activo 
                FROM insumos 
                WHERE activo = 1 
                ORDER BY nombre ASC";
        
        $stmt = $pdo->query($sql);
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
    exit;
}

/**
 * POST: CREAR O REGISTRAR COMPRA
 */
if ($method === 'POST') {
    
    // --- CASO A: REGISTRAR COMPRA (POST /insumos/purchase) ---
    if ($action === 'purchase') {
        if(empty($input['insumo_id']) || empty($input['cantidad']) || !isset($input['costo_total'])) {
            http_response_code(400);
            echo json_encode(["error" => "Faltan datos de la compra"]);
            exit;
        }

        try {
            $pdo->beginTransaction();

            // 1. Bloqueamos la fila para lectura/escritura (FOR UPDATE)
            $stmt = $pdo->prepare("SELECT stock_actual, precio_promedio, factor_conversion FROM insumos WHERE id = ? FOR UPDATE");
            $stmt->execute([$input['insumo_id']]);
            $insumo = $stmt->fetch(PDO::FETCH_ASSOC);

            if(!$insumo) throw new Exception("Insumo no encontrado");

            // 2. Cивlculos PPP (Precio Promedio Ponderado)
            $cantCompra = floatval($input['cantidad']);     // ej: 2 rollos
            $costoTotal = floatval($input['costo_total']);  // ej: 50.000 pesos
            $factor     = floatval($insumo['factor_conversion'] ?: 1); // ej: 100 mts
            
            $cantEntradaUso = $cantCompra * $factor; // ej: 200 mts

            $stockActual = floatval($insumo['stock_actual']);
            $pppActual   = floatval($insumo['precio_promedio']);
            $valorActual = $stockActual * $pppActual;

            $nuevoStock = $stockActual + $cantEntradaUso;
            $nuevoValorTotal = $valorActual + $costoTotal;

            // Evitar divisiиоn por cero
            $nuevoPPP = ($nuevoStock > 0) ? ($nuevoValorTotal / $nuevoStock) : 0;

            // 3. Update Insumo
            $upd = $pdo->prepare("UPDATE insumos SET stock_actual = ?, precio_promedio = ? WHERE id = ?");
            $upd->execute([$nuevoStock, $nuevoPPP, $input['insumo_id']]);

            // 4. Log Movimiento
            $log = $pdo->prepare("INSERT INTO insumo_movimientos (insumo_id, tipo, cantidad, costo_unit, nota, created_at) VALUES (?, 'COMPRA', ?, ?, ?, NOW())");
            
            $costoUnitReal = ($cantEntradaUso > 0) ? ($costoTotal / $cantEntradaUso) : 0;
            $nota = "Compra: $cantCompra u.compra (F:$factor). PPP: " . number_format($pppActual, 0) . " -> " . number_format($nuevoPPP, 0);

            $log->execute([$input['insumo_id'], $cantEntradaUso, $costoUnitReal, $nota]);

            $pdo->commit();
            echo json_encode(["ok" => true, "nuevo_stock" => $nuevoStock, "nuevo_ppp" => $nuevoPPP]);

        } catch (Exception $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            http_response_code(500);
            echo json_encode(["error" => $e->getMessage()]);
        }
        exit;
    }

    // --- CASO B: CREAR INSUMO (POST /insumos) ---
    if (empty($id) && empty($action)) {
        try {
            if (empty($input['nombre'])) throw new Exception("El nombre es obligatorio");

            $sql = "INSERT INTO insumos (nombre, unidad, unidad_compra, factor_conversion, merma_pct, stock_actual, stock_minimo, precio_promedio, activo) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, 0, 1)";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute([
                $input['nombre'],
                $input['unidad'] ?? 'unid',
                $input['unidad_compra'] ?? 'unid',
                $input['factor_conversion'] ?? 1,
                $input['merma_pct'] ?? 0,
                $input['stock_actual'] ?? 0,
                $input['stock_minimo'] ?? 0
            ]);

            echo json_encode(["ok" => true, "id" => $pdo->lastInsertId()]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(["error" => $e->getMessage()]);
        }
        exit;
    }
}

/**
 * PUT/PATCH: ACTUALIZAR INSUMO (PUT /insumos/{id})
 */
if ($method === 'PUT' || $method === 'PATCH') {
    if (!empty($id)) {
        try {
            $sql = "UPDATE insumos SET 
                    nombre = ?, unidad = ?, unidad_compra = ?, factor_conversion = ?, 
                    merma_pct = ?, stock_minimo = ? 
                    WHERE id = ?";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute([
                $input['nombre'],
                $input['unidad'],
                $input['unidad_compra'],
                $input['factor_conversion'],
                $input['merma_pct'],
                $input['stock_minimo'],
                $id
            ]);

            echo json_encode(["ok" => true]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(["error" => $e->getMessage()]);
        }
        exit;
    }
}

http_response_code(405);
echo json_encode(["error" => "Mижtodo no permitido"]);
exit;
?>