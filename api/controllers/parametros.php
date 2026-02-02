<?php
// controllers/parametros.php

if (!isset($pdo)) exit;

// GET: Obtener todos los parámetros
if ($method === 'GET') {
    try {
        // Usamos alias 'clave as nombre' para que el Frontend lo entienda
        $stmt = $pdo->query("SELECT clave as nombre, valor, updated_at FROM parametros");
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
    exit;
}

// POST/PUT: Guardar parámetros
if ($method === 'POST' || $method === 'PUT') {
    try {
        $pdo->beginTransaction();
        
        // 1. Preparamos las consultas
        $stmtCheck = $pdo->prepare("SELECT COUNT(*) FROM parametros WHERE clave = ?");
        
        // Aquí SÍ actualizamos la fecha updated_at
        $stmtUpdate = $pdo->prepare("UPDATE parametros SET valor = ?, updated_at = NOW() WHERE clave = ?");
        
        // Aquí SÍ insertamos la fecha created_at
        $stmtInsert = $pdo->prepare("INSERT INTO parametros (clave, valor, created_at) VALUES (?, ?, NOW())");

        foreach ($input as $key => $val) {
            // Ignoramos campos de control
            if ($key === 'id' || $key === 'action') continue;

            $stmtCheck->execute([$key]);
            if ($stmtCheck->fetchColumn() > 0) {
                // UPDATE: valor, clave
                $stmtUpdate->execute([$val, $key]);
            } else {
                // INSERT: clave, valor
                $stmtInsert->execute([$key, $val]);
            }
        }

        $pdo->commit();
        echo json_encode(["ok" => true]);
    } catch (Exception $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        http_response_code(500);
        echo json_encode(["error" => $e->getMessage()]);
    }
    exit;
}
?>