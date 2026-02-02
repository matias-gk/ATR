import React, { useState, useMemo, useEffect } from "react";
import { X, Plus, Trash2, Users, Save, Package } from "lucide-react"; 
import Modal from "../Modal"; 

export default function NewOrderModal({ 
  onClose, 
  clients = [], 
  products = [], 
  onCreateOrder, 
  onEditOrder,      // Nueva prop para la acción de editar
  orderToEdit = null, // El objeto del pedido si estamos editando
  money          
}) {

  // 1. ESTADOS DEL FORMULARIO
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientData, setClientData] = useState({ phone: "", address: "", email: "" });
  
  const [items, setItems] = useState([]);
  const [extras, setExtras] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [deadline, setDeadline] = useState("");
  const [notes, setNotes] = useState("");

  const [productSearch, setProductSearch] = useState("");
  const [tempProduct, setTempProduct] = useState(null);
  const [tempQty, setTempQty] = useState(1);
  const [tempPrice, setTempPrice] = useState(0);

  // --- NUEVO: EFECTO PARA CARGAR DATOS AL EDITAR ---
  useEffect(() => {
    if (orderToEdit) {
      // 1. Cargar Cliente
      setSearchTerm(orderToEdit.clientName || "");
      // Intentamos vincular con la lista de clientes si existe el ID
      const existingClient = clients.find(c => c.id === orderToEdit.clientId);
      setSelectedClient(existingClient || null);
      
      setClientData({
        phone: orderToEdit.phone || "",
        email: orderToEdit.email || "",
        address: orderToEdit.address || "" // Usamos la dirección guardada en el pedido
      });

      // 2. Cargar Fechas y Notas
      // Cortamos la fecha para que el input type="date" la entienda (YYYY-MM-DD)
      if (orderToEdit.deadline) {
          setDeadline(orderToEdit.deadline.split(' ')[0]);
      }
      setNotes(orderToEdit.notas || "");

      // 3. Cargar Items (Mapeo de BD a Frontend)
      if (orderToEdit.items && Array.isArray(orderToEdit.items)) {
        const mappedItems = orderToEdit.items.map(it => ({
          productId: it.productId || it.product_id || 0, // Soporta ambos formatos
          name: it.name || it.descripcion,
          qty: Number(it.qty || it.cantidad),
          unitPrice: Number(it.unitPrice || it.precio_unit_neto)
        }));
        setItems(mappedItems);
      }

      // 4. Extras y Descuentos
      // Como no guardamos estos campos específicos en la BD (solo totales), 
      // los iniciamos en 0 para no alterar el cálculo inverso.
      // Si quisieras ser muy preciso, podrías calcular la diferencia entre total_bruto y suma de items.
      setExtras(0);
      setDiscount(0);
    }
  }, [orderToEdit, clients]);


  // 2. LÓGICA DE BÚSQUEDA
  const filteredClients = useMemo(() => {
    if (searchTerm.length < 2 || selectedClient) return [];
    return clients.filter(c => (c.nombre || c.name || "").toLowerCase().includes(searchTerm.toLowerCase()));
  }, [clients, searchTerm, selectedClient]);

  const filteredProducts = useMemo(() => {
    if (productSearch.length < 2 || tempProduct) return [];
    return products.filter(p => (p.nombre || p.name || "").toLowerCase().includes(productSearch.toLowerCase()));
  }, [products, productSearch, tempProduct]);

  // 3. MANEJADORES
  const handleSelectClient = (c) => {
    setSelectedClient(c);
    setSearchTerm(c.nombre || c.name);
    setClientData({ 
        phone: c.phone || c.telefono || "", 
        address: (c.address || c.direccion || ""), 
        email: c.email || "" 
    });
  };

  const handleSelectProduct = (p) => {
    setTempProduct(p);
    setProductSearch(p.nombre || p.name);
    // Buscamos el precio en las distintas propiedades posibles
    setTempPrice(p.price || p.unit_price || p.precio_neto || 0); 
  };

  const addItem = () => {
    // Permitir items libres si se escribe nombre a mano, aunque no se seleccione de la lista
    if (!productSearch && !tempProduct) return;
    
    const itemName = tempProduct ? (tempProduct.nombre || tempProduct.name) : productSearch;
    const itemId = tempProduct ? tempProduct.id : 0; 

    setItems([...items, {
      productId: itemId,
      name: itemName,
      qty: Number(tempQty),
      unitPrice: Number(tempPrice)
    }]);
    
    setProductSearch("");
    setTempProduct(null);
    setTempQty(1);
    setTempPrice(0);
  };

  // 4. LÓGICA FINANCIERA
  const subtotalItems = items.reduce((acc, it) => acc + (it.qty * it.unitPrice), 0);
  const subtotalConExtras = subtotalItems + Number(extras || 0);
  const discountAmount = Math.round(subtotalConExtras * (Number(discount || 0) / 100));
  
  const total = subtotalConExtras - discountAmount;
  const neto = Math.round(total / 1.19);
  const iva = total - neto;

  const handleSave = async () => {
    if (!searchTerm) return alert("Por favor, ingresa el nombre del cliente");
    if (items.length === 0) return alert("Agrega al menos un producto");
    
    const finalOrder = {
      clientId: selectedClient ? selectedClient.id : null,
      clientName: searchTerm, 
      phone: clientData.phone,
      email: clientData.email,
      address: clientData.address,
      deadline: deadline || null, 
      notes: notes,
      items: items.map(it => ({
        product_id: it.productId,
        name: it.name,
        qty: Number(it.qty),
        unit_price: Number(it.unitPrice)
      })),
      financials: { 
        total: Number(total), 
        discountAmount, 
        extras 
      },
      initial_payment: 0 
    };

    try {
      if (orderToEdit) {
        // --- MODO EDICIÓN ---
        if (onEditOrder) {
            await onEditOrder(orderToEdit.id, finalOrder);
        } else {
            alert("Función de edición no conectada");
        }
      } else {
        // --- MODO CREACIÓN ---
        await onCreateOrder(finalOrder);
      }
      onClose();
    } catch (e) {
      console.error(e);
      alert("Error al guardar: " + (e.message || "Error desconocido"));
    }
  };

  return (
    <Modal title={orderToEdit ? `Editar Pedido #${orderToEdit.id}` : "Crear Nuevo Pedido"} onClose={onClose}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-2 max-h-[85vh] overflow-y-auto">
        
        {/* COLUMNA IZQUIERDA: CLIENTE Y NOTAS */}
        <div className="space-y-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h3 className="text-xs font-bold text-slate-500 uppercase mb-3 flex items-center gap-2"><Users size={14}/> Datos del Cliente</h3>
            <div className="relative">
              <input 
                className="w-full p-2 border rounded-lg outline-none focus:ring-2 ring-blue-500" 
                placeholder="Buscar cliente o escribir nombre nuevo..." 
                value={searchTerm} 
                onChange={(e) => { 
                    setSearchTerm(e.target.value); 
                    setSelectedClient(null); 
                }} 
              />
              {filteredClients.length > 0 && (
                <div className="absolute z-50 w-full bg-white border shadow-2xl rounded-lg mt-1 max-h-40 overflow-auto">
                  {filteredClients.map(c => (
                    <div key={c.id} onClick={() => handleSelectClient(c)} className="p-3 hover:bg-blue-50 cursor-pointer text-sm border-b last:border-none">
                      <div className="font-bold">{c.nombre || c.name}</div>
                      <div className="text-xs text-slate-400">{c.email}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <input placeholder="Teléfono" className="p-2 text-sm border rounded bg-white" value={clientData.phone} onChange={e => setClientData({...clientData, phone: e.target.value})} />
              <input placeholder="Email" className="p-2 text-sm border rounded bg-white" value={clientData.email} onChange={e => setClientData({...clientData, email: e.target.value})} />
              <input placeholder="Dirección" className="p-2 text-sm border rounded bg-white col-span-2" value={clientData.address} onChange={e => setClientData({...clientData, address: e.target.value})} />
            </div>
          </div>

          <div className="p-2">
            <label className="block text-[10px] font-bold text-slate-400 uppercase">Fecha Entrega</label>
            <input type="date" className="w-full p-2 border rounded-lg" value={deadline} onChange={e => setDeadline(e.target.value)} />
          </div>

          <div className="p-2">
            <label className="block text-[10px] font-bold text-slate-400 uppercase">Notas y Observaciones</label>
            <textarea 
              className="w-full p-2 border rounded-lg text-sm" 
              rows="4" 
              placeholder="Detalles adicionales, tallas, colores..."
              value={notes} 
              onChange={e => setNotes(e.target.value)} 
            />
          </div>
        </div>

        {/* COLUMNA DERECHA: PRODUCTOS Y FINANZAS */}
        <div className="space-y-4">
          <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-sm">
            <h3 className="text-xs font-bold text-slate-500 uppercase mb-3 flex items-center gap-2"><Package size={14}/> Productos</h3>
            
            <div className="space-y-2">
              <div className="relative">
                <input className="w-full p-2 border rounded text-sm" placeholder="Buscar producto o escribir..." value={productSearch} onChange={(e) => { setProductSearch(e.target.value); setTempProduct(null); }} />
                {filteredProducts.length > 0 && (
                  <div className="absolute z-50 w-full bg-white border shadow-2xl mt-1 rounded-lg">
                    {filteredProducts.map(p => (
                      <div key={p.id} className="p-3 hover:bg-slate-100 cursor-pointer text-sm border-b" onClick={() => handleSelectProduct(p)}>
                        {p.nombre || p.name} - <span className="font-bold">{money(p.price || p.unit_price || p.precio_neto)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-[10px] text-slate-400 uppercase font-bold">Precio Unitario</label>
                  <input type="number" className="w-full border rounded p-2 text-sm font-bold text-blue-600" value={tempPrice} onChange={e => setTempPrice(e.target.value)} />
                </div>
                <div className="w-20">
                  <label className="text-[10px] text-slate-400 uppercase font-bold">Cant.</label>
                  <input type="number" className="w-full border rounded p-2 text-sm text-center font-bold" value={tempQty} onChange={e => setTempQty(e.target.value)} />
                </div>
                <button onClick={addItem} className="self-end bg-slate-900 text-white p-2 rounded-lg h-[38px] w-12 flex items-center justify-center hover:bg-blue-600 transition-colors">
                  <Plus size={20}/>
                </button>
              </div>
            </div>

            <div className="mt-4 border-t pt-2 space-y-2 max-h-32 overflow-y-auto font-sans">
              {items.map((it, idx) => (
                <div key={idx} className="flex justify-between items-center text-xs bg-slate-50 p-2 rounded">
                  <span>{it.qty}x {it.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-bold">{money(it.unitPrice * it.qty)}</span>
                    <button onClick={() => setItems(items.filter((_, i) => i !== idx))} className="text-red-400"><Trash2 size={14}/></button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-slate-900 text-white p-5 rounded-2xl space-y-3">
            <div className="flex justify-between items-center text-sm opacity-70">
              <span>Subtotal Items:</span>
              <span>{money(subtotalItems)}</span>
            </div>
            
            <div className="flex justify-between items-center text-sm">
              <span className="opacity-70">Extras / Envío:</span>
              <input 
                type="number" 
                className="bg-slate-800 border-none rounded w-24 text-right px-2 py-1 text-white focus:ring-1 ring-blue-400" 
                value={extras} 
                onChange={e => setExtras(e.target.value)}
              />
            </div>

            <div className="flex justify-between items-center text-sm">
              <span className="text-red-400 font-medium">Descuento %:</span>
              <input 
                type="number" 
                className="bg-slate-800 border-none rounded w-24 text-right px-2 py-1 text-red-400 focus:ring-1 ring-red-400" 
                value={discount} 
                onChange={e => setDiscount(e.target.value)}
              />
            </div>

            <div className="border-t border-slate-700 pt-3 mt-2 flex justify-between items-end">
              <div>
                <div className="text-[10px] uppercase tracking-wider opacity-50">Neto: {money(neto)}</div>
                <div className="text-[10px] uppercase tracking-wider opacity-50">IVA (19%): {money(iva)}</div>
              </div>
              <div className="text-right">
                <div className="text-xs opacity-50 uppercase font-bold leading-none">Total a Pagar</div>
                <div className="text-3xl font-black text-green-400">{money(total)}</div>
              </div>
            </div>
          </div>

          <button onClick={handleSave} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl shadow-xl transition-all active:scale-95 uppercase tracking-widest">
            {orderToEdit ? "Guardar Cambios" : "Confirmar Pedido"}
          </button>
        </div>
      </div>
    </Modal>
  );
}