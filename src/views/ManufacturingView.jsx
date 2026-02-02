import React, { useState, useEffect } from 'react';
import {
  Package, TrendingUp, Plus, Settings, ShoppingCart, RefreshCw, Activity, Trash2, Save
} from 'lucide-react';
import { apiGet, apiPost, apiPatch } from "../utils/api";
import { money } from "../utils/money";

// --- COMPONENTES UI SIMPLES ---
const Card = ({ children, className = "", title }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-slate-200 p-6 ${className}`}>
    {title && <h3 className="font-bold text-slate-700 mb-4">{title}</h3>}
    {children}
  </div>
);

const Input = ({ label, value, onChange, type = "text", placeholder }) => (
  <div className="w-full">
    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{label}</label>
    <input
      type={type}
      placeholder={placeholder}
      className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none transition-colors"
      value={value}
      onChange={e => onChange(e.target.value)}
    />
  </div>
);

export default function ManufacturingView({ activeTab, onTabChange }) {
  const [tab, setTab] = useState(activeTab || 'dashboard');

  useEffect(() => {
    if (activeTab && activeTab !== tab) {
      setTab(activeTab);
    }
  }, [activeTab]);

  const handleTabChange = (newTab) => {
    setTab(newTab);
    onTabChange?.(newTab);
  };

  const [loading, setLoading] = useState(false);

  // Datos
  const [insumos, setInsumos] = useState([]);
  const [productos, setProductos] = useState([]);
  const [config, setConfig] = useState({ gastos_fijos: 0, valor_hora: 0, iva: 19 });

  // Estados Modales
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState(null);
  const [editingItem, setEditingItem] = useState(null);

  // Forms
  const [formInsumo, setFormInsumo] = useState({});
  const [formProducto, setFormProducto] = useState({ receta: [] });
  const [formCompra, setFormCompra] = useState({});
  const [formConfig, setFormConfig] = useState({});

  // --- CARGA DE DATOS ---
  const loadData = async () => {
    setLoading(true);
    try {
      const [resInsumos, resProductos, resConfig] = await Promise.all([
        apiGet('/insumos'),
        apiGet('/products?full=true'), // Ruta nueva con detalle
        apiGet('/parametros')         // Ruta nueva
      ]);

      if (Array.isArray(resInsumos)) setInsumos(resInsumos);
      if (Array.isArray(resProductos)) setProductos(resProductos);

      if (Array.isArray(resConfig)) {
        const cfg = {};
        resConfig.forEach(p => cfg[p.nombre] = p.valor);
        setConfig(prev => ({ ...prev, ...cfg }));
        setFormConfig(prev => ({ ...prev, ...cfg }));
      }
    } catch (error) {
      console.error("Error cargando manufactura:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // --- LÓGICA DE COSTOS ---
  const calcularCostosProducto = (prod) => {
    let costoMateriales = 0;

    if (prod.receta && Array.isArray(prod.receta)) {
      prod.receta.forEach(item => {
        const insumo = insumos.find(i => i.id === item.insumo_id);
        if (insumo) {
          const costoItem = (Number(insumo.precio_promedio) * Number(item.cantidad)) * (1 + (Number(insumo.merma_pct || 0) / 100));
          costoMateriales += costoItem;
        }
      });
    }

    const costoManoObra = (Number(prod.tiempo_trabajo_min || 0) / 60) * Number(config.valor_hora || 0);
    const costoTotalNeto = costoMateriales + costoManoObra;
    const precioSugeridoNeto = costoTotalNeto * (1 + (Number(prod.margen_objetivo || 30) / 100));
    const precioFinal = precioSugeridoNeto * (1 + (Number(config.iva || 19) / 100));

    return { costoMateriales, costoManoObra, costoTotalNeto, precioFinal, utilidad: precioSugeridoNeto - costoTotalNeto };
  };

  // --- ACCIONES ---

  const handleSaveInsumo = async () => {
    try {
      if (editingItem) {
        await apiPatch(`/insumos/${editingItem.id}`, formInsumo);
      } else {
        await apiPost('/insumos', formInsumo);
      }
      setModalOpen(false);
      loadData();
    } catch (e) { alert("Error al guardar insumo: " + e.message); }
  };

  const handleProcessCompra = async () => {
    if (!formCompra.insumo_id) return;
    try {
      // Ruta especial para compra (/insumos/purchase)
      await apiPost('/insumos/purchase', formCompra);
      setModalOpen(false);
      loadData();
    } catch (e) { alert("Error al procesar compra: " + e.message); }
  };

  const handleSaveProducto = async () => {
    try {
      if (editingItem) {
        // PUT /products/{id}
        await apiPatch(`/products/${editingItem.id}`, formProducto);
      } else {
        // POST /products
        await apiPost('/products', formProducto);
      }
      setModalOpen(false);
      loadData();
    } catch (e) { alert("Error al guardar receta: " + e.message); }
  };

  const handleSaveConfig = async () => {
    try {
      await apiPost('/parametros', formConfig);
      setConfig(formConfig);
      alert("Configuración guardada");
    } catch (e) { alert("Error al guardar config"); }
  }

  // --- VISTAS ---
  const renderDashboard = () => {
    const valorInventario = insumos.reduce((acc, i) => acc + (Number(i.stock_actual) * Number(i.precio_promedio)), 0);
    let utilidadPromedio = 0;
    let count = 0;
    productos.forEach(p => {
      const metrics = calcularCostosProducto(p);
      if (metrics.utilidad > 0) {
        utilidadPromedio += metrics.utilidad;
        count++;
      }
    });
    const avgUtilidad = count > 0 ? utilidadPromedio / count : 0;
    const puntoEquilibrio = avgUtilidad > 0 ? Math.ceil(Number(config.gastos_fijos) / avgUtilidad) : 0;

    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-l-4 border-emerald-500">
            <div className="flex justify-between">
              <div>
                <p className="text-sm font-bold text-slate-500 uppercase">Punto de Equilibrio</p>
                <h3 className="text-3xl font-bold text-slate-800 mt-1">{puntoEquilibrio} <span className="text-sm font-normal text-slate-400">ventas/mes</span></h3>
                <p className="text-xs text-slate-400 mt-1">Para cubrir gastos fijos</p>
              </div>
              <TrendingUp className="text-emerald-500" size={32} />
            </div>
          </Card>
          <Card className="border-l-4 border-blue-500">
            <div className="flex justify-between">
              <div>
                <p className="text-sm font-bold text-slate-500 uppercase">Valor Inventario</p>
                <h3 className="text-3xl font-bold text-slate-800 mt-1">{money(valorInventario)}</h3>
                <p className="text-xs text-slate-400 mt-1">Capital en insumos</p>
              </div>
              <Package className="text-blue-500" size={32} />
            </div>
          </Card>
          <Card className="border-l-4 border-indigo-500">
            <div className="flex justify-between">
              <div>
                <p className="text-sm font-bold text-slate-500 uppercase">Utilidad Promedio</p>
                <h3 className="text-3xl font-bold text-slate-800 mt-1">{money(avgUtilidad)}</h3>
                <p className="text-xs text-slate-400 mt-1">Por producto (Est.)</p>
              </div>
              <Activity className="text-indigo-500" size={32} />
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Alertas de Stock">
            {insumos.filter(i => Number(i.stock_actual) <= Number(i.stock_minimo)).length === 0 ? (
              <p className="text-slate-400 text-sm italic">Todo el inventario está saludable.</p>
            ) : (
              <div className="space-y-2">
                {insumos.filter(i => Number(i.stock_actual) <= Number(i.stock_minimo)).map(i => (
                  <div key={i.id} className="flex justify-between items-center p-3 bg-red-50 border border-red-100 rounded-lg">
                    <span className="font-bold text-red-800">{i.nombre}</span>
                    <span className="text-xs bg-white px-2 py-1 rounded border border-red-100 font-bold text-red-600">
                      Quedan: {Number(i.stock_actual).toFixed(1)} {i.unidad}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-hidden">
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center shrink-0">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Manufactura & Costos</h1>
          <p className="text-xs text-slate-500">Gestión de Insumos, Recetas y Rentabilidad</p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          {['dashboard', 'insumos', 'productos', 'config'].map(t => (
            <button
              key={t}
              onClick={() => handleTabChange(t)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${tab === t ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center h-40"><RefreshCw className="animate-spin text-indigo-500" /></div>
        ) : (
          <>
            {tab === 'dashboard' && renderDashboard()}

            {tab === 'config' && (
              <div className="max-w-xl mx-auto space-y-6 animate-in fade-in">
                <Card title="Parámetros Globales">
                  <div className="space-y-4">
                    <Input label="Gastos Fijos Mensuales ($)" type="number" value={formConfig.gastos_fijos || 0} onChange={v => setFormConfig({ ...formConfig, gastos_fijos: v })} />
                    <Input label="Valor Hora Mano de Obra ($)" type="number" value={formConfig.valor_hora || 0} onChange={v => setFormConfig({ ...formConfig, valor_hora: v })} />
                    <Input label="IVA (%)" type="number" value={formConfig.iva || 19} onChange={v => setFormConfig({ ...formConfig, iva: v })} />
                    <button onClick={handleSaveConfig} className="btn-primary w-full bg-indigo-600 text-white py-3 rounded-lg font-bold hover:bg-indigo-700 flex justify-center gap-2">
                      <Save size={18} /> Guardar Configuración
                    </button>
                  </div>
                </Card>
              </div>
            )}

            {tab === 'insumos' && (
              <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                <div className="flex justify-between">
                  <h2 className="text-lg font-bold">Inventario de Materias Primas</h2>
                  <div className="flex gap-2">
                    <button onClick={() => { setFormCompra({}); setModalType('compra'); setModalOpen(true); }} className="btn-secondary flex items-center gap-2 bg-white border border-slate-300 px-4 py-2 rounded hover:bg-slate-50">
                      <ShoppingCart size={18} /> Registrar Compra
                    </button>
                    <button onClick={() => { setEditingItem(null); setFormInsumo({}); setModalType('insumo'); setModalOpen(true); }} className="btn-primary flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700">
                      <Plus size={18} /> Nuevo Insumo
                    </button>
                  </div>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-xs">
                      <tr>
                        <th className="p-4">Insumo</th>
                        <th className="p-4">Stock Uso</th>
                        <th className="p-4">Conversión</th>
                        <th className="p-4 text-right">Costo (PPP)</th>
                        <th className="p-4 text-center">Merma</th>
                        <th className="p-4 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {insumos.map(i => (
                        <tr key={i.id} className="hover:bg-slate-50">
                          <td className="p-4 font-medium text-slate-800">{i.nombre}</td>
                          <td className="p-4">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${Number(i.stock_actual) < Number(i.stock_minimo) ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                              {Number(i.stock_actual).toFixed(2)} {i.unidad}
                            </span>
                          </td>
                          <td className="p-4 text-xs text-slate-500">
                            1 {i.unidad_compra || '?'} = {i.factor_conversion} {i.unidad}
                          </td>
                          <td className="p-4 text-right font-mono text-slate-600">{money(i.precio_promedio)}</td>
                          <td className="p-4 text-center text-xs">{i.merma_pct}%</td>
                          <td className="p-4">
                            <button onClick={() => { setEditingItem(i); setFormInsumo(i); setModalType('insumo'); setModalOpen(true); }} className="text-slate-400 hover:text-indigo-600">
                              <Settings size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'productos' && (
              <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                <div className="flex justify-between">
                  <h2 className="text-lg font-bold">Recetas & Costos</h2>
                  <button onClick={() => { setEditingItem(null); setFormProducto({ receta: [], margen_objetivo: 30 }); setModalType('producto'); setModalOpen(true); }} className="btn-primary flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700">
                    <Plus size={18} /> Nuevo Producto/Receta
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {productos.map(p => {
                    const m = calcularCostosProducto(p);
                    return (
                      <Card key={p.id} className="hover:shadow-md transition-shadow relative group">
                        <div className="flex justify-between items-start mb-3">
                          <h3 className="font-bold text-slate-800">{p.nombre}</h3>
                          <button onClick={() => { setEditingItem(p); setFormProducto({ ...p, receta: p.receta || [] }); setModalType('producto'); setModalOpen(true); }} className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-indigo-600 bg-slate-50 p-1 rounded">
                            <Settings size={16} />
                          </button>
                        </div>
                        <div className="space-y-1 text-sm border-t border-slate-100 pt-3">
                          <div className="flex justify-between text-slate-500">
                            <span>Materiales:</span> <span>{money(m.costoMateriales)}</span>
                          </div>
                          <div className="flex justify-between text-slate-500">
                            <span>Mano Obra:</span> <span>{money(m.costoManoObra)}</span>
                          </div>
                          <div className="flex justify-between font-bold text-slate-700 pt-1">
                            <span>Costo Total:</span> <span>{money(m.costoTotalNeto)}</span>
                          </div>
                          <div className="mt-3 bg-indigo-50 p-2 rounded flex justify-between items-center text-indigo-700 font-bold">
                            <span className="text-xs uppercase">Sugerido (IVA inc)</span>
                            <span>{money(m.precioFinal)}</span>
                          </div>
                        </div>
                      </Card>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* --- MODALES --- */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white w-full max-w-lg rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <h3 className="font-bold text-slate-800">
                {modalType === 'insumo' && (editingItem ? 'Editar Insumo' : 'Nuevo Insumo')}
                {modalType === 'compra' && 'Registrar Entrada de Stock'}
                {modalType === 'producto' && 'Editor de Receta'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="p-6 max-h-[80vh] overflow-y-auto">

              {/* FORM INSUMO */}
              {modalType === 'insumo' && (
                <div className="space-y-4">
                  <Input label="Nombre" value={formInsumo.nombre || ''} onChange={v => setFormInsumo({ ...formInsumo, nombre: v })} />
                  <div className="grid grid-cols-2 gap-4">
                    <Input label="Unidad Uso (ej: cm)" value={formInsumo.unidad || ''} onChange={v => setFormInsumo({ ...formInsumo, unidad: v })} />
                    <Input label="Unidad Compra (ej: Rollo)" value={formInsumo.unidad_compra || ''} onChange={v => setFormInsumo({ ...formInsumo, unidad_compra: v })} />
                  </div>
                  <div className="bg-blue-50 p-3 rounded text-sm text-blue-800">
                    <p className="font-bold text-xs uppercase mb-1">Conversión</p>
                    <div className="flex items-center gap-2">
                      1 {formInsumo.unidad_compra || 'U.Compra'} =
                      <input type="number" className="w-20 p-1 border rounded text-center" value={formInsumo.factor_conversion || 1} onChange={e => setFormInsumo({ ...formInsumo, factor_conversion: e.target.value })} />
                      {formInsumo.unidad || 'U.Uso'}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Input label="% Merma" type="number" value={formInsumo.merma_pct || 0} onChange={v => setFormInsumo({ ...formInsumo, merma_pct: v })} />
                    <Input label="Stock Mínimo" type="number" value={formInsumo.stock_minimo || 0} onChange={v => setFormInsumo({ ...formInsumo, stock_minimo: v })} />
                  </div>
                  <button onClick={handleSaveInsumo} className="w-full bg-indigo-600 text-white py-2 rounded font-bold mt-4 hover:bg-indigo-700">Guardar Insumo</button>
                </div>
              )}

              {/* FORM COMPRA */}
              {modalType === 'compra' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Insumo</label>
                    <select className="w-full p-2 border rounded" value={formCompra.insumo_id || ''} onChange={e => setFormCompra({ ...formCompra, insumo_id: e.target.value })}>
                      <option value="">Seleccione...</option>
                      {insumos.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
                    </select>
                  </div>
                  {formCompra.insumo_id && (() => {
                    const sel = insumos.find(i => i.id == formCompra.insumo_id);
                    return (
                      <>
                        <div className="grid grid-cols-2 gap-4">
                          <Input label={`Cantidad (${sel?.unidad_compra})`} type="number" value={formCompra.cantidad || ''} onChange={v => setFormCompra({ ...formCompra, cantidad: v })} />
                          <Input label="Costo Total ($)" type="number" value={formCompra.costo_total || ''} onChange={v => setFormCompra({ ...formCompra, costo_total: v })} />
                        </div>
                        <p className="text-xs text-slate-500 bg-slate-100 p-2 rounded">
                          Se añadirán <b>{(Number(formCompra.cantidad || 0) * Number(sel?.factor_conversion || 1)).toFixed(2)} {sel?.unidad}</b> al stock.
                          El PPP se recalculará automáticamente.
                        </p>
                        <button onClick={handleProcessCompra} className="w-full bg-emerald-600 text-white py-2 rounded font-bold mt-4 hover:bg-emerald-700">Procesar Entrada</button>
                      </>
                    )
                  })()}
                </div>
              )}

              {/* FORM PRODUCTO */}
              {modalType === 'producto' && (
                <div className="space-y-4">
                  <Input label="Nombre Producto" value={formProducto.nombre || ''} onChange={v => setFormProducto({ ...formProducto, nombre: v })} />

                  <div className="bg-slate-50 p-3 rounded border border-slate-200">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-bold uppercase text-slate-500">Receta</span>
                      <select className="text-sm p-1 border rounded w-40" onChange={(e) => {
                        if (!e.target.value) return;
                        const receta = [...(formProducto.receta || [])];
                        receta.push({ insumo_id: Number(e.target.value), cantidad: 1 });
                        setFormProducto({ ...formProducto, receta });
                        e.target.value = "";
                      }}>
                        <option value="">+ Agregar...</option>
                        {insumos.map(i => <option key={i.id} value={i.id}>{i.nombre}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {(formProducto.receta || []).map((item, idx) => {
                        const ins = insumos.find(i => i.id === item.insumo_id);
                        return (
                          <div key={idx} className="flex items-center gap-2 bg-white p-2 border rounded shadow-sm">
                            <span className="text-sm flex-1 truncate">{ins?.nombre}</span>
                            <input type="number" className="w-20 p-1 border rounded text-xs text-center" value={item.cantidad} onChange={(e) => {
                              const r = [...formProducto.receta];
                              r[idx].cantidad = e.target.value;
                              setFormProducto({ ...formProducto, receta: r });
                            }} />
                            <span className="text-xs text-slate-400 w-8">{ins?.unidad}</span>
                            <button onClick={() => {
                              const r = formProducto.receta.filter((_, i) => i !== idx);
                              setFormProducto({ ...formProducto, receta: r });
                            }} className="text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
                          </div>
                        )
                      })}
                      {(!formProducto.receta || formProducto.receta.length === 0) && <p className="text-xs text-center text-slate-400 py-2">Sin ingredientes</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <Input label="Minutos Trabajo" type="number" value={formProducto.tiempo_trabajo_min || 0} onChange={v => setFormProducto({ ...formProducto, tiempo_trabajo_min: v })} />
                    <Input label="Margen Objetivo (%)" type="number" value={formProducto.margen_objetivo || 30} onChange={v => setFormProducto({ ...formProducto, margen_objetivo: v })} />
                  </div>

                  <div className="bg-slate-800 text-white p-3 rounded text-sm">
                    {(() => {
                      const m = calcularCostosProducto(formProducto);
                      return (
                        <div className="flex justify-between items-center">
                          <span>Precio Sugerido:</span>
                          <span className="text-lg font-bold text-emerald-400">{money(m.precioFinal)}</span>
                        </div>
                      )
                    })()}
                  </div>

                  <button onClick={handleSaveProducto} className="w-full bg-indigo-600 text-white py-2 rounded font-bold mt-4 hover:bg-indigo-700">Guardar Receta</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}