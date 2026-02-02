import React, { useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, TrendingDown, DollarSign, Calendar, ArrowUpRight, ArrowDownRight, RefreshCw 
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar 
} from 'recharts';
import { apiGet } from "../utils/api";
import { money } from "../utils/money";

export default function FinanceView() {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0, profit: 0 });
  const [chartData, setChartData] = useState([]);

  const loadFinance = async () => {
    setLoading(true);
    try {
      const data = await apiGet('/finance');
      
      if (data) {
        processData(data.ingresos || [], data.egresos || []);
      }
    } catch (e) {
      console.error("Error cargando finanzas:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinance();
  }, []);

  const processData = (incomes, expenses) => {
    // 1. Unificar para la lista de movimientos
    const allMovs = [
      ...incomes.map(i => ({ ...i, type: 'IN', label: `Pago Pedido #${i.pedido_id} (${i.cliente})` })),
      ...expenses.map(e => ({ ...e, type: 'OUT', label: `Compra: ${e.item}` }))
    ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)); // Ordenar por fecha desc

    setTransactions(allMovs);

    // 2. Calcular Totales Históricos
    const totalIncome = incomes.reduce((acc, curr) => acc + curr.monto, 0);
    const totalExpense = expenses.reduce((acc, curr) => acc + curr.monto, 0);
    
    setSummary({
      income: totalIncome,
      expense: totalExpense,
      profit: totalIncome - totalExpense
    });

    // 3. Preparar Datos para el Gráfico (Agrupado por Mes)
    // Usamos un Map para acumular
    const groups = new Map();

    // Procesar Ingresos
    incomes.forEach(i => {
      const date = new Date(i.created_at);
      const key = `${date.getMonth() + 1}/${date.getFullYear()}`; // ej: "1/2026"
      if (!groups.has(key)) groups.set(key, { name: key, Ingresos: 0, Gastos: 0, sortDate: date });
      groups.get(key).Ingresos += i.monto;
    });

    // Procesar Gastos
    expenses.forEach(e => {
      const date = new Date(e.created_at);
      const key = `${date.getMonth() + 1}/${date.getFullYear()}`;
      if (!groups.has(key)) groups.set(key, { name: key, Ingresos: 0, Gastos: 0, sortDate: date });
      groups.get(key).Gastos += e.monto;
    });

    // Convertir a Array y ordenar cronológicamente
    const chartArray = Array.from(groups.values())
      .sort((a, b) => a.sortDate - b.sortDate);

    setChartData(chartArray);
  };

  if (loading) {
    return <div className="h-full flex items-center justify-center text-slate-400 gap-2"><RefreshCw className="animate-spin"/> Cargando finanzas...</div>;
  }

  return (
    <div className="p-6 h-full overflow-y-auto space-y-6 bg-slate-50">
      
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Finanzas</h1>
          <p className="text-sm text-slate-500">Flujo de caja real (Percibido vs Pagado)</p>
        </div>
      </div>

      {/* CARDS RESUMEN */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-emerald-100 relative overflow-hidden group">
          <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <TrendingUp size={80} className="text-emerald-500"/>
          </div>
          <p className="text-sm font-bold text-emerald-600 uppercase mb-1">Ingresos Totales</p>
          <h3 className="text-3xl font-black text-slate-800">{money(summary.income)}</h3>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-red-100 relative overflow-hidden group">
          <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <TrendingDown size={80} className="text-red-500"/>
          </div>
          <p className="text-sm font-bold text-red-600 uppercase mb-1">Gastos Totales</p>
          <h3 className="text-3xl font-black text-slate-800">{money(summary.expense)}</h3>
        </div>

        <div className={`p-6 rounded-2xl shadow-sm border relative overflow-hidden text-white ${summary.profit >= 0 ? 'bg-slate-900 border-slate-800' : 'bg-red-600 border-red-700'}`}>
          <div className="absolute right-0 top-0 p-4 opacity-10">
            <DollarSign size={80} className="text-white"/>
          </div>
          <p className="text-sm font-bold opacity-70 uppercase mb-1">Utilidad Neta</p>
          <h3 className="text-3xl font-black">{money(summary.profit)}</h3>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[500px]">
        
{/* GRÁFICO */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
          <h3 className="font-bold text-slate-700 mb-6 flex items-center gap-2">
            <Calendar size={18} className="text-blue-500"/> Evolución Mensual
          </h3>
          
          {/* SOLUCIÓN DEFINITIVA: Altura explícita con style para evitar error de Recharts */}
          <div style={{ width: '100%', height: 400 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorGastos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} tickFormatter={(value) => `$${value/1000}k`} />
                <Tooltip 
                  formatter={(value) => money(value)}
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Area type="monotone" dataKey="Ingresos" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorIngresos)" />
                <Area type="monotone" dataKey="Gastos" stroke="#ef4444" strokeWidth={3} fillOpacity={1} fill="url(#colorGastos)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* ÚLTIMOS MOVIMIENTOS */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
          <h3 className="font-bold text-slate-700 mb-4">Últimos Movimientos</h3>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {transactions.map((t, idx) => (
              <div key={`${t.type}-${t.id}`} className="flex justify-between items-center p-3 hover:bg-slate-50 rounded-xl transition-colors border border-transparent hover:border-slate-100">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className={`p-2 rounded-full ${t.type === 'IN' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                    {t.type === 'IN' ? <ArrowDownRight size={16}/> : <ArrowUpRight size={16}/>}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-700 truncate">{t.label}</p>
                    <p className="text-[10px] text-slate-400">{t.created_at}</p>
                  </div>
                </div>
                <span className={`text-xs font-bold whitespace-nowrap ${t.type === 'IN' ? 'text-emerald-600' : 'text-red-600'}`}>
                  {t.type === 'IN' ? '+' : '-'}{money(t.monto)}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}