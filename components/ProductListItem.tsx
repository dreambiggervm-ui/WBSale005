
import React, { useState, useMemo, useCallback } from 'react';
import type { WbCard, WholesalePricesData, WholesalePricePeriod } from '../types';
import { CloseIcon } from './Icons';

const getLocalDateString = (): string => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

const getActivePrice = (periods: WholesalePricePeriod[] | undefined): number | null => {
    if (!periods || periods.length === 0) return null;
    const today = getLocalDateString();
    
    // Sort periods by startDate desc (newest first)
    // Find the first one that started on or before today and hasn't ended yet
    const sorted = [...periods].sort((a, b) => b.startDate.localeCompare(a.startDate));

    for (const p of sorted) {
        if (p.startDate <= today) {
            if (!p.endDate || p.endDate >= today) {
                return p.price;
            }
        }
    }
    return null;
}

interface ProductListItemProps {
  card: WbCard;
  wholesalePrices: WholesalePricesData;
  onWholesalePriceChange: (sizeIdentifier: string, periods: WholesalePricePeriod[]) => void;
  onBulkWholesalePriceChange?: (newPrices: WholesalePricesData) => void;
}

export const ProductListItem = React.memo<ProductListItemProps>(({ card, wholesalePrices, onWholesalePriceChange, onBulkWholesalePriceChange }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const imageUrl = card.photos?.[0]?.c516x688 ?? null;
  
  // Calculate display price for the first size (collapsed view)
  const sizeIdentifierForFirstSize = `${card.nmID}-${card.sizes[0]?.techSize}`;
  const currentPrice = useMemo(() => getActivePrice(wholesalePrices[sizeIdentifierForFirstSize]), [wholesalePrices, sizeIdentifierForFirstSize]);

  // Bulk set state
  const [bulkPrice, setBulkPrice] = useState('');
  const [bulkStart, setBulkStart] = useState(getLocalDateString());

  const handleBulkApply = useCallback(() => {
      if (!onBulkWholesalePriceChange || !bulkPrice || !bulkStart) return;

      const newPricesData: WholesalePricesData = {};
      const newPeriod: WholesalePricePeriod = {
          id: Date.now().toString() + Math.random().toString().slice(2,5),
          price: parseFloat(bulkPrice),
          startDate: bulkStart,
          endDate: undefined
      };

      card.sizes.forEach(size => {
          const id = `${card.nmID}-${size.techSize}`;
          newPricesData[id] = [newPeriod];
      });

      onBulkWholesalePriceChange(newPricesData);
      setBulkPrice('');
  }, [onBulkWholesalePriceChange, bulkPrice, bulkStart, card.sizes, card.nmID]);

  // --- Sub Component: Size Price Manager ---
  const SizePriceManager: React.FC<{ sizeIdentifier: string, label: string }> = ({ sizeIdentifier, label }) => {
      const periods = wholesalePrices[sizeIdentifier] || [];
      const [isAdding, setIsAdding] = useState(false);
      const [newPrice, setNewPrice] = useState<string>('');
      const [newStart, setNewStart] = useState<string>(getLocalDateString());
      const [newEnd, setNewEnd] = useState<string>('');

      const handleAdd = () => {
          if (!newPrice || !newStart) return; 
          const newPeriod: WholesalePricePeriod = {
              id: Date.now().toString() + Math.random().toString().slice(2,5),
              price: parseFloat(newPrice),
              startDate: newStart,
              endDate: newEnd || undefined
          };
          const updated = [...periods, newPeriod].sort((a, b) => a.startDate.localeCompare(b.startDate));
          onWholesalePriceChange(sizeIdentifier, updated);
          resetForm();
      };

      const resetForm = () => {
          setNewPrice('');
          setNewStart(getLocalDateString());
          setNewEnd('');
          setIsAdding(false);
      }

      const handleDelete = (id: string) => {
          const updated = periods.filter(p => p.id !== id);
          onWholesalePriceChange(sizeIdentifier, updated);
      };

      const activePriceNow = getActivePrice(periods);

      return (
          <div className="mb-4 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-full">
              {/* Header */}
              <div className="bg-gray-50/50 px-4 py-3 border-b border-gray-200 flex justify-between items-center">
                  <div>
                      <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Размер</div>
                      <div className="font-bold text-gray-800 text-lg">{label}</div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-xs font-bold border ${activePriceNow ? 'bg-green-50 text-green-700 border-green-100' : 'bg-gray-50 text-gray-500 border-gray-100'}`}>
                      {activePriceNow ? `${activePriceNow} BYN` : 'Нет цены'}
                  </div>
              </div>

              {/* Content */}
              <div className="p-4 flex-grow flex flex-col">
                  {/* List of existing periods */}
                  <div className="space-y-2 mb-4 flex-grow">
                      {periods.length === 0 && !isAdding && (
                          <div className="h-20 flex items-center justify-center text-gray-400 text-sm italic border border-dashed border-gray-200 rounded-lg bg-gray-50/30">
                              Истории цен нет
                          </div>
                      )}
                      {periods.map(p => {
                           const isActive = activePriceNow === p.price && p.startDate <= getLocalDateString() && (!p.endDate || p.endDate >= getLocalDateString());
                           return (
                            <div key={p.id} className={`group flex items-center justify-between p-2.5 rounded-lg border transition-all ${isActive ? 'bg-green-50/50 border-green-200 shadow-sm' : 'bg-white border-gray-100 hover:border-gray-300'}`}>
                                <div className="flex flex-col">
                                    <span className={`font-bold text-sm ${isActive ? 'text-green-800' : 'text-gray-800'}`}>{p.price} BYN</span>
                                    <span className="text-[10px] text-gray-500 mt-0.5 font-medium">
                                        {p.startDate.split('-').reverse().join('.')} — {p.endDate ? p.endDate.split('-').reverse().join('.') : '...'}
                                    </span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    {isActive && <span className="text-[9px] uppercase font-bold text-green-600 bg-green-100 px-1.5 py-0.5 rounded tracking-wide">Текущая</span>}
                                    <button onClick={() => handleDelete(p.id)} className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 p-1 rounded-full hover:bg-red-50 transition-all" title="Удалить">
                                        <CloseIcon className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                          );
                      })}
                  </div>

                  {/* Add Form / Button */}
                  <div className="mt-auto">
                    {isAdding ? (
                        <div className="bg-gray-50 rounded-lg p-3 border border-gray-200 animate-in fade-in slide-in-from-bottom-2 duration-200">
                            <h4 className="text-xs font-bold text-gray-600 uppercase mb-3">Добавление цены</h4>
                            <div className="space-y-3">
                                <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1">Оптовая цена (BYN)</label>
                                    <input 
                                        type="number" 
                                        value={newPrice} 
                                        onChange={e => setNewPrice(e.target.value)}
                                        className="w-full bg-white border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition shadow-sm" 
                                        placeholder="0"
                                        autoFocus
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 mb-1">С даты</label>
                                        <input 
                                            type="date" 
                                            value={newStart} 
                                            onChange={e => setNewStart(e.target.value)}
                                            className="w-full bg-white border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition shadow-sm" 
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium text-gray-500 mb-1">По дату</label>
                                        <input 
                                            type="date" 
                                            value={newEnd} 
                                            onChange={e => setNewEnd(e.target.value)}
                                            className="w-full bg-white border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition shadow-sm" 
                                        />
                                    </div>
                                </div>
                                <div className="flex gap-2 pt-2">
                                    <button 
                                        onClick={handleAdd}
                                        disabled={!newPrice || !newStart}
                                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2 rounded-md transition shadow-sm disabled:opacity-50 disabled:shadow-none"
                                    >
                                        Сохранить
                                    </button>
                                    <button 
                                        onClick={resetForm}
                                        className="flex-1 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-medium py-2 rounded-md transition shadow-sm hover:shadow-md"
                                    >
                                        Отмена
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <button 
                            onClick={() => setIsAdding(true)}
                            className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 text-sm font-semibold hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/50 transition-all duration-200 flex items-center justify-center gap-2 group"
                        >
                            <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">+</span>
                            Добавить период
                        </button>
                    )}
                  </div>
              </div>
          </div>
      );
  };

  return (
    <div className={`transition-all duration-300 ease-in-out border-b border-gray-100 last:border-0 ${isExpanded ? 'bg-white shadow-md my-4 rounded-xl border border-gray-200 transform scale-[1.01]' : 'bg-white hover:bg-gray-50'}`}>
      <div 
        className={`grid grid-cols-[5fr_2fr_2fr_2fr_1fr] gap-x-4 items-center px-4 py-3 cursor-pointer ${isExpanded ? 'border-b border-gray-100' : ''}`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {/* Product Info */}
        <div className="flex items-center space-x-4">
          <div className="w-12 h-16 bg-gray-100 border border-gray-200 rounded-lg flex-shrink-0 overflow-hidden relative shadow-sm">
             {imageUrl ? (
              <img src={imageUrl} alt={card.vendorCode} className="w-full h-full object-cover" loading="lazy" />
            ) : (
              <div className="text-gray-400 text-xs text-center flex items-center justify-center h-full">Фото</div>
            )}
             <div className="absolute bottom-0 left-0 right-0 bg-black/60 backdrop-blur-[1px] text-white text-[9px] text-center py-0.5">
                 {card.nmID}
             </div>
          </div>
          <div className="overflow-hidden">
            <p className="font-bold text-gray-800 truncate text-sm" title={card.vendorCode}>{card.vendorCode}</p>
            <p className="text-xs text-gray-500 truncate mt-0.5">{card.subjectName || 'Без категории'}</p>
          </div>
        </div>
        
        {/* Wholesale price (Collapsed View) */}
        <div className="text-center">
            {currentPrice !== null ? (
                <span className="inline-block px-2.5 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">
                    {currentPrice} BYN
                </span>
            ) : (
                <span className="text-gray-400 text-xs">Не установлена</span>
            )}
        </div>

        {/* Sizes */}
        <div className="text-center">
            <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-medium truncate max-w-full inline-block">
                {card.sizes.map(s => s.techSize).join(', ') || '-'}
            </span>
        </div>

        {/* Barcodes */}
        <div className="text-center">
            <div className="font-mono text-gray-600 truncate text-xs bg-gray-50 px-2 py-1 rounded border border-gray-100 inline-block">
                {card.sizes[0]?.skus[0] || '-'}
                {card.sizes.reduce((acc, s) => acc + s.skus.length, 0) > 1 && (
                    <span className="text-gray-400 ml-1.5 font-sans" title="Есть дополнительные штрихкоды">+{card.sizes.reduce((acc, s) => acc + s.skus.length, 0) - 1}</span>
                )}
            </div>
        </div>

        {/* Color */}
        <div className="text-center text-gray-600 truncate text-xs font-medium">
          {card.color || '-'}
        </div>
      </div>

      {/* Expanded View */}
      {isExpanded && (
        <div className="bg-gray-50/50 px-6 py-6 cursor-default">
            {onBulkWholesalePriceChange && (
                <div className="mb-6 p-4 bg-blue-50/50 border border-blue-100 rounded-xl flex items-end gap-4">
                     <div className="flex-1">
                        <label className="block text-xs font-bold text-blue-700 uppercase mb-1">Массовая установка для всех размеров</label>
                        <div className="flex gap-2">
                             <input 
                                type="number" 
                                value={bulkPrice}
                                onChange={e => setBulkPrice(e.target.value)}
                                placeholder="Цена BYN"
                                className="w-full bg-white border border-blue-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                             <input 
                                type="date" 
                                value={bulkStart}
                                onChange={e => setBulkStart(e.target.value)}
                                className="w-full bg-white border border-blue-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>
                     </div>
                     <button 
                        onClick={handleBulkApply}
                        disabled={!bulkPrice}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition disabled:opacity-50 text-sm h-[38px]"
                     >
                        Применить ко всем
                     </button>
                </div>
            )}

            <h3 className="text-sm font-bold text-gray-800 mb-4 px-1">Управление оптовыми ценами по размерам</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {card.sizes.map(size => (
                   <SizePriceManager 
                        key={size.techSize} 
                        sizeIdentifier={`${card.nmID}-${size.techSize}`} 
                        label={size.techSize} 
                    />
               ))}
            </div>
        </div>
      )}
    </div>
  );
});

ProductListItem.displayName = 'ProductListItem';
