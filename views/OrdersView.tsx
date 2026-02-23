
import React, { useState, useMemo } from 'react';
import type { OrdersData, Order } from '../types';
import { SearchIcon, ApiKeyIcon } from '../components/Icons';

interface OrdersViewProps {
  data: OrdersData | null;
  onOpenApiModal: () => void;
}

const ITEMS_PER_PAGE = 20;

const ListItem: React.FC<{ item: Order }> = ({ item }) => (
    <div className="grid grid-cols-[1fr_1.5fr_1.5fr_1fr_1fr_1fr] gap-x-4 px-4 py-2.5 text-sm text-gray-700">
        <div className="font-mono text-xs">{item.date.split('T')[0]}</div>
        <div className="truncate font-semibold text-gray-800">{item.supplierArticle}</div>
        <div className="truncate text-gray-600">{item.warehouseName}</div>
        <div className="text-right">{item.totalPrice.toFixed(2)} BYN</div>
        <div className={`text-right font-semibold ${item.isCancel ? 'text-red-500' : 'text-green-600'}`}>
            {item.finishedPrice.toFixed(2)} BYN
        </div>
        <div className={`text-center font-medium ${item.isCancel ? 'text-red-500' : 'text-gray-500'}`}>
            {item.isCancel ? 'Отменен' : 'Активен'}
        </div>
    </div>
);

export const OrdersView: React.FC<OrdersViewProps> = ({ data, onOpenApiModal }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const items = data?.data || [];
  const filteredItems = useMemo(() => {
    if (!searchTerm) return items;
    const lower = searchTerm.toLowerCase();
    return items.filter(item => 
      item.supplierArticle?.toLowerCase().includes(lower) ||
      item.nmId.toString().includes(lower) ||
      item.warehouseName?.toLowerCase().includes(lower) ||
      item.srid?.toLowerCase().includes(lower)
    );
  }, [items, searchTerm]);

  const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE);
  const currentItems = filteredItems.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) setCurrentPage(newPage);
  };

  return (
     <div className="space-y-6 h-full flex flex-col">
       <div className="flex-shrink-0 flex items-center space-x-4">
          <div className="relative flex-grow">
            <div className="pointer-events-none absolute inset-y-0 left-0 pl-4 flex items-center"><SearchIcon /></div>
            <input type="text" placeholder="Артикул, склад, srid..." value={searchTerm} onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }} className="w-full bg-white border border-gray-300 rounded-full pl-11 pr-4 py-2.5" />
          </div>
          <button onClick={onOpenApiModal} className="flex-shrink-0 flex items-center space-x-2 bg-white border border-gray-300 rounded-full px-4 py-2.5 text-sm font-medium hover:bg-gray-100"><ApiKeyIcon /><span>API</span></button>
      </div>

      {!data || items.length === 0 ? (
        <div className="flex-grow flex flex-col items-center justify-center text-gray-500">
          <h2 className="text-2xl font-semibold">Нет данных о заказах</h2>
          <p>Нажмите "API" для загрузки.</p>
        </div>
      ) : (
         <>
          <div className="bg-white rounded-xl border border-gray-200 flex-grow flex flex-col">
              <div className="grid grid-cols-[1fr_1.5fr_1.5fr_1fr_1fr_1fr] gap-x-4 px-4 py-3 text-xs font-medium text-gray-500 uppercase bg-gray-50/70 border-b">
                  <div>Дата</div><div>Артикул</div><div>Склад</div>
                  <div className="text-right">Цена</div><div className="text-right">Итог</div><div className="text-center">Статус</div>
              </div>
              {filteredItems.length > 0 ? (
                  <div className="divide-y divide-gray-200 overflow-y-auto">
                      {currentItems.map(item => <ListItem key={item.srid} item={item} />)}
                  </div>
              ) : (
                  <div className="flex-grow flex items-center justify-center text-gray-500"><p>По запросу "{searchTerm}" ничего не найдено.</p></div>
              )}
          </div>
          {totalPages > 1 && (
              <div className="flex justify-center items-center space-x-4 text-gray-600">
                <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="px-4 py-2 bg-white border rounded-lg disabled:opacity-50">Назад</button>
                <span>Стр. {currentPage} из {totalPages}</span>
                <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="px-4 py-2 bg-white border rounded-lg disabled:opacity-50">Вперед</button>
              </div>
          )}
        </>
      )}
    </div>
  );
};
