
import React, { useState, useMemo } from 'react';
import type { WbCard, WholesalePricesData, WholesalePricePeriod } from '../types';
import { ProductListItem } from '../components/ProductListItem';
import { SearchIcon, ApiKeyIcon, ExcelIcon } from '../components/Icons';
import { ExcelImportModal } from '../components/ExcelImportModal';

interface ProductsViewProps {
  cards: WbCard[];
  wholesalePrices: WholesalePricesData;
  onWholesalePriceChange: (sizeIdentifier: string, periods: WholesalePricePeriod[]) => void;
  onBulkWholesalePriceChange: (newPrices: WholesalePricesData) => void;
  onOpenApiModal: () => void;
  onRefresh: () => void;
  isLoading: boolean;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}

const ITEMS_PER_LOAD = 50;

export const ProductsView: React.FC<ProductsViewProps> = ({
  cards,
  wholesalePrices,
  onWholesalePriceChange,
  onBulkWholesalePriceChange,
  onOpenApiModal,
  onRefresh,
  isLoading,
  searchTerm,
  setSearchTerm,
}) => {
  const [displayCount, setDisplayCount] = useState(ITEMS_PER_LOAD);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);

  const filteredCards = useMemo(() => {
    if (!searchTerm) return cards;
    const lowercasedFilter = searchTerm.toLowerCase();
    return cards.filter(card => 
      card.vendorCode.toLowerCase().includes(lowercasedFilter) ||
      card.nmID.toString().includes(searchTerm) ||
      (card.subjectName && card.subjectName.toLowerCase().includes(lowercasedFilter)) ||
      (card.sizes && card.sizes.some(size => 
        size.skus && size.skus.some(sku => sku.toLowerCase().includes(lowercasedFilter))
      ))
    );
  }, [cards, searchTerm]);

  const currentCards = filteredCards.slice(0, displayCount);
  const hasMore = displayCount < filteredCards.length;
  
  const handleLoadMore = () => {
    setDisplayCount(prev => prev + ITEMS_PER_LOAD);
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
       <div className="flex-shrink-0 flex items-center space-x-4">
          <div className="relative flex-grow">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
              <SearchIcon />
            </div>
            <input
              type="text"
              placeholder="Артикул продавца, артикул WB, баркод..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setDisplayCount(ITEMS_PER_LOAD); // Reset list on search
              }}
              className="w-full bg-white border border-gray-300 rounded-full pl-11 pr-4 py-2.5 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
            />
          </div>
          
          <button 
            onClick={() => setIsExcelModalOpen(true)}
            className="flex-shrink-0 flex items-center space-x-2 bg-green-50 border border-green-200 rounded-full px-4 py-2.5 text-sm font-medium text-green-700 hover:bg-green-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-all"
            title="Загрузить цены из Excel"
          >
            <ExcelIcon />
            <span className="hidden sm:inline">Excel импорт</span>
          </button>

          <button
            onClick={onRefresh}
            disabled={isLoading}
            className={`flex-shrink-0 flex items-center space-x-2 border rounded-full px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all ${isLoading ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' : 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700'}`}
          >
            {isLoading ? (
               <svg className="animate-spin h-5 w-5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
               </svg>
            ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            )}
            <span>Обновить</span>
          </button>

          <button
            onClick={() => setIsExcelModalOpen(true)}
            className="flex-shrink-0 flex items-center space-x-2 bg-white border border-gray-300 rounded-full px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all"
            title="Загрузить цены из Excel"
          >
            <ExcelIcon />
            <span className="hidden sm:inline">Excel импорт</span>
          </button>

          <button
            onClick={onOpenApiModal}
            className="flex-shrink-0 flex items-center space-x-2 bg-white border border-gray-300 rounded-full px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all"
          >
            <ApiKeyIcon />
            <span>API</span>
          </button>
      </div>

      {cards.length === 0 ? (
        <div className="flex-grow flex flex-col items-center justify-center text-center text-gray-500">
          <h2 className="text-2xl font-semibold mb-2 text-gray-600">Список товаров пуст</h2>
          <p>Нажмите кнопку "Обновить", чтобы загрузить ваши товары.</p>
        </div>
      ) : (
         <>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden flex-grow flex flex-col">
              <div className="grid grid-cols-[5fr_2fr_2fr_2fr_1fr] gap-x-4 items-center px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200 flex-shrink-0 bg-gray-50/70">
                  <div>Товар</div>
                  <div className="text-center">Цена закупки (текущая)</div>
                  <div className="text-center">Размеры</div>
                  <div className="text-center">Баркоды</div>
                  <div className="text-center">Цвет</div>
              </div>
              
              {filteredCards.length > 0 ? (
                  <div className="divide-y divide-gray-200 overflow-y-auto">
                      {currentCards.map(card => (
                          <ProductListItem 
                            key={card.nmID} 
                            card={card}
                            wholesalePrices={wholesalePrices}
                            onWholesalePriceChange={onWholesalePriceChange}
                            onBulkWholesalePriceChange={onBulkWholesalePriceChange}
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
                  </div>
              ) : (
                  <div className="flex-grow flex flex-col items-center justify-center text-center text-gray-500 py-10">
                      <h3 className="text-lg font-semibold text-gray-600">Ничего не найдено</h3>
                      <p>По вашему запросу "{searchTerm}" товары не найдены.</p>
                  </div>
              )}
          </div>
        </>
      )}

      {/* Excel Modal */}
      <ExcelImportModal 
          isOpen={isExcelModalOpen} 
          onClose={() => setIsExcelModalOpen(false)} 
          cards={cards}
          onBulkUpdate={onBulkWholesalePriceChange}
      />
    </div>
  );
};
