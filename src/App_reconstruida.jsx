import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Factory, 
  Package, 
  Users, 
  Settings, 
  Plus, 
  Search, 
  X, 
  DollarSign, 
  FileText, 
  ChevronRight, 
  Save,
  Trash2,
  AlertCircle,
  CheckCircle,
  Lock,
  LogOut,
  Menu
} from 'lucide-react';

// --- CONFIGURACIÓN ---
// CAMBIA ESTO POR LA URL DE TU CARPETA API EN EL SERVIDOR
const API_URL = "https://atr.atrevido.cl/api"; 

// --- COMPONENTES AUXILIARES ---

const Card = ({ title, value, icon: Icon, subtext, color = "text-blue-600", onClick }) => (
  <div 
    onClick={onClick}
    className={`bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex items-start justify-between animate-fade-in transition-transform hover:scale-105 ${onClick ? 'cursor-pointer' : ''}`}
  >
    <div>
      <p className="text-gray-500 text-sm font-medium mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-gray-800">{value}</h3>
      {subtext && <p className="text-xs text-gray-400 mt-2">{subtext}</p>}
    </div>
    <div className={`p-3 rounded-full bg-opacity-10 ${color.replace('text-', 'bg-')}`}>
      <Icon className={`w-6 h-6 ${color}`} />
    </div>
  </div>
);

const Badge = ({ children, color = "gray" }) => {
  const colors = {
    red: "bg-red-100 text-red-800",
    green: "bg-green-100 text-green-800",
    blue: "bg-blue-100 text-blue-800",
    yellow: "bg-yellow-100 text-yellow-800",
    purple: "bg-purple-100 text-purple-800",
    gray: "bg-gray-100 text-gray-800",
  };
  return <span className={`px-2 py-1 rounded-full text-xs font-semibold ${colors[color] || colors.gray}`}>{children}</span>;
};

// --- MÓDULOS PRINCIPALES ---

