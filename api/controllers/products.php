<?php
// controllers/products.php

// Seguridad: Si no viene del index, matar proceso
if (!isset($pdo)) exit;

/**
 * ==========================================
 * GET: LISTAR PRODUCTOS (Simple o Full)
 * ==========================================
 */
if ($method === 'GET') {
    try {
        // 1. Obtener productos activos
        // Agregamos 'precio_base_neto' subconsulta para tener el precio al día
        $sql = "SELECT 
                    p.id, p.nombre, p.categoria, p.tiempo_trabajo_min, p.margen_objetivo, p.activo,
                    (SELECT precio_base_neto FROM productos_precios pp 
                     WHERE pp.producto_id = p.id AND pp.vigente = 1 
                     ORDER BY pp.created_at DESC LIMIT 1) as price
                FROM productos p 
                WHERE p.activo = 1 
                ORDER BY p.nombre ASC";
        
        $stmt = $pdo->query($sql);
        $productos = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Si piden ?full=true (para Manufactura), cargamos recetas masivamente
        // (Esta es la lógica optimizada de tu archivo original)
        if (isset($_GET['full']) && $_GET['full'] === 'true') {
            
            // 2. Obtener TODAS las recetas de una sola vez
            $stmtRecetas = $pdo->query("SELECT producto_id, insumo_id, cantidad FROM producto_recetas");
            $recetas = $stmtRecetas->fetchAll(PDO::FETCH_ASSOC);

            // 3. Mapear recetas en memoria
            $recetasMap = [];
            foreach($recetas as $r) {
                $recetasMap[$r['producto_id']][] = [
                    'insumo_id' => $r['insumo_id'],
                    'cantidad' => $r['cantidad']
                ];
            }

            // 4. Asignar al array principal
            foreach($productos as &$p) {
                // Formateo de tipos
                $p['price'] = (float)($p['price'] ?? 0);
                $p['tiempo_trabajo_min'] = (int)($p['tiempo_trabajo_min'] ?? 0);
                $p['margen_objetivo'] = (float)($p['margen_objetivo'] ?? 30);
                
                // Inyectar receta
                $p['receta'] = isset($recetasMap[$p['id']]) ? $recetasMap[$p['id']] : [];
            }
        } else {
            // Formateo simple para lista de pedidos (sin recetas)
            foreach ($productos as &$p) {
                $p['price'] = (float)($p['price'] ?? 0);
            }
        }

        echo json_encode($productos);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
    exit;
}

/**
 * ==========================================
 * POST / PUT: GUARDAR PRODUCTO Y RECETA
 * ==========================================
 */
if ($method === 'POST' || $method === 'PUT' || $method === 'PATCH') {
    
    // Si es edición, necesitamos el ID (ya sea por URL o en el body)
    $prodId = $id ?? $input['id'] ?? null;
    $isNew = empty($prodId);

    try {
        $pdo->beginTransaction();

        // 1. Insertar o Actualizar Producto
        if ($isNew) {
            $stmt = $pdo->prepare("INSERT INTO productos (nombre, tiempo_trabajo_min, margen_objetivo, categoria, activo, created_at) VALUES (?, ?, ?, ?, 1, NOW())");
            $stmt->execute([
                $input['nombre'],
                $input['tiempo_trabajo_min'] ?? 0,
                $input['margen_objetivo'] ?? 30,
                $input['categoria'] ?? 'General'
            ]);
            $prodId = $pdo->lastInsertId();
        } else {
            $stmt = $pdo->prepare("UPDATE productos SET nombre = ?, tiempo_trabajo_min = ?, margen_objetivo = ? WHERE id = ?");
            $stmt->execute([
                $input['nombre'],
                $input['tiempo_trabajo_min'],
                $input['margen_objetivo'],
                $prodId
            ]);
        }

        // 2. Actualizar Receta (Estrategia: Borrón y cuenta nueva)
        // Borramos ingredientes anteriores
        $stmtDel = $pdo->prepare("DELETE FROM producto_recetas WHERE producto_id = ?");
        $stmtDel->execute([$prodId]);

        // Insertamos los nuevos
        if (!empty($input['receta']) && is_array($input['receta'])) {
            $stmtIns = $pdo->prepare("INSERT INTO producto_recetas (producto_id, insumo_id, cantidad) VALUES (?, ?, ?)");
            foreach ($input['receta'] as $item) {
                // Validamos que venga insumo y cantidad > 0
                if(!empty($item['insumo_id']) && isset($item['cantidad']) && $item['cantidad'] > 0) {
                    $stmtIns->execute([$prodId, $item['insumo_id'], $item['cantidad']]);
                }
            }
        }

        $pdo->commit();
        echo json_encode(["ok" => true, "id" => $prodId, "message" => "Producto guardado correctamente"]);

    } catch (Exception $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
    exit;
}

// Método no soportado
http_response_code(405);
echo json_encode(["error" => "Método no permitido"]);
exit;
?>