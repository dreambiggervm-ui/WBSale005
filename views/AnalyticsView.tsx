
import React, { useState, useMemo } from 'react';
import type { ReportData, AnalyticsData, AnalyticsItem, WholesalePricesData, AdditionalExpensesData } from '../types';
import { processReportForAnalytics, findPriceForDate, normalizeSize } from '../services/reportProcessorService';
import { AnalyticsIcon, LoaderIcon, DownloadIcon, AlertIcon, ChartIcon, TableIcon, FilterIcon, SortIcon, BellIcon } from '../components/Icons';
import { AnalyticsDashboard } from '../components/AnalyticsDashboard';
import { ProductAnalyticsDashboard } from '../components/ProductAnalyticsDashboard';
import { MissingPricesModal } from '../components/MissingPricesModal';

interface AnalyticsViewProps {
  reportData: ReportData | null;
  savedAnalytics: AnalyticsData | null;
  onSaveAnalytics: (data: AnalyticsData) => void;
  onSwitchToReportTab: () => void;
  wholesalePrices: WholesalePricesData;
  onEditProductPrice: (identifier: string) => void;
  additionalExpenses: AdditionalExpensesData;
  onUpdateAdditionalExpense: (monthKey: string, value: number) => void;
}

const ITEMS_PER_LOAD = 50;

const getStatusColor = (status: string) => {
    switch (status) {
        case 'Sold': return 'bg-green-100 text-green-800';
        case 'Returned': return 'bg-orange-100 text-orange-800';
        case 'Returned to Seller': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
    }
};