const DashboardModule = ({ orders, clients, products, setActiveTab }) => {
  const stats = useMemo(() => {
    const safeOrders = Array.isArray(orders) ? orders : [];
    const safeProducts = Array.isArray(products) ? products : [];

    // Pedidos activos (no cerrados)
    const activeOrdersCount = safeOrders.filter(
      (o) => !["Completado", "Cancelado", "Reembolso"].includes(o.estado_pedido)
    ).length;

    const totalVentas = safeOrders.reduce(
      (acc, o) => acc + (parseInt(o.total, 10) || 0),
      0
    );

    const totalDeuda = safeOrders.reduce((acc, o) => {
      const total = parseInt(o.total, 10) || 0;
      const abonos = parseInt(o.abonos, 10) || 0;
      return acc + (total - abonos);
    }, 0);

    // Producto estrella
    const ventasPorProducto = {};
    safeOrders.forEach((o) => {
      if (Array.isArray(o.items)) {
        o.items.forEach((i) => {
          const pid = i.producto_id;
          const qty = parseInt(i.cantidad, 10) || 0;
          ventasPorProducto[pid] = (ventasPorProducto[pid] || 0) + qty;
        });
      }
    });

    const bestSellerId =
      Object.keys(ventasPorProducto).length > 0
        ? Object.keys(ventasPorProducto).reduce((a, b) =>
            ventasPorProducto[a] > ventasPorProducto[b] ? a : b
          )
        : null;

    const bestSeller = safeProducts.find(
      (p) => p.id === parseInt(bestSellerId, 10)
    );

    return { totalVentas, totalDeuda, activeOrdersCount, bestSeller, safeProducts };
  }, [orders, products]);

  const lowStock = stats.safeProducts.filter((p) => (p.stock ?? 0) < 50);

  return (
    <div className="space-y-6 animate-fade-in">
      <h2 className="text-2xl font-bold text-gray-800">Dashboard General</h2>

      {/* Tarjetas KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card
          title="Pedidos Activos"
          value={stats.activeOrdersCount}
          icon={Package}
          color="text-blue-600"
          subtext="Ir a Gestión de Ventas"
          onClick={() => setActiveTab("sales")}
        />
        <Card
          title="Ventas Históricas"
          value={`$${stats.totalVentas.toLocaleString()}`}
          icon={DollarSign}
          color="text-green-600"
          subtext="Ver reporte financiero"
          onClick={() => setActiveTab("finance")}
        />
        <Card
          title="Deuda por Cobrar"
          value={`$${stats.totalDeuda.toLocaleString()}`}
          icon={AlertCircle}
          color="text-red-500"
          subtext="Ver listado de deudas"
          onClick={() => setActiveTab("debts")}
        />
        <Card
          title="Producto Estrella"
          value={stats.bestSeller?.sku || "N/A"}
          icon={ShoppingCart}
          color="text-purple-600"
          subtext={stats.bestSeller?.nombre || "Ir a inventario"}
          onClick={() => setActiveTab("inventory")}
        />
      </div>

      {/* Paneles inferiores */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Resumen Financiero</h3>
          <div className="h-40 flex items-end space-x-2">
            <div className="w-full bg-gray-50 rounded-lg flex items-end justify-between px-4 pb-2 h-full">
              {[40, 70, 45, 90, 60, 85].map((h, i) => (
                <div
                  key={i}
                  className="w-8 bg-blue-500 rounded-t-md hover:bg-blue-600 transition-all"
                  style={{ height: `${h}%` }}
                  title={`Semana ${i + 1}`}
                />
              ))}
            </div>
          </div>
          <p className="text-center text-xs text-gray-400 mt-2">
            Ventas últimas 6 semanas
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Alertas de Stock Bajo</h3>
          <div className="space-y-3">
            {lowStock.map((p) => (
              <div
                key={p.id}
                className="flex justify-between items-center p-3 bg-red-50 rounded-lg"
              >
                <div>
                  <p className="font-medium text-red-900">{p.nombre}</p>
                  <p className="text-xs text-red-700">SKU: {p.sku}</p>
                </div>
                <span className="font-bold text-red-600">{p.stock} un.</span>
              </div>
            ))}
            {lowStock.length === 0 && (
              <p className="text-gray-500">Todo el stock está saludable.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};


// --- MODAL DETALLE PEDIDO (ACTUALIZADO) ---
const OrderDetailModal = ({ order, isOpen, onClose, clients, products, onAddPayment, onCloseOrder, onUpdateObs }) => {
  if (!isOpen || !order) return null;
  
  const client = clients.find(c => c.id === order.cliente_id);
  const totalNum = parseInt(order.total, 10) || 0;
  const abonosNum = parseInt(order.abonos, 10) || 0;
  const deuda = totalNum - abonosNum;
  const [payAmount, setPayAmount] = useState('');
  
  // Estado para edición de observaciones
  const [localObs, setLocalObs] = useState(order.observaciones || '');
  const [isEditingObs, setIsEditingObs] = useState(false);

  // Resetear obs local si cambia el pedido seleccionado
  useEffect(() => {
    setLocalObs(order.observaciones || '');
    setIsEditingObs(false);
  }, [order]);

  const handlePay = () => {
  const amt = parseInt(payAmount, 10) || 0;
  if (amt <= 0) return;

  onAddPayment(order.id, amt);
  setPayAmount("");
};


  const handleSaveObs = () => {
    onUpdateObs(order.id, localObs);
    setIsEditingObs(false);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-100">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Pedido #{order.id}</h2>
            <div className="flex gap-2 items-center text-sm text-gray-500">
              <span>{order.fecha_ingreso}</span>
              <span>•</span>
              <span className="font-medium text-blue-600">{client?.nombre}</span>
              {order.estado_pedido && order.estado_pedido !== 'Activo' && (
                 <span className="ml-2 bg-gray-200 text-gray-700 px-2 py-0.5 rounded text-xs">{order.estado_pedido}</span>
              )}
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full"><X size={20} /></button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-6">
            <div>
              <h3 className="font-bold text-gray-700 mb-3 flex items-center gap-2"><Package size={18} /> Ítems</h3>
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                {Array.isArray(order.items) && order.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center border-b border-gray-200 pb-2 last:border-0">
                    <div>
                      <p className="font-medium text-gray-800">{item.producto_id}</p>
                      <p className="text-xs text-gray-500">{item.cantidad} x ${parseInt(item.precio_unitario).toLocaleString()}</p>
                    </div>
                    <p className="font-bold text-gray-700">${(item.cantidad * item.precio_unitario).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* EDICIÓN DE OBSERVACIONES */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-bold text-gray-700">Observaciones</h3>
                {!isEditingObs ? (
                  <button onClick={() => setIsEditingObs(true)} className="text-xs text-blue-600 hover:underline">Modificar</button>
                ) : (
                  <div className="flex gap-2">
                    <button onClick={() => setIsEditingObs(false)} className="text-xs text-gray-500">Cancelar</button>
                    <button onClick={handleSaveObs} className="text-xs bg-blue-600 text-white px-2 py-1 rounded shadow-sm">Guardar</button>
                  </div>
                )}
              </div>
              
              {isEditingObs ? (
                <textarea 
                  className="w-full border p-2 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                  rows="3" 
                  value={localObs} 
                  onChange={(e) => setLocalObs(e.target.value)}
                />
              ) : (
                <div className="w-full border border-gray-200 bg-gray-50 rounded-lg p-3 text-sm min-h-[60px] text-gray-600">
                  {localObs || "Sin observaciones registradas."}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
              <h3 className="font-bold text-gray-800 mb-3 border-b pb-2">Finanzas</h3>
              <div className="flex justify-between text-lg font-bold text-blue-600">
                <span>Total:</span><span>${parseInt(order.total).toLocaleString()}</span>
              </div>
              <div className="mt-4 pt-4 border-t border-dashed">
                 <div className="flex justify-between text-sm text-green-600 font-bold mb-1">
                    <span>Abonado:</span><span>- ${parseInt(order.abonos).toLocaleString()}</span>
                 </div>
                 <div className="flex justify-between text-lg font-bold text-red-600 bg-red-50 p-2 rounded">
                    <span>Deuda:</span><span>${deuda.toLocaleString()}</span>
                 </div>
              </div>
            </div>

            {deuda > 0 && (
              <div className="bg-gray-100 p-4 rounded-lg">
                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Registrar Abono</label>
                <div className="flex gap-2">
                  <input type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full border rounded px-2 py-1 text-sm outline-none" placeholder="$" />
                  <button onClick={handlePay} className="bg-green-600 text-white p-2 rounded hover:bg-green-700"><CheckCircle size={16} /></button>
                </div>
              </div>
            )}

            {/* BOTONES DE CIERRE DE PEDIDO */}
            <div className="border-t pt-4">
              <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Cerrar Pedido</label>
              <div className="grid grid-cols-1 gap-2">
                <button onClick={() => onCloseOrder(order.id, 'Completado')} className="py-2 bg-green-600 text-white rounded text-sm hover:bg-green-700 transition-colors font-medium">
                  ✓ Completado
                </button>
                <button onClick={() => onCloseOrder(order.id, 'Cancelado')} className="py-2 bg-red-50 text-red-600 border border-red-200 rounded text-sm hover:bg-red-100 transition-colors">
                  ✕ Cancelar
                </button>
                <button onClick={() => onCloseOrder(order.id, 'Reembolso')} className="py-2 bg-gray-50 text-gray-600 border border-gray-200 rounded text-sm hover:bg-gray-100 transition-colors">
                  $ Reembolso
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- COMPONENTE LOGIN ---
const LoginScreen = ({ onLogin, loading, error }) => {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onLogin(user, pass);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="bg-blue-600 w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4">
            <Factory className="text-white" size={24} />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Atrevido</h1>
          <p className="text-sm text-gray-500">Ingresa tus credenciales para continuar</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Usuario</label>
            <div className="relative">
              <Users className="absolute left-3 top-3 text-gray-400" size={18} />
              <input 
                type="text" 
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="Ej. admin"
                value={user}
                onChange={(e) => setUser(e.target.value)}
                required
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
              <input 
                type="password" 
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                placeholder="••••••••"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                required
              />
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2">
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium flex justify-center items-center gap-2"
          >
            {loading ? 'Ingresando...' : 'Iniciar Sesión'}
          </button>
        </form>
      </div>
    </div>
  );
};

// --- COMPONENTE NUEVO PEDIDO ---
const NewOrderModal = ({ isOpen, onClose, clients, products, onSave }) => {
  if (!isOpen) return null;

  // Estados del Formulario
  const [clientSearch, setClientSearch] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [items, setItems] = useState([]); // { producto_id, nombre, cantidad, precio }
  const [extras, setExtras] = useState(0); // Costo envío, etc.
  const [discount, setDiscount] = useState(0); // Monto descuento
  const [obs, setObs] = useState('');
  
  // Estado para agregar ítem temporalmente
  const [tempProdId, setTempProdId] = useState('');
  const [tempQty, setTempQty] = useState(1);
  const [tempPrice, setTempPrice] = useState(0);

  // Filtrar clientes
  const filteredClients = clientSearch.length > 0 && !selectedClient
    ? clients.filter(c => c.nombre.toLowerCase().includes(clientSearch.toLowerCase()))
    : [];

  // Al seleccionar producto del dropdown, sugerir precio
  const handleSelectProduct = (e) => {
    const prodId = parseInt(e.target.value);
    setTempProdId(prodId);
    if (prodId) {
      const prod = products.find(p => p.id === prodId);
      // Sugerimos precio (si es 0 en BD, el usuario lo pone manual)
      setTempPrice(prod ? prod.precio || 0 : 0); 
    }
  };

  const addItem = () => {
    if (!tempProdId || tempQty <= 0) return;
    const prod = products.find(p => p.id === parseInt(tempProdId));
    
    const newItem = {
      producto_id: prod.id,
      nombre: prod.nombre,
      cantidad: parseInt(tempQty),
      precio: parseInt(tempPrice)
    };

    setItems([...items, newItem]);
    // Reset inputs
    setTempProdId('');
    setTempQty(1);
    setTempPrice(0);
  };

  const removeItem = (idx) => {
    setItems(items.filter((_, i) => i !== idx));
  };
  
// CÁLCULOS FINANCIEROS (Precios Brutos)
  // 1. Sumamos el total bruto de los ítems
  const subtotalItemsBruto = items.reduce((acc, item) => acc + (item.cantidad * item.precio), 0);
  
  // 2. Sumamos extras y restamos descuento al bruto
  const subtotalConExtras = subtotalItemsBruto + parseInt(extras || 0);
  const discountAmount = Math.round(subtotalConExtras * (parseFloat(discount || 0) / 100));
  
  const total = subtotalConExtras - discountAmount; // Este es el Total a Pagar (Bruto)
  
  // 3. Desglosamos IVA (Total / 1.19)
  const neto = Math.round(total / 1.19);
  const iva = total - neto;

  const handleSave = () => {
    // Validación básica
    if (items.length === 0) return alert("Agrega al menos un producto");
    
    const orderData = {
      cliente_id: selectedClient ? selectedClient.id : 0,
      cliente_nombre: clientSearch, // Por si es nuevo
      items: items,
      neto: neto,
      iva: iva,
      total: total,
      observaciones: obs
    };
    onSave(orderData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-800">Nuevo Pedido</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full"><X size={20} /></button>
        </div>

        <div className="p-6 space-y-6">
          {/* SECCIÓN CLIENTE */}
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <label className="block text-sm font-bold text-gray-700 mb-2">Cliente</label>
            <div className="relative">
              <div className="flex items-center border bg-white rounded-lg focus-within:ring-2 ring-blue-500 overflow-hidden">
                <div className="p-3 text-gray-400"><Users size={18} /></div>
                <input 
                  type="text" 
                  className="w-full p-2 outline-none"
                  placeholder="Buscar o escribir nombre de cliente nuevo..."
                  value={selectedClient ? selectedClient.nombre : clientSearch}
                  onChange={(e) => {
                    setClientSearch(e.target.value);
                    setSelectedClient(null); // Reset si escribe
                  }}
                  disabled={!!selectedClient}
                />
                {selectedClient && (
                  <button onClick={() => { setSelectedClient(null); setClientSearch(''); }} className="p-2 text-red-500 hover:bg-red-50"><X size={18}/></button>
                )}
              </div>
              
              {/* Autocomplete Dropdown */}
              {filteredClients.length > 0 && (
                <ul className="absolute z-10 w-full bg-white border border-gray-200 rounded-lg mt-1 shadow-lg max-h-40 overflow-y-auto">
                  {filteredClients.map(c => (
                    <li 
                      key={c.id} 
                      className="p-3 hover:bg-blue-50 cursor-pointer text-sm"
                      onClick={() => { setSelectedClient(c); setClientSearch(c.nombre); }}
                    >
                      {c.nombre} <span className="text-gray-400 text-xs">({c.rut || 'Sin RUT'})</span>
                    </li>
                  ))}
                </ul>
              )}
              {!selectedClient && clientSearch.length > 2 && filteredClients.length === 0 && (
                <p className="text-xs text-green-600 mt-2 flex items-center gap-1"><Plus size={12}/> Se creará como cliente nuevo</p>
              )}
            </div>
          </div>

          {/* SECCIÓN ÍTEMS */}
          <div>
            <h3 className="font-bold text-gray-700 mb-3">Ítems del Pedido</h3>
            <div className="flex flex-wrap gap-2 items-end mb-4 bg-gray-50 p-3 rounded-lg border border-gray-200">
              <div className="flex-1 min-w-[200px]">
                <label className="text-xs text-gray-500 mb-1 block">Producto</label>
                <select 
                  className="w-full border rounded p-2 text-sm"
                  value={tempProdId}
                  onChange={handleSelectProduct}
                >
                  <option value="">-- Seleccionar --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.nombre} (SKU: {p.sku})</option>
                  ))}
                </select>
              </div>
              <div className="w-20">
                <label className="text-xs text-gray-500 mb-1 block">Cant.</label>
                <input type="number" min="1" className="w-full border rounded p-2 text-sm" value={tempQty} onChange={e => setTempQty(e.target.value)} />
              </div>
              <div className="w-32">
                <label className="text-xs text-gray-500 mb-1 block">Precio Unit.</label>
                <input type="number" className="w-full border rounded p-2 text-sm" value={tempPrice} onChange={e => setTempPrice(e.target.value)} />
              </div>
              <button onClick={addItem} className="bg-blue-600 text-white p-2 rounded hover:bg-blue-700 h-10 w-10 flex items-center justify-center">
                <Plus size={20} />
              </button>
            </div>

            {/* Tabla de Items Agregados */}
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-100 text-gray-600">
                <tr>
                  <th className="p-2 rounded-l">Producto</th>
                  <th className="p-2 text-center">Cant</th>
                  <th className="p-2 text-right">Precio</th>
                  <th className="p-2 text-right">Total</th>
                  <th className="p-2 rounded-r"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="p-2">{item.nombre}</td>
                    <td className="p-2 text-center">{item.cantidad}</td>
                    <td className="p-2 text-right">${item.precio.toLocaleString()}</td>
                    <td className="p-2 text-right font-bold">${(item.cantidad * item.precio).toLocaleString()}</td>
                    <td className="p-2 text-right">
                      <button onClick={() => removeItem(idx)} className="text-red-400 hover:text-red-600"><Trash2 size={16}/></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* TOTALES Y EXTRAS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t pt-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Observaciones</label>
              <textarea 
                className="w-full border rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500" 
                rows="3"
                placeholder="Detalles de entrega, bordados, etc..."
                value={obs}
                onChange={e => setObs(e.target.value)}
              ></textarea>
            </div>
            
            <div className="space-y-3 bg-gray-50 p-4 rounded-lg">
              <div className="flex justify-between items-center text-sm">
                <span>Subtotal Ítems:</span>
                <span className="font-medium">${subtotalItemsBruto.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span>Extras / Envío:</span>
                <input 
                  type="number" 
                  className="w-24 border rounded p-1 text-right" 
                  value={extras} 
                  onChange={e => setExtras(e.target.value)}
                />
              </div>
              <div className="flex justify-between items-center text-sm text-red-600">
                <span>Descuento (%):</span>
                <div className="flex items-center gap-1 w-24">
                  <input 
                    type="number" 
                    min="0"
                    max="100"
                    className="w-full border border-red-200 rounded p-1 text-right text-red-600 outline-none" 
                    value={discount} 
                    onChange={e => setDiscount(e.target.value)}
                  />
                  <span>%</span>
                </div>
              </div>
              {/* Mostrar monto descontado para referencia */}
              <div className="flex justify-between items-center text-xs text-red-400">
                <span>Monto descontado:</span>
                <span>- ${discountAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-sm text-gray-500">
                <span>Neto Calculado:</span>
                <span>${neto.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-sm text-gray-500">
                <span>IVA (19%):</span>
                <span>${iva.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-xl font-bold text-blue-600 border-t border-gray-200 pt-2">
                <span>TOTAL:</span>
                <span>${total.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <button 
            onClick={handleSave} 
            className="w-full bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 shadow-lg flex justify-center items-center gap-2"
          >
            <Save size={20} /> Crear Pedido
          </button>
        </div>
      </div>
    </div>
  );
};

// --- MODULO PRODUCCIÓN (KANBAN) ---
const KanbanModule = ({ orders, clients, statuses, onUpdateStatus, onOrderClick }) => {
  const safeOrders = Array.isArray(orders) ? orders : [];
  const safeClients = Array.isArray(clients) ? clients : [];
  const safeStatuses = Array.isArray(statuses) ? statuses : [];

  // Solo pedidos NO cerrados
  const activeOrders = safeOrders.filter(
    (o) => !["Completado", "Cancelado", "Reembolso"].includes(o.estado_pedido)
  );

  // Si la API de estados viene vacía, usamos fallback básico
  const cols =
    safeStatuses.length > 0
      ? safeStatuses
      : [{ nombre: "Pendiente" }, { nombre: "En Proceso" }, { nombre: "Listo" }];

  const getClientName = (clienteId) =>
    safeClients.find((c) => c.id === clienteId)?.nombre || "Cliente";

  return (
    <div className="space-y-6 animate-fade-in">
      <h2 className="text-2xl font-bold text-gray-800">Producción</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cols.map((s, idx) => {
          const statusName = s.nombre ?? s.name ?? `Estado ${idx + 1}`;
          const items = activeOrders.filter((o) => (o.estado ?? "") === statusName);

          return (
            <div key={statusName} className="bg-white rounded-lg border border-gray-100 shadow-sm">
              <div className="p-4 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-800">{statusName}</h3>
                  <span className="text-xs text-gray-500">{items.length}</span>
                </div>
              </div>

              <div className="p-3 space-y-3 min-h-[120px]">
                {items.map((o) => (
                  <div
                    key={o.id}
                    className="p-3 rounded-lg border border-gray-100 hover:bg-gray-50 cursor-pointer"
                    onClick={() => onOrderClick?.(o.id)}
                  >
                    <div className="flex justify-between items-center">
                      <p className="font-bold text-gray-800">#{o.id}</p>
                      <p className="text-sm font-mono text-gray-700">
                        ${parseInt(o.total || 0, 10).toLocaleString()}
                      </p>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{getClientName(o.cliente_id)}</p>

                    {/* Cambio rápido de estado (si onUpdateStatus existe) */}
                    {typeof onUpdateStatus === "function" && (
                      <div className="mt-2">
                        <select
                          className="w-full border border-gray-200 rounded-md p-2 text-sm"
                          value={o.estado ?? ""}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => onUpdateStatus(o.id, e.target.value)}
                        >
                          {cols.map((ss, j) => {
                            const name = ss.nombre ?? ss.name ?? `Estado ${j + 1}`;
                            return (
                              <option key={name} value={name}>
                                {name}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    )}
                  </div>
                ))}

                {items.length === 0 && (
                  <p className="text-sm text-gray-400 p-2">Sin pedidos en este estado.</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// --- MODULO INVENTARIO ---
const InventoryModule = ({ products }) => {
  const safeProducts = Array.isArray(products) ? products : [];

  return (
    <div className="space-y-6 animate-fade-in">
      <h2 className="text-2xl font-bold text-gray-800">Inventario</h2>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3 text-sm font-bold text-gray-600">SKU</th>
              <th className="p-3 text-sm font-bold text-gray-600">Producto</th>
              <th className="p-3 text-sm font-bold text-gray-600 text-right">Stock</th>
              <th className="p-3 text-sm font-bold text-gray-600 text-right">Precio</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {safeProducts.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="p-3 text-sm font-mono">{p.sku}</td>
                <td className="p-3 text-sm">{p.nombre}</td>
                <td className={`p-3 text-sm text-right font-bold ${(p.stock ?? 0) < 50 ? "text-red-600" : "text-gray-700"}`}>
                  {p.stock ?? 0}
                </td>
                <td className="p-3 text-sm text-right font-mono">
                  ${parseInt(p.precio || 0, 10).toLocaleString()}
                </td>
              </tr>
            ))}
            {safeProducts.length === 0 && (
              <tr>
                <td colSpan="4" className="p-4 text-center text-gray-400">
                  No hay productos cargados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// --- MODULO CLIENTES ---
const ClientsModule = ({ clients, orders }) => {
  const safeClients = Array.isArray(clients) ? clients : [];
  const safeOrders = Array.isArray(orders) ? orders : [];

  const rows = safeClients.map((c) => {
    const myOrders = safeOrders.filter((o) => o.cliente_id === c.id);
    const total = myOrders.reduce((acc, o) => acc + (parseInt(o.total, 10) || 0), 0);
    const abonos = myOrders.reduce((acc, o) => acc + (parseInt(o.abonos, 10) || 0), 0);
    return {
      ...c,
      pedidos: myOrders.length,
      total,
      deuda: total - abonos,
    };
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <h2 className="text-2xl font-bold text-gray-800">Clientes</h2>

      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-3 text-sm font-bold text-gray-600">Cliente</th>
              <th className="p-3 text-sm font-bold text-gray-600">Pedidos</th>
              <th className="p-3 text-sm font-bold text-gray-600 text-right">Total</th>
              <th className="p-3 text-sm font-bold text-gray-600 text-right">Deuda</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="p-3 text-sm">{c.nombre}</td>
                <td className="p-3 text-sm">{c.pedidos}</td>
                <td className="p-3 text-sm text-right font-mono">${c.total.toLocaleString()}</td>
                <td className={`p-3 text-sm text-right font-mono font-bold ${c.deuda > 0 ? "text-red-600" : "text-gray-500"}`}>
                  ${c.deuda.toLocaleString()}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan="4" className="p-4 text-center text-gray-400">
                  No hay clientes cargados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// --- APP PRINCIPAL ---

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  
 // Estados Dinámicos (Inician vacíos para evitar errores antes del fetch)
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [clients, setClients] = useState([]);
  const [statuses, setStatuses] = useState([]); // <-- IMPORTANTE: Estados dinámicos
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null); // null = no logueado
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

    // Estado para Modal
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [isSidebarOpen, setSidebarOpen] = useState(false); 
  const [isNewOrderOpen, setNewOrderOpen] = useState(false);

  // Manejador: Actualizar Observaciones
  const handleUpdateObs = async (orderId, newObs) => {
    try {
      await fetch(`${API_URL}/update_observacion.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, observaciones: newObs })
      });
      // Actualizamos estado local
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, observaciones: newObs } : o));
    } catch (e) { console.error(e); alert("Error al guardar observación"); }
  };

  // Manejador: Cerrar Pedido
  const handleCloseOrder = async (orderId, reason) => {
    if(!window.confirm(`¿Confirmas marcar este pedido como ${reason}?`)) return;
    
    try {
      const response = await fetch(`${API_URL}/close_pedido.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, estado_cierre: reason })
      });
      
      const res = await response.json();
      if(res.success) {
        // Actualizamos estado local (Kanban filtrará automáticamente)
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, estado_pedido: reason } : o));
        setSelectedOrderId(null); // Cerramos modal
        alert("Pedido actualizado.");
      } else {
        alert("Error: " + res.message);
      }
    } catch (e) { console.error(e); alert("Error de conexión"); }
  };
  
  // FUNCIÓN DE LOGIN:
  const handleLogin = async (username, password) => {
    setIsLoggingIn(true);
    setLoginError('');
    try {
      const response = await fetch(`${API_URL}/login.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario: username, password: password })
      });
      const data = await response.json();
      
      if (data.success) {
        setUser(data.user);
      } else {
        setLoginError(data.message || 'Error de credenciales');
      }
    } catch (error) {
      setLoginError('Error de conexión con el servidor');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setOrders([]); // Limpiamos datos por seguridad
    setClients([]);
  };

  // --- CARGAR DATOS REALES ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // 1. Cargar Pedidos
        const resOrders = await fetch(`${API_URL}/get_pedidos.php`);
        const dataOrders = await resOrders.json();
        // Verificación básica para evitar errores si la API falla
        setOrders(Array.isArray(dataOrders) ? dataOrders : []);

        // 2. Cargar Clientes
        const resClients = await fetch(`${API_URL}/get_clientes.php`);
        const dataClients = await resClients.json();
        setClients(Array.isArray(dataClients) ? dataClients : []);

        // 3. Cargar Productos
        const resProducts = await fetch(`${API_URL}/get_productos.php`);
        const dataProducts = await resProducts.json();
        setProducts(Array.isArray(dataProducts) ? dataProducts : []);

        // 4. Cargar Estados
        const resEstados = await fetch(`${API_URL}/get_estados.php`);
        const dataEstados = await resEstados.json();
        setStatuses(Array.isArray(dataEstados) ? dataEstados : []);

      } catch (error) {
        console.error("Error conectando al ERP:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // FUNCIÓN NUEVO PEDIDO
  const handleCreateOrder = async (orderData) => {
    try {
      const response = await fetch(`${API_URL}/create_pedido.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData)
      });
      const result = await response.json();
      
      if (result.success) {
        alert("¡Pedido creado exitosamente!");
        setNewOrderOpen(false);
        // Recargar pedidos para ver el nuevo
        const resOrders = await fetch(`${API_URL}/get_pedidos.php`);
        setOrders(await resOrders.json());
      } else {
        alert("Error: " + result.message);
      }
    } catch (error) {
      console.error(error);
      alert("Error de conexión al crear pedido");
    }
  };

  // NUEVA FUNCIÓN PARA ABONOS
  const handleAddPayment = async (orderId, amount) => {
    try {
      const response = await fetch(`${API_URL}/add_payment.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pedido_id: orderId, monto: amount }),
      });
      
      const result = await response.json();
      
      if (result.success) {
        // Actualizamos visualmente el pedido específico
        setOrders(prev => prev.map(o => {
           if (o.id === orderId) {
             return { ...o, abonos: parseInt(o.abonos) + amount };
           }
           return o;
        }));
        alert("Abono registrado correctamente");
      } else {
        alert("Error al registrar pago: " + result.message);
      }
    } catch (error) {
      console.error(error);
      alert("Error de conexión");
    }
  };

  // Helpers para modificar datos
 const updateOrderStatus = async (orderId, newStatus) => {
    // 1. Optimistic UI
    const originalOrders = [...orders];
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, estado: newStatus } : o));

    try {
      // 2. Persistir en DB
      const response = await fetch(`${API_URL}/update_estado.php`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id: orderId, estado: newStatus }),
      });
      
      const result = await response.json();
      if (!result.success) throw new Error("Error en BD");

    } catch (error) {
      console.error("Error actualizando estado:", error);
      alert("No se pudo guardar el cambio en la base de datos.");
      setOrders(originalOrders);
    }
  };

  const addPayment = (orderId, amount) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        // En un ERP real, aquí crearías un registro en 'transacciones_pago'
        return { ...o, abonos: Math.min(o.total, o.abonos + amount) };
      }
      return o;
    }));
  };

  const closeOrder = (orderId) => {
    // Lógica para archivar
    alert(`Pedido ${orderId} archivado (simulación)`);
    setSelectedOrderId(null);
  };

  // Renderizador de Vistas
  const renderContent = () => {
    if (loading) return <div className="p-10 text-center text-gray-500">Cargando datos del ERP...</div>;

    // Componente reutilizable para tablas de pedidos (Activos, Históricos, Deuda)
    const OrderTable = ({ data, title, showStatusBadge = true }) => (
      <div className="space-y-4 animate-fade-in">
        <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
        <div className="bg-white rounded-lg shadow overflow-hidden overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3 text-sm font-bold text-gray-600">ID</th>
                  <th className="p-3 text-sm font-bold text-gray-600">Cliente</th>
                  <th className="p-3 text-sm font-bold text-gray-600 text-right">Total</th>
                  <th className="p-3 text-sm font-bold text-gray-600 text-right">Abonado</th>
                  <th className="p-3 text-sm font-bold text-gray-600 text-right">Deuda</th>
                  <th className="p-3 text-sm font-bold text-gray-600">Estado</th>
                  <th className="p-3 text-sm font-bold text-gray-600">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.map(o => {
                  const deuda = parseInt(o.total) - parseInt(o.abonos);
                  return (
                    <tr key={o.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => setSelectedOrderId(o.id)}>
                      <td className="p-3 text-sm">#{o.id}</td>
                      <td className="p-3 text-sm">{clients.find(c => c.id === o.cliente_id)?.nombre || 'Desconocido'}</td>
                      <td className="p-3 text-sm font-mono text-right">${parseInt(o.total).toLocaleString()}</td>
                      <td className="p-3 text-sm font-mono text-right text-green-600">${parseInt(o.abonos).toLocaleString()}</td>
                      <td className={`p-3 text-sm font-mono text-right font-bold ${deuda > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                        ${deuda.toLocaleString()}
                      </td>
                      <td className="p-3">
                        <div className="flex flex-col gap-1">
                          <Badge color="blue">{o.estado}</Badge> {/* Estado Producción */}
                          {showStatusBadge && o.estado_pedido && o.estado_pedido !== 'Activo' && (
                             <span className="text-[10px] uppercase font-bold text-gray-500">{o.estado_pedido}</span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 text-sm text-blue-600 hover:underline">Ver</td>
                    </tr>
                  );
                })}
                {data.length === 0 && <tr><td colSpan="7" className="p-4 text-center text-gray-400">No se encontraron pedidos.</td></tr>}
              </tbody>
            </table>
        </div>
      </div>
    );

    switch(activeTab) {
      // Pasamos setActiveTab al dashboard para que funcionen las tarjetas
      case 'dashboard': return <DashboardModule orders={orders} clients={clients} products={products} setActiveTab={setActiveTab} />;
      
      case 'production': return <KanbanModule orders={orders} clients={clients} onUpdateStatus={updateOrderStatus} statuses={statuses} onOrderClick={setSelectedOrderId} />;
      
      case 'inventory': return <InventoryModule products={products} />;
      
      case 'clients': return <ClientsModule clients={clients} orders={orders} />;
      
      case 'sales': 
        // Filtro: Solo activos (excluimos completados/cancelados)
        const activeOrders = orders.filter(o => !['Completado', 'Cancelado', 'Reembolso'].includes(o.estado_pedido));
        return <OrderTable data={activeOrders} title="Pedidos Activos" />;
      
      case 'history':
        // Todos los pedidos
        return <OrderTable data={orders} title="Historial Completo de Pedidos" />;
      
      case 'debts':
        // Solo pedidos con deuda > 0
        const debtOrders = orders.filter(o => (parseInt(o.total) - parseInt(o.abonos)) > 0);
        return <OrderTable data={debtOrders} title="Gestión de Cobranza (Deudas)" />;
        
      case 'finance':
        // Vista simple de finanzas
        const totalIncome = orders.reduce((acc, o) => acc + parseInt(o.abonos || 0), 0);
        const pendingIncome = orders.reduce((acc, o) => acc + (parseInt(o.total) - parseInt(o.abonos)), 0);
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-800">Resumen Financiero</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-green-50 p-6 rounded-xl border border-green-100">
                <h3 className="text-green-800 font-bold mb-2">Ingresos Reales (Abonos)</h3>
                <p className="text-4xl font-bold text-green-600">${totalIncome.toLocaleString()}</p>
                <p className="text-sm text-green-700 mt-2">Dinero ingresado en caja</p>
              </div>
              <div className="bg-red-50 p-6 rounded-xl border border-red-100">
                 <h3 className="text-red-800 font-bold mb-2">Por Cobrar</h3>
                 <p className="text-4xl font-bold text-red-600">${pendingIncome.toLocaleString()}</p>
                 <p className="text-sm text-red-700 mt-2">Dinero pendiente de clientes</p>
              </div>
            </div>
            {/* Reutilizamos la tabla para mostrar el historial */}
            <OrderTable data={orders} title="Detalle de Transacciones" />
          </div>
        );

      default: return <DashboardModule orders={orders} clients={clients} products={products} setActiveTab={setActiveTab} />;
    }
  };


  if (!user) {
    return <LoginScreen onLogin={handleLogin} loading={isLoggingIn} error={loginError} />;
  }

  return (
    <div className="flex h-screen bg-gray-50 font-sans text-gray-900 overflow-hidden">
     {/* --- SIDEBAR RESPONSIVO --- */}
      
      {/* Overlay Oscuro (Solo móvil cuando está abierto) */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}

      <aside className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 text-white flex flex-col shadow-xl transition-transform duration-300 ease-in-out
        md:translate-x-0 md:static md:inset-auto
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Factory size={24} />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">Atrevido</h1>
              <p className="text-xs text-slate-400">Hola como estai</p>
            </div>
          </div>
          {/* Botón cerrar en móvil */}
          <button onClick={() => setSidebarOpen(false)} className="md:hidden text-slate-400">
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <button onClick={() => { setActiveTab('dashboard'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'dashboard' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800'}`}>
            <LayoutDashboard size={20} /> Dashboard
          </button>

          {/* BOTÓN NUEVO PEDIDO DESTACADO (Punto 4) */}
          <button 
            onClick={() => { setNewOrderOpen(true); setSidebarOpen(false); }}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all my-4"
          >
            <Plus size={20} /> NUEVO PEDIDO
          </button>
          
          <div className="pt-2 pb-2 text-xs font-bold text-slate-500 uppercase tracking-wider px-4">Operaciones</div>
          
          <button onClick={() => { setActiveTab('sales'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'sales' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}>
            <DollarSign size={20} /> Pedidos Activos
          </button>

          {/* NUEVA VISTA HISTÓRICO (Punto 3) */}
          <button onClick={() => { setActiveTab('history'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'history' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}>
            <FileText size={20} /> Histórico Pedidos
          </button>

          <button onClick={() => { setActiveTab('production'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'production' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}>
            <Factory size={20} /> Producción
          </button>

          <button onClick={() => { setActiveTab('inventory'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'inventory' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}>
            <Package size={20} /> Inventario
          </button>

          <button onClick={() => { setActiveTab('clients'); setSidebarOpen(false); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeTab === 'clients' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}>
            <Users size={20} /> Clientes
          </button>
        </nav>

        {/* Footer del Sidebar */}
        <div className="p-4 border-t border-slate-800 space-y-2">
           <button className="flex items-center gap-3 text-slate-400 hover:text-white transition-colors text-sm w-full">
               <Settings size={18} /> Configuración
           </button>
           <button onClick={handleLogout} className="flex items-center gap-3 text-red-400 hover:text-red-300 transition-colors text-sm w-full">
               <LogOut size={18} /> Cerrar Sesión
           </button>
        </div>
      </aside>

      {/* Área Principal */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Header Superior */}

        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-8 shadow-sm z-10">
          <div className="flex items-center gap-3">
            {/* Botón Hamburguesa (Visible solo en móvil) */}
            <button 
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-lg md:hidden"
            >
              <Menu size={24} />
            </button>
            <h2 className="text-xl font-bold text-gray-700 capitalize">{activeTab}</h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <input type="text" placeholder="Buscar pedido, SKU..." className="pl-10 pr-4 py-2 border border-gray-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 w-64" />
            </div>
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
              AD
            </div>
          </div>
        </header>

        {/* Contenido Scrollable */}
        <div className="flex-1 overflow-y-auto p-8 bg-slate-50">
          {renderContent()}
        </div>
      </main>

      {/* Modal Detalle Pedido */}
      <OrderDetailModal 
        isOpen={!!selectedOrderId}
        onClose={() => setSelectedOrderId(null)}
        order={orders.find(o => o.id === selectedOrderId)}
        clients={clients}
        products={products}
        onAddPayment={handleAddPayment}
        onCloseOrder={handleCloseOrder} // <--- Conectamos nueva función
        onUpdateObs={handleUpdateObs}   // <--- Conectamos nueva función
      />

      {/* NUEVO MODAL DE CREACIÓN */}
      <NewOrderModal 
        isOpen={isNewOrderOpen}
        onClose={() => setNewOrderOpen(false)}
        clients={clients}
        products={products}
        onSave={handleCreateOrder}
      />

    </div>
  );
}