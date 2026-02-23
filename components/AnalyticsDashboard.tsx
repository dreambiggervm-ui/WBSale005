
import React, { useState, useMemo } from 'react';
import type { AnalyticsItem, AdditionalExpensesData, WholesalePricesData } from '../types';
import { findPriceForDate, normalizeSize } from '../services/reportProcessorService';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';

interface AnalyticsDashboardProps {
  items: AnalyticsItem[];
  additionalExpenses: AdditionalExpensesData;
  onUpdateAdditionalExpense: (monthKey: string, value: number) => void;
  wholesalePrices: WholesalePricesData;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#FF6384'];

const formatMoney = (val: number) => `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(val)} BYN`;

const SummaryCard: React.FC<{ title: string, value: number, prevValue?: number, isCurrency?: boolean, invertColor?: boolean }> = ({ title, value, prevValue = 0, isCurrency = true, invertColor = false }) => {
    const diff = value - prevValue;
    const percent = prevValue !== 0 ? (diff / prevValue) * 100 : 0;
    
    let isPositiveGood = !invertColor;
    let colorClass = diff >= 0 ? (isPositiveGood ? 'text-green-600' : 'text-red-600') : (isPositiveGood ? 'text-red-600' : 'text-green-600');
    let sign = diff > 0 ? '+' : '';

    return (
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col">
            <h3 className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">{title}</h3>
            <div className="text-2xl font-bold text-gray-800">
                {isCurrency ? formatMoney(value) : value}
            </div>
            {prevValue !== 0 && (
                <div className={`text-xs font-medium mt-1 flex items-center gap-1 ${colorClass}`}>
                    <span>{sign}{isCurrency ? formatMoney(diff) : diff}</span>
                    <span className="bg-gray-100 px-1.5 py-0.5 rounded text-[10px] text-gray-600">
                        {sign}{percent.toFixed(1)}%
                    </span>
                </div>
            )}
        </div>
    );
};

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ items, additionalExpenses, onUpdateAdditionalExpense, wholesalePrices }) => {
    // Default to current month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const endOfDay = now.toISOString().split('T')[0];

    const [dateRange, setDateRange] = useState({ start: startOfMonth, end: endOfDay });
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    // --- Aggregation Logic ---
    const stats = useMemo(() => {
        const start = new Date(dateRange.start);
        const end = new Date(dateRange.end);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // inclusive

        // Previous period calc
        const prevEnd = new Date(start);
        prevEnd.setDate(prevEnd.getDate() - 1);
        const prevStart = new Date(prevEnd);
        prevStart.setDate(prevStart.getDate() - diffDays + 1);

        const sStr = dateRange.start;
        const eStr = dateRange.end;
        const psStr = prevStart.toISOString().split('T')[0];
        const peStr = prevEnd.toISOString().split('T')[0];

        const currentData = items.filter(i => i.rr_dt >= sStr && i.rr_dt <= eStr);
        const prevData = items.filter(i => i.rr_dt >= psStr && i.rr_dt <= peStr);

        // Calculate overlapping months for Additional Expenses
        const getMonthsInRange = (dStart: string, dEnd: string) => {
            const months = new Set<string>();
            let cur = new Date(dStart);
            const last = new Date(dEnd);
            while(cur <= last) {
                const y = cur.getFullYear();
                const m = String(cur.getMonth() + 1).padStart(2, '0');
                months.add(`${y}-${m}`);
                cur.setDate(1); // Move to 1st
                cur.setMonth(cur.getMonth() + 1); // Next month
            }
            // Ensure end date month is included if it wasn't caught by loop
            const endM = `${last.getFullYear()}-${String(last.getMonth()+1).padStart(2,'0')}`;
            months.add(endM);
            return Array.from(months).sort();
        };

        const currentMonths = getMonthsInRange(sStr, eStr);
        // Total additional expenses for current view
        const currentAdditionalExpenses = currentMonths.reduce((sum, monthKey) => sum + (additionalExpenses[monthKey] || 0), 0);

        const aggregate = (dataset: AnalyticsItem[], extExpenses: number) => {
            const res = {
                sales: 0,
                operationalProfit: 0, // Profit before tax and ext expenses
                netPayout: 0,
                logistics: 0,
                fines: 0,
                cogs: 0,
                returns: 0,
                reimbursement: 0,
                tax: 0,
                finalProfit: 0
            };
            dataset.forEach(i => {
                res.sales += i.sale_amount;
                res.returns += i.return_amount;
                res.logistics += i.logistics_amount;
                res.fines += i.fines_amount;
                res.reimbursement += i.reimbursement_amount;
                res.netPayout += i.final_to_pay;
                
                // Dynamic Cost Lookup
                let cost = 0;
                // Only deduct cost if Sold
                if (i.status === 'Sold') {
                    if (i.nm_id && i.rr_dt) {
                        const sizeKey = normalizeSize(i.ts_name);
                        const priceKey = `${i.nm_id}-${sizeKey}`;
                        const foundPrice = findPriceForDate(wholesalePrices[priceKey], i.rr_dt);
                        cost = foundPrice > 0 ? foundPrice : i.wholesale_cost;
                    } else {
                         cost = i.wholesale_cost;
                    }
                }

                res.cogs += cost;
                
                // Operational Profit per item = Net Payout - Cost (if sold)
                res.operationalProfit += (i.final_to_pay - cost);
            });

            // Tax Calculation: (Net Payout - Cost) * 20%
            const taxBase = res.operationalProfit > 0 ? res.operationalProfit : 0;
            res.tax = taxBase * 0.20;

            // Final Profit = Operational Profit - Tax - Additional Expenses
            res.finalProfit = res.operationalProfit - res.tax - extExpenses;

            return res;
        };

        const current = aggregate(currentData, currentAdditionalExpenses);
        const prev = aggregate(prevData, 0); 

        // Chart Data Preparation (Daily)
        const dailyMap = new Map<string, { date: string, sales: number, profit: number }>();
        currentData.forEach(i => {
            const d = i.rr_dt;
            if (!dailyMap.has(d)) dailyMap.set(d, { date: d, sales: 0, profit: 0 });
            const entry = dailyMap.get(d)!;
            entry.sales += i.sale_amount;
            
            // Dynamic Cost for Chart
            let cost = 0;
            if (i.status === 'Sold') {
                if (i.nm_id && i.rr_dt) {
                    const sizeKey = normalizeSize(i.ts_name);
                    const priceKey = `${i.nm_id}-${sizeKey}`;
                    const foundPrice = findPriceForDate(wholesalePrices[priceKey], i.rr_dt);
                    cost = foundPrice > 0 ? foundPrice : i.wholesale_cost;
                } else {
                    cost = i.wholesale_cost;
                }
            }

            const itemOpProfit = i.final_to_pay - cost;
            const itemTax = itemOpProfit > 0 ? itemOpProfit * 0.2 : 0;
            entry.profit += (itemOpProfit - itemTax);
        });
        const chartData = Array.from(dailyMap.values()).sort((a,b) => a.date.localeCompare(b.date));

        const pieData = [
            { name: 'Себестоимость', value: current.cogs },
            { name: 'Логистика', value: current.logistics },
            { name: 'Штрафы', value: current.fines },
            { name: 'Возвраты (удерж.)', value: current.returns },
            { name: 'Налог (20%)', value: current.tax },
            { name: 'Доп. Расходы', value: currentAdditionalExpenses },
            { name: 'Чистая прибыль', value: current.finalProfit > 0 ? current.finalProfit : 0 }
        ].filter(d => d.value > 0);

        return { current, prev, chartData, pieData, currentMonths };
    }, [items, dateRange, additionalExpenses, wholesalePrices]);

    const setPredefinedRange = (type: 'thisMonth' | 'lastMonth' | 'last30') => {
        const today = new Date();
        let s = '', e = '';
        if (type === 'thisMonth') {
            s = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
            e = today.toISOString().split('T')[0];
        } else if (type === 'lastMonth') {
            const firstDayPrev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            const lastDayPrev = new Date(today.getFullYear(), today.getMonth(), 0);
            s = firstDayPrev.toISOString().split('T')[0];
            e = lastDayPrev.toISOString().split('T')[0];
        } else if (type === 'last30') {
            const start = new Date();
            start.setDate(start.getDate() - 30);
            s = start.toISOString().split('T')[0];
            e = today.toISOString().split('T')[0];
        }
        setDateRange({ start: s, end: e });
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Controls */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gray-50 p-4 rounded-xl border border-gray-200">
                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center space-x-2">
                        <button onClick={() => setPredefinedRange('thisMonth')} className="px-3 py-1.5 bg-white border border-gray-300 rounded text-xs font-medium hover:bg-gray-50">Этот месяц</button>
                        <button onClick={() => setPredefinedRange('lastMonth')} className="px-3 py-1.5 bg-white border border-gray-300 rounded text-xs font-medium hover:bg-gray-50">Прошлый месяц</button>
                        <button onClick={() => setPredefinedRange('last30')} className="px-3 py-1.5 bg-white border border-gray-300 rounded text-xs font-medium hover:bg-gray-50">30 дней</button>
                    </div>
                    <button 
                        onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                        className={`px-3 py-1.5 border border-gray-300 rounded text-xs font-bold transition-colors ${isSettingsOpen ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                    >
                        {isSettingsOpen ? 'Скрыть настройки' : 'Финансовые настройки'}
                    </button>
                </div>
                <div className="flex items-center space-x-2 text-sm">
                    <input type="date" value={dateRange.start} onChange={e => setDateRange({...dateRange, start: e.target.value})} className="border border-gray-300 rounded px-2 py-1.5" />
                    <span className="text-gray-400">—</span>
                    <input type="date" value={dateRange.end} onChange={e => setDateRange({...dateRange, end: e.target.value})} className="border border-gray-300 rounded px-2 py-1.5" />
                </div>
            </div>

            {/* Financial Settings (Collapsible) */}
            {isSettingsOpen && (
                <div className="bg-blue-50/50 p-5 rounded-xl border border-blue-100 animate-in slide-in-from-top-2 duration-200">
                    <h4 className="text-sm font-bold text-gray-700 mb-3">Дополнительные расходы по месяцам (Аренда, ЗП и т.д.)</h4>
                    <p className="text-xs text-gray-500 mb-4">
                        Укажите общую сумму расходов за месяц. Эти данные будут вычтены из итоговой прибыли. 
                        Налог рассчитывается автоматически: (WB Выплата - Себестоимость) * 20%.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {stats.currentMonths.map(monthKey => (
                            <div key={monthKey} className="flex flex-col">
                                <label className="text-xs font-semibold text-gray-600 mb-1">
                                    {new Date(monthKey + '-01').toLocaleString('ru', { month: 'long', year: 'numeric' })}
                                </label>
                                <div className="relative">
                                    <input 
                                        type="number" 
                                        value={additionalExpenses[monthKey] || ''} 
                                        onChange={(e) => onUpdateAdditionalExpense(monthKey, parseFloat(e.target.value) || 0)}
                                        placeholder="0"
                                        className="w-full bg-white border border-gray-300 rounded-lg pl-3 pr-8 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                    <span className="absolute right-3 top-2 text-gray-400 text-xs font-medium">BYN</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <SummaryCard title="ВЫРУЧКА (ПРОДАЖИ)" value={stats.current.sales} prevValue={stats.prev.sales} />
                <SummaryCard title="WB ВЫПЛАТА" value={stats.current.netPayout} prevValue={stats.prev.netPayout} />
                <SummaryCard title="СЕБЕСТОИМОСТЬ" value={stats.current.cogs} prevValue={stats.prev.cogs} invertColor />
                <SummaryCard title="ИТОГОВАЯ ПРИБЫЛЬ" value={stats.current.finalProfit} prevValue={stats.prev.finalProfit} />
            </div>

            {/* Secondary KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                 <SummaryCard title="НАЛОГ (20%)" value={stats.current.tax} invertColor isCurrency />
                 <SummaryCard title="ДОП. РАСХОДЫ" value={additionalExpenses[stats.currentMonths[0]] || 0} invertColor isCurrency /> 
                 <SummaryCard title="ЛОГИСТИКА" value={stats.current.logistics} invertColor isCurrency />
                 <SummaryCard title="ШТРАФЫ" value={stats.current.fines} invertColor isCurrency />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Trend Chart */}
                <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-gray-200 shadow-sm h-80">
                    <h3 className="text-gray-700 font-bold mb-4">Динамика Продаж и Опер. Прибыли</h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={stats.chartData}>
                            <defs>
                                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#8884d8" stopOpacity={0.1}/>
                                    <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                                </linearGradient>
                                <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#82ca9d" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="#82ca9d" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                            <XAxis dataKey="date" tick={{fontSize: 10}} tickMargin={10} />
                            <YAxis tick={{fontSize: 10}} tickFormatter={(val) => `${val/1000}k`} />
                            <Tooltip formatter={(value: number) => formatMoney(value)} />
                            <Legend />
                            <Area type="monotone" dataKey="sales" name="Продажи" stroke="#8884d8" fillOpacity={1} fill="url(#colorSales)" strokeWidth={2} />
                            <Area type="monotone" dataKey="profit" name="Опер. Прибыль (после налога)" stroke="#82ca9d" fillOpacity={1} fill="url(#colorProfit)" strokeWidth={2} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Expenses Pie Chart */}
                <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm h-80">
                    <h3 className="text-gray-700 font-bold mb-4">Структура Финансов</h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={stats.pieData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {stats.pieData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(value: number) => formatMoney(value)} />
                            <Legend wrapperStyle={{fontSize: '11px'}} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};
