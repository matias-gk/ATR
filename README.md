# ATR - Atrevido Manager

## Descripción
ATR (Atrevido Manager) es una plataforma de gestión integral diseñada para tiendas de personalización urbana. Permite administrar pedidos, clientes, finanzas y el flujo de producción de manera eficiente.

## Características Principales
- **Dashboard en Tiempo Real**: Visualización de métricas clave, pedidos recientes y estados financieros.
- **Sistema Kanban**: Gestión visual del flujo de producción (Pendientes, En Proceso, Terminados).
- **Gestión de Pedidos**: Seguimiento detallado de pedidos activos e históricos, incluyendo estados de pago y entrega.
- **Base de Clientes**: Perfiles detallados de clientes con historial de compras y gestión de deudas.
- **Módulo de Finanzas**: Control de ingresos, egresos y saldos pendientes.
- **Manufactura**: Gestión específica para procesos de fabricación e insumos.
- **Licitaciones**: Vista dedicada para el manejo de presupuestos y propuestas.

## Tecnologías Utilizadas
- **Frontend**: React + Vite
- **Estilos**: Tailwind CSS
- **Estado Global**: React Context & Hooks
- **Backend**: API REST personalizada (PHP/MySQL)

## Instalación y Configuración

1. Clona el repositorio:
   ```bash
   git clone https://github.com/matias-gk/ATR.git
   ```

2. Instala las dependencias:
   ```bash
   npm install
   ```

3. Configura las variables de entorno si es necesario (ver archivo de configuración de API).

4. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```

## Estructura del Proyecto
- `/src/views`: Diferentes módulos de la aplicación (Dashboard, Kanban, Clientes, etc.)
- `/src/components`: Componentes reutilizables y modales.
- `/src/hooks`: Lógica de sincronización con la API.
- `/api`: (Si está incluido) Código del servidor backend.

## Contribución
Este es un proyecto privado para la gestión de **Atrevido**.

---
Desarrollado con ❤️ para Atrevido.
