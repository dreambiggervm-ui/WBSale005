import React, { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { AnalyticsItem, WholesalePricesData } from '../types';
import { findPriceForDate, normalizeSize } from '../services/reportProcessorService';

interface ProductAnalyticsDashboardProps {
    items: AnalyticsItem[];
    wholesalePrices: WholesalePricesData;
}

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00C49F', '#FFBB28', '#FF8042'];

export const ProductAnalyticsDashboard: React.FC<ProductAnalyticsDashboardProps> = ({ items, wholesalePrices }) => {
    // Собираем все артикулы
    const availableProducts = useMemo(() => {
        const products = new Set<string>();
        items.forEach(item => {
            if (item.sa_name) products.add(item.sa_name);
        });
        return Array.from(products).sort();
    }, [items]);

    const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
    const [metric, setMetric] = useState<'profit' | 'quantity'>('profit');
    
    // НОВОЕ: Состояние для строки поиска
    const [searchTerm, setSearchTerm] = useState('');

    // Фильтруем список товаров по поиску
    const filteredProducts = useMemo(() => {
        if (!searchTerm.trim()) return availableProducts.slice(0, 30); // Без поиска показываем первые 30
        const lower = searchTerm.toLowerCase();
        return availableProducts.filter(p => p.toLowerCase().includes(lower));
    }, [availableProducts, searchTerm]);

    const handleToggleProduct = (product: string) => {
        setSelectedProducts(prev => {
            if (prev.includes(product)) return prev.filter(p => p !== product);
            if (prev.length >= 5) {
                alert("Для удобства графика лучше выбрать не более 5 товаров одновременно");
                return prev;
            }
            return [...prev, product];
        });
    };

    const chartData = useMemo(() => {
        if (selectedProducts.length === 0) return [];
        const dailyData = new Map<string, any>();

        items.forEach(item => {
            if (!item.sa_name || !selectedProducts.includes(item.sa_name)) return;

            const date = item.rr_dt;
            if (!dailyData.has(date)) dailyData.set(date, { date });
            const dayObj = dailyData.get(date);

            if (!dayObj[`${item.sa_name}_profit`]) dayObj[`${item.sa_name}_profit`] = 0;
            if (!dayObj[`${item.sa_name}_quantity`]) dayObj[`${item.sa_name}_quantity`] = 0;

            let qty = 0;
            if (item.status === 'Sold') qty = 1;
            else if (item.status === 'Returned') qty = -1;
            
            dayObj[`${item.sa_name}_quantity`] += qty;

            let cost = 0;
            if (item.status === 'Sold') {
                if (item.nm_id && item.rr_dt) {
                    const sizeKey = normalizeSize(item.ts_name || '');
                    const priceKey = `${item.nm_id}-${sizeKey}`;
                    const foundPrice = findPriceForDate(wholesalePrices[priceKey], item.rr_dt);
                    cost = foundPrice > 0 ? foundPrice : item.wholesale_cost;
                } else {
                    cost = item.wholesale_cost;
                }
            }

            const opProfit = item.final_to_pay - cost;
            const tax = opProfit > 0 ? opProfit * 0.2 : 0;
            dayObj[`${item.sa_name}_profit`] += (opProfit - tax);
        });

        return Array.from(dailyData.values()).sort((a, b) => a.date.localeCompare(b.date));
    }, [items, selectedProducts, wholesalePrices]);

    return (
        <div className="space-y-6 animate-in fade-in duration-300 h-full flex flex-col">
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col lg:flex-row gap-6 flex-shrink-0">
                
                <div className="flex-grow">
                    <h3 className="text-sm font-bold text-gray-700 mb-2">Выберите товары (до 5 шт):</h3>
                    
                    {/* Выбранные товары в виде тегов (чтобы они не терялись при поиске) */}
                    {selectedProducts.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-3 p-2 bg-blue-50/50 rounded-lg border border-blue-100 min-h-[40px]">
                            {selectedProducts.map(product => (
                                <span key={product} className="flex items-center gap-1 bg-white text-blue-700 px-2 py-1 rounded text-[11px] font-bold border border-blue-200 shadow-sm">
                                    {product}
                                    <button onClick={() => handleToggleProduct(product)} className="text-blue-400 hover:text-red-500 ml-1 p-0.5">
                                        ✕
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}

                    {/* Строка поиска */}
                    <input 
                        type="text" 
                        placeholder="🔍 Поиск по артикулу..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white mb-2 transition-colors"
                    />

                    {/* Список найденных товаров с галочками */}
                    <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto p-2 bg-white rounded-lg border border-gray-200">
                        {filteredProducts.map(product => (
                            <label key={product} className="flex items-center gap-1.5 bg-gray-50 px-2 py-1.5 rounded shadow-sm border border-gray-200 cursor-pointer hover:bg-blue-50 hover:border-blue-200 transition-colors">
                                <input 
                                    type="checkbox" 
                                    checked={selectedProducts.includes(product)}
                                    onChange={() => handleToggleProduct(product)}
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                                />
                                <span className="text-xs font-medium text-gray-700">{product}</span>
                            </label>
                        ))}
                        {filteredProducts.length === 0 && (
                            <span className="text-xs text-gray-400 p-2">По вашему запросу ничего не найдено</span>
                        )}
                    </div>
                </div>

                <div className="min-w-[220px]">
                    <h3 className="text-sm font-bold text-gray-700 mb-2">Метрика на графике:</h3>
                    <div className="flex bg-gray-100 p-1.5 rounded-lg">
                        <button 
                            onClick={() => setMetric('profit')}
                            className={`flex-1 px-3 py-2 rounded-md text-xs font-bold transition-all ${metric === 'profit' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Прибыль (BYN)
                        </button>
                        <button 
                            onClick={() => setMetric('quantity')}
                            className={`flex-1 px-3 py-2 rounded-md text-xs font-bold transition-all ${metric === 'quantity' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Продажи (шт)
                        </button>
                    </div>
                </div>
            </div>

            {/* График */}
            <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex-grow min-h-[400px]">
                {selectedProducts.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-gray-400 text-sm space-y-2">
                        <span className="text-4xl">📊</span>
                        <p>Воспользуйтесь поиском выше и выберите товары для анализа</p>
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                            <XAxis dataKey="date" tick={{fontSize: 11, fill: '#666'}} tickMargin={12} axisLine={{stroke: '#e5e7eb'}} />
                            <YAxis tick={{fontSize: 11, fill: '#666'}} axisLine={false} tickLine={false} />
                            <Tooltip 
                                formatter={(value: number) => metric === 'profit' ? `${value.toFixed(2)} BYN` : `${value} шт`}
                                contentStyle={{borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'}}
                            />
                            <Legend wrapperStyle={{fontSize: '12px', paddingTop: '15px'}} iconType="circle" />
                            
                            {selectedProducts.map((product, index) => (
                                <Line 
                                    key={product}
                                    type="monotone" 
                                    dataKey={`${product}_${metric}`} 
                                    name={product}
                                    stroke={COLORS[index % COLORS.length]} 
                                    strokeWidth={3}
                                    dot={{ r: 4, strokeWidth: 2 }}
                                    activeDot={{ r: 6, strokeWidth: 0 }}
                                />
                            ))}
                        </LineChart>
                    </ResponsiveContainer>
                )}
            </div>
        </div>
    );
};