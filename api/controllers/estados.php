<?php
// controllers/estados.php

// Seguridad: Si no viene del index, matar proceso
if (!isset($pdo)) exit;

if ($method === 'GET') {
    try {
        $sql = "SELECT id, codigo, nombre, orden FROM estados_produccion ORDER BY orden ASC";
        $stmt = $pdo->query($sql);
        
        // Devolvemos array puro
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
        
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