const AnalyticsRow: React.FC<{ item: AnalyticsItem, onEditProductPrice: (id: string) => void, wholesalePrices: WholesalePricesData }> = ({ item, onEditProductPrice, wholesalePrices }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    // Dynamic Cost Calculation (Find unit cost)
    let unitCost = item.wholesale_cost;
    if (item.nm_id && item.rr_dt) {
         const sizeKey = normalizeSize(item.ts_name);
         const key = `${item.nm_id}-${sizeKey}`;
         const found = findPriceForDate(wholesalePrices[key], item.rr_dt);
         if (found > 0) unitCost = found;
    }

    // Determine if cost should be deducted (Only if Sold)
    const isSold = item.status === 'Sold';
    const costToDeduct = isSold ? unitCost : 0;

    // Profit before tax
    const operationalProfit = item.final_to_pay - costToDeduct;
    
    // Tax Calculation: (WB Payout - Cost) * 20%
    const tax = operationalProfit > 0 ? operationalProfit * 0.2 : 0;
    
    const finalProfit = operationalProfit - tax;

    return (
        <div className="border-b border-gray-100 last:border-0 transition-colors duration-200">
            {/* Main Row */}
            <div 
                className={`grid grid-cols-[0.8fr_0.8fr_1fr_0.8fr_1fr_0.7fr_0.7fr_0.7fr_0.7fr_0.8fr_0.8fr_0.8fr_0.8fr_0.8fr] gap-x-2 px-2 py-2.5 text-xs text-gray-700 items-center cursor-pointer hover:bg-blue-50/50 ${isExpanded ? 'bg-blue-50/30' : ''}`}
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="truncate">{item.rr_dt}</div>
                <div className="truncate font-mono" title={String(item.nm_id)}>{item.nm_id}</div>
                <div className="truncate font-medium text-gray-800" title={item.sa_name || ''}>{item.sa_name}</div>
                
                {/* Status Badge */}
                <div className="flex justify-start">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-medium whitespace-nowrap ${getStatusColor(item.status)}`}>
                        {item.status}
                    </span>
                </div>

                {/* Financial Columns */}
                <div className="text-right text-green-600 font-medium">{item.sale_amount !== 0 ? item.sale_amount.toFixed(0) : '-'}</div>
                <div className="text-right text-orange-500">{item.return_amount !== 0 ? item.return_amount.toFixed(0) : '-'}</div>
                <div className="text-right text-gray-500">{item.logistics_amount !== 0 ? item.logistics_amount.toFixed(0) : '-'}</div>
                <div className="text-right text-red-500">{item.fines_amount !== 0 ? item.fines_amount.toFixed(0) : '-'}</div>
                <div className={`text-right ${item.reimbursement_amount > 0 ? 'text-green-600' : item.reimbursement_amount < 0 ? 'text-red-500' : 'text-blue-500'}`}>
                    {item.reimbursement_amount !== 0 ? item.reimbursement_amount.toFixed(0) : '-'}
                </div>
                
                {/* Final Calculation (WB Payout) */}
                <div className={`text-right font-bold text-sm ${item.final_to_pay >= 0 ? 'text-gray-900' : 'text-red-600'}`}>
                    {item.final_to_pay.toFixed(2)}
                </div>

                 {/* Wholesale Cost */}
                 <div className="text-right flex justify-end items-center">
                    {unitCost !== 0 ? (
                         <span className={`text-gray-600 ${!isSold ? 'opacity-40 line-through decoration-gray-400' : ''}`} title={!isSold ? "Не вычитается (не продажа)" : "Вычтено из прибыли"}>
                             {unitCost.toFixed(0)}
                         </span>
                    ) : (
                        <button 
                            onClick={(e) => { e.stopPropagation(); onEditProductPrice(item.sa_name || String(item.nm_id)); }}
                            className="flex items-center gap-1 text-[9px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded hover:bg-orange-200 transition border border-orange-200"
                            title="Цена не установлена. Нажмите, чтобы добавить."
                        >
                            <AlertIcon />
                            <span>Задать</span>
                        </button>
                    )}
                </div>

                {/* Tax (New Column) */}
                <div className="text-right text-red-400">
                    {tax > 0 ? tax.toFixed(1) : '-'}
                </div>

                {/* Final Profit */}
                 <div className={`text-right font-bold text-sm ${finalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {finalProfit.toFixed(2)}
                </div>
            </div>

            {/* Detailed Sub-table */}
            {isExpanded && item.original_items && (
                <div className="px-4 py-3 bg-gray-50/50 border-t border-gray-100 shadow-inner">
                    <p className="text-[10px] text-gray-400 mb-2 font-mono">SRID: {item.srid}</p>
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-[10px] text-gray-600">
                            <thead className="bg-gray-100 text-gray-500 uppercase tracking-wider font-semibold">
                                <tr>
                                    <th className="px-2 py-1 text-left">Дата оп.</th>
                                    <th className="px-2 py-1 text-left">Тип док.</th>
                                    <th className="px-2 py-1 text-left">Обоснование</th>
                                    <th className="px-2 py-1 text-left">NM ID</th>
                                    <th className="px-2 py-1 text-left">Размер</th>
                                    <th className="px-2 py-1 text-left">ШК</th>
                                    <th className="px-2 py-1 text-right">К переч.</th>
                                    <th className="px-2 py-1 text-right">Логистика</th>
                                    <th className="px-2 py-1 text-right">Штраф</th>
                                    <th className="px-2 py-1 text-right">Возмещение</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 bg-white">
                                {item.original_items.map((subItem, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                        <td className="px-2 py-1">{subItem.rr_dt ? subItem.rr_dt.split('T')[0] : subItem.sale_dt ? subItem.sale_dt.split('T')[0] : '-'}</td>
                                        <td className="px-2 py-1">{subItem.doc_type_name}</td>
                                        <td className="px-2 py-1">{subItem.supplier_oper_name}</td>
                                        <td className="px-2 py-1 font-mono">{subItem.nm_id}</td>
                                        <td className="px-2 py-1">{subItem.ts_name}</td>
                                        <td className="px-2 py-1 font-mono">{subItem.shk_id}</td>
                                        <td className={`px-2 py-1 text-right font-medium ${subItem.ppvz_for_pay > 0 ? 'text-green-600' : subItem.ppvz_for_pay < 0 ? 'text-red-500' : ''}`}>
                                            {subItem.ppvz_for_pay ? subItem.ppvz_for_pay.toFixed(2) : '-'}
                                        </td>
                                        <td className="px-2 py-1 text-right">
                                            {subItem.delivery_rub ? subItem.delivery_rub.toFixed(2) : '-'}
                                        </td>
                                        <td className="px-2 py-1 text-right text-red-500">
                                            {subItem.penalty ? subItem.penalty.toFixed(2) : '-'}
                                        </td>
                                        <td className={`px-2 py-1 text-right ${subItem.rebill_logistic_cost && subItem.rebill_logistic_cost > 0 ? 'text-green-600' : subItem.rebill_logistic_cost && subItem.rebill_logistic_cost < 0 ? 'text-red-500' : 'text-gray-400'}`}>
                                            {subItem.rebill_logistic_cost ? subItem.rebill_logistic_cost.toFixed(2) : '-'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ 
    reportData, 
    savedAnalytics, 
    onSaveAnalytics, 
    onSwitchToReportTab,
    wholesalePrices,
    onEditProductPrice,
    additionalExpenses,
    onUpdateAdditionalExpense
}) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [viewMode, setViewMode] = useState<'table' | 'dashboard' | 'products'>('dashboard');
    const [displayCount, setDisplayCount] = useState(ITEMS_PER_LOAD);
    const [isMissingPricesModalOpen, setIsMissingPricesModalOpen] = useState(false);
    
    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [dateStart, setDateStart] = useState('');
    const [dateEnd, setDateEnd] = useState('');
    const [filterStatus, setFilterStatus] = useState<string>('All'); // New state for Status
    const [sortField, setSortField] = useState<'date' | 'profit' | 'status'>('date');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    
    const items = savedAnalytics?.items || [];

    const handleProcess = async () => {
        if (!reportData || !reportData.report_data) return;
        
        setIsProcessing(true);
        setTimeout(() => {
            try {
                const resultItems = processReportForAnalytics(reportData.report_data, wholesalePrices);
                const resultPayload: AnalyticsData = {
                    items: resultItems,
                    generated_at: new Date().toISOString()
                };
                onSaveAnalytics(resultPayload);
            } catch (e) {
                console.error("Processing error", e);
                alert("Ошибка при обработке данных.");
            } finally {
                setIsProcessing(false);
            }
        }, 100);
    };

    const handleDownloadJson = () => {
        if (items.length === 0) return;
        const blob = new Blob([JSON.stringify({ items }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `wb_analytics_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // Calculate missing prices logic
    const missingPriceItems = useMemo(() => {
        const missing = new Map<string, { nm_id: number, sa_name: string, ts_name: string }>();
        
        items.forEach(item => {
            if (!item.nm_id) return;
            
            // Check dynamic cost
            const sizeKey = normalizeSize(item.ts_name);
            const key = `${item.nm_id}-${sizeKey}`;
            const price = findPriceForDate(wholesalePrices[key], item.rr_dt);
            
            if (price === 0) {
                // Use composite key to deduplicate Product Variants
                const uniqueKey = `${item.nm_id}-${sizeKey}`; 
                if (!missing.has(uniqueKey)) {
                    missing.set(uniqueKey, { 
                        nm_id: item.nm_id, 
                        sa_name: item.sa_name || '', 
                        ts_name: item.ts_name || '' 
                    });
                }
            }
        });
        return Array.from(missing.values());
    }, [items, wholesalePrices]);

    // Filter and Sort Logic
    const processedItems = useMemo(() => {
        let result = [...items];

        // 1. Text Search
        if (searchTerm) {
            const lower = searchTerm.toLowerCase();
            result = result.filter(item => 
                item.srid.toLowerCase().includes(lower) ||
                (item.sa_name && item.sa_name.toLowerCase().includes(lower)) ||
                (item.shk_id && item.shk_id.toString().includes(lower)) ||
                (item.nm_id && item.nm_id.toString().includes(lower))
                // Removed status search here to avoid conflict with dedicated status filter
            );
        }

        // 2. Date Filter
        if (dateStart || dateEnd) {
             result = result.filter(item => {
                if (dateStart && item.rr_dt < dateStart) return false;
                if (dateEnd && item.rr_dt > dateEnd) return false;
                return true;
            });
        }

        // 3. Status Filter
        if (filterStatus !== 'All') {
            result = result.filter(item => item.status === filterStatus);
        }

        // 4. Sorting
        result.sort((a, b) => {
            let valA: any, valB: any;
            if (sortField === 'date') {
                valA = a.rr_dt;
                valB = b.rr_dt;
                return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
            } else if (sortField === 'status') {
                valA = a.status;
                valB = b.status;
                return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
            } else if (sortField === 'profit') {
                 // Dynamic Cost for sorting
                 let costA = 0;
                 if (a.status === 'Sold') {
                    if (a.nm_id && a.rr_dt) {
                        const sizeKey = normalizeSize(a.ts_name);
                        const key = `${a.nm_id}-${sizeKey}`;
                        const found = findPriceForDate(wholesalePrices[key], a.rr_dt);
                        costA = found > 0 ? found : a.wholesale_cost;
                    } else {
                        costA = a.wholesale_cost;
                    }
                 }
                 
                 let costB = 0;
                 if (b.status === 'Sold') {
                    if (b.nm_id && b.rr_dt) {
                        const sizeKey = normalizeSize(b.ts_name);
                        const key = `${b.nm_id}-${sizeKey}`;
                        const found = findPriceForDate(wholesalePrices[key], b.rr_dt);
                        costB = found > 0 ? found : b.wholesale_cost;
                    } else {
                        costB = b.wholesale_cost;
                    }
                 }

                const profA = (a.final_to_pay - costA) - ((a.final_to_pay - costA) > 0 ? (a.final_to_pay - costA)*0.2 : 0);
                const profB = (b.final_to_pay - costB) - ((b.final_to_pay - costB) > 0 ? (b.final_to_pay - costB)*0.2 : 0);
                return sortOrder === 'asc' ? profA - profB : profB - profA;
            }
            return 0;
        });

        return result;
    }, [items, searchTerm, dateStart, dateEnd, filterStatus, sortField, sortOrder, wholesalePrices]);

    const currentItems = processedItems.slice(0, displayCount);
    const hasMore = displayCount < processedItems.length;

    const handleLoadMore = () => {
        setDisplayCount(prev => prev + ITEMS_PER_LOAD);
    };

    if (!reportData?.report_data || reportData.report_data.length === 0) {
        return (
            <div className="flex-grow flex flex-col items-center justify-center text-center text-gray-500 h-full space-y-4">
                <div className="bg-gray-100 p-4 rounded-full">
                    <AnalyticsIcon /> 
                </div>
                <h2 className="text-2xl font-semibold text-gray-600">Нет данных для анализа</h2>
                <p className="max-w-md">Для работы аналитики необходимо сначала загрузить детализацию финансового отчета.</p>
                <button onClick={onSwitchToReportTab} className="bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-6 rounded-lg transition-colors">
                    Перейти к загрузке отчета
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6 h-full flex flex-col">
            {/* Header */}
            <div className="bg-white p-4 rounded-xl border border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4 flex-shrink-0 shadow-sm">
                <div>
                    <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <AnalyticsIcon /> Финансовая аналитика
                    </h2>
                    <p className="text-sm text-gray-500">
                        Доступно записей: {reportData.report_data.length} | SRID групп: {items.length}
                    </p>
                </div>
                
                <div className="flex items-center gap-3">
                     {/* View Switcher */}
                     {items.length > 0 && (
                        <div className="flex bg-gray-100 p-1 rounded-lg">
                            <button 
                                onClick={() => setViewMode('dashboard')}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === 'dashboard' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <ChartIcon /> Сводка
                            </button>
                            <button 
                                onClick={() => setViewMode('table')}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === 'table' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <TableIcon /> Детализация
                            </button>
                            <button 
                                onClick={() => setViewMode('products')}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === 'products' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                <ChartIcon /> По товарам
                            </button>
                        </div>
                     )}
                     
                     {/* Notification Button */}
                     {missingPriceItems.length > 0 && (
                        <button
                            onClick={() => setIsMissingPricesModalOpen(true)}
                            className="relative flex items-center justify-center w-9 h-9 bg-red-50 text-red-600 rounded-full hover:bg-red-100 transition-colors border border-red-100"
                            title="Есть товары без себестоимости"
                        >
                            <BellIcon />
                            <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center border-2 border-white">
                                {missingPriceItems.length > 99 ? '99+' : missingPriceItems.length}
                            </span>
                        </button>
                     )}

                    <button
                        onClick={handleProcess}
                        disabled={isProcessing}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                    >
                        {isProcessing ? <LoaderIcon /> : null}
                        {items.length > 0 ? 'Пересчитать' : 'Запустить анализ'}
                    </button>
                </div>
            </div>

            {items.length > 0 ? (
                <>
                    {viewMode === 'dashboard' ? (
                        <AnalyticsDashboard 
                            items={items} 
                            additionalExpenses={additionalExpenses}
                            onUpdateAdditionalExpense={onUpdateAdditionalExpense}
                            wholesalePrices={wholesalePrices}
                        />
                    ) : viewMode === 'products' ? (
                        <ProductAnalyticsDashboard 
                            items={processedItems}
                            wholesalePrices={wholesalePrices}
                        />
                    ) : (
                        // Table View
                        <>
                             {/* Filters & Sorting */}
                             <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex-shrink-0">
                                 <div className="flex flex-grow items-center gap-2">
                                    <input
                                        type="text"
                                        placeholder="Поиск по SRID, Артикулу..."
                                        value={searchTerm}
                                        onChange={(e) => { setSearchTerm(e.target.value); setDisplayCount(ITEMS_PER_LOAD); }}
                                        className="flex-grow bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                 </div>
                                 <div className="flex flex-wrap items-center gap-3">
                                     <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200">
                                        <FilterIcon />
                                        <input 
                                            type="date" 
                                            value={dateStart} 
                                            onChange={e => { setDateStart(e.target.value); setDisplayCount(ITEMS_PER_LOAD); }}
                                            className="bg-transparent border-none text-xs focus:ring-0 outline-none w-24"
                                        />
                                        <span className="text-gray-400">—</span>
                                        <input 
                                            type="date" 
                                            value={dateEnd} 
                                            onChange={e => { setDateEnd(e.target.value); setDisplayCount(ITEMS_PER_LOAD); }}
                                            className="bg-transparent border-none text-xs focus:ring-0 outline-none w-24"
                                        />
                                     </div>

                                     <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200">
                                        <span className="text-xs font-bold text-gray-500">Статус:</span>
                                        <select 
                                            value={filterStatus}
                                            onChange={e => { setFilterStatus(e.target.value); setDisplayCount(ITEMS_PER_LOAD); }}
                                            className="bg-transparent border-none text-xs focus:ring-0 outline-none w-32 cursor-pointer text-gray-700 font-medium"
                                        >
                                            <option value="All">Все</option>
                                            <option value="Sold">Продажа</option>
                                            <option value="Returned">Возврат</option>
                                            <option value="Returned to Seller">Возврат продавцу</option>
                                            <option value="Logistics Only">Логистика</option>
                                        </select>
                                     </div>

                                     <div className="flex items-center gap-2 bg-gray-50 px-3 py-1 rounded-lg border border-gray-200">
                                        <SortIcon />
                                        <select 
                                            value={sortField} 
                                            onChange={e => { setSortField(e.target.value as any); setDisplayCount(ITEMS_PER_LOAD); }}
                                            className="bg-transparent border-none text-xs focus:ring-0 outline-none"
                                        >
                                            <option value="date">По дате</option>
                                            <option value="profit">По прибыли</option>
                                            <option value="status">По статусу</option>
                                        </select>
                                        <div className="h-4 w-px bg-gray-300 mx-1"></div>
                                        <button onClick={() => { setSortOrder('desc'); setDisplayCount(ITEMS_PER_LOAD); }} className={`text-xs font-bold ${sortOrder === 'desc' ? 'text-blue-600' : 'text-gray-400'}`}>↓</button>
                                        <button onClick={() => { setSortOrder('asc'); setDisplayCount(ITEMS_PER_LOAD); }} className={`text-xs font-bold ${sortOrder === 'asc' ? 'text-blue-600' : 'text-gray-400'}`}>↑</button>
                                     </div>

                                     <button onClick={handleDownloadJson} className="flex items-center gap-2 bg-green-50 text-green-700 px-4 py-2 rounded-lg font-medium transition text-sm border border-green-200 hover:bg-green-100">
                                        <DownloadIcon /> JSON
                                    </button>
                                 </div>
                             </div>

                            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden flex-grow flex flex-col shadow-sm">
                                <div className="grid grid-cols-[0.8fr_0.8fr_1fr_0.8fr_1fr_0.7fr_0.7fr_0.7fr_0.7fr_0.8fr_0.8fr_0.8fr_0.8fr_0.8fr] gap-x-2 px-2 py-3 text-[10px] font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200 bg-gray-50/70 text-center">
                                    <div className="text-left">ДАТА</div>
                                    <div className="text-left">NM ID</div>
                                    <div className="text-left">АРТИКУЛ</div>
                                    <div className="text-left">СТАТУС</div>
                                    <div className="text-right">ПРОДАЖИ</div>
                                    <div className="text-right">ВОЗВРАТЫ</div>
                                    <div className="text-right">ЛОГИСТ.</div>
                                    <div className="text-right">ШТРАФЫ</div>
                                    <div className="text-right">ВОЗМЕЩ.</div>
                                    <div className="text-right">WB ИТОГ</div>
                                    <div className="text-right">СЕБЕСТ.</div>
                                    <div className="text-right">НАЛОГ</div>
                                    <div className="text-right">ПРИБЫЛЬ</div>
                                </div>
                                
                                <div className="overflow-y-auto flex-grow bg-white">
                                    {processedItems.length > 0 ? (
                                        <>
                                            {currentItems.map((item, idx) => (
                                                <AnalyticsRow 
                                                    key={`${item.srid}-${idx}`} 
                                                    item={item} 
                                                    onEditProductPrice={onEditProductPrice}
                                                    wholesalePrices={wholesalePrices}
                                                />
                                            ))}
                                            {hasMore && (
                                                <div className="p-4 flex justify-center bg-gray-50 border-t border-gray-100">
                                                    <button 
                                                        onClick={handleLoadMore}
                                                        className="px-6 py-2 bg-white border border-gray-300 shadow-sm rounded-full text-sm font-medium text-gray-700 hover:bg-gray-100 transition-all"
                                                    >
                                                        Загрузить еще
                                                    </button>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <div className="p-8 text-center text-gray-500">Ничего не найдено</div>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </>
            ) : (
                !isProcessing && (
                    <div className="flex-grow flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
                        Нажмите "Запустить анализ", чтобы обработать данные.
                    </div>
                )
            )}

            {/* Notification Modal */}
            <MissingPricesModal 
                isOpen={isMissingPricesModalOpen} 
                onClose={() => setIsMissingPricesModalOpen(false)}
                missingItems={missingPriceItems}
                onFix={(item) => {
                    onEditProductPrice(item.sa_name || String(item.nm_id));
                    setIsMissingPricesModalOpen(false);
                }}
            />
        </div>
    );
};
