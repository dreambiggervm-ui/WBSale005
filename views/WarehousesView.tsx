import React, { useState, useMemo } from 'react';
import type { WarehousesData, Warehouse } from '../types';
import { SearchIcon, ApiKeyIcon } from '../components/Icons';

interface WarehousesViewProps {
  data: WarehousesData | null;
  onOpenApiModal: () => void;
}

const cargoTypes: { [key: number]: string } = { 1: 'Малогабаритный', 2: 'Крупногабаритный', 3: 'Сверхгабаритный' };
const deliveryTypes: { [key: number]: string } = { 1: 'FBS', 2: 'FBO', 5: 'Самовывоз' };

const ListItem: React.FC<{ item: Warehouse }> = ({ item }) => (
    <div className="grid grid-cols-[1fr_3fr_2fr_2fr] gap-x-4 px-4 py-2.5 text-sm text-gray-700">
        <div className="font-mono text-xs">{item.id}</div>
        <div className="truncate font-semibold text-gray-800">{item.name}</div>
        <div className="truncate">{cargoTypes[item.cargoType] || `Неизвестно (${item.cargoType})`}</div>
        <div className="truncate">{deliveryTypes[item.deliveryType] || `Неизвестно (${item.deliveryType})`}</div>
    </div>
);

export const WarehousesView: React.FC<WarehousesViewProps> = ({ data, onOpenApiModal }) => {
  const [searchTerm, setSearchTerm] = useState('');
  
  const items = data?.data || [];
  const filteredItems = useMemo(() => {
    if (!searchTerm) return items;
    const lower = searchTerm.toLowerCase();
    return items.filter(item => item.name?.toLowerCase().includes(lower));
  }, [items, searchTerm]);

  return (
     <div className="space-y-6 h-full flex flex-col">
       <div className="flex-shrink-0 flex items-center space-x-4">
          <div className="relative flex-grow">
            <div className="pointer-events-none absolute inset-y-0 left-0 pl-4 flex items-center"><SearchIcon /></div>
            <input type="text" placeholder="Название склада..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full bg-white border border-gray-300 rounded-full pl-11 pr-4 py-2.5" />
          </div>
          <button onClick={onOpenApiModal} className="flex-shrink-0 flex items-center space-x-2 bg-white border border-gray-300 rounded-full px-4 py-2.5 text-sm font-medium hover:bg-gray-100"><ApiKeyIcon /><span>API</span></button>
      </div>

      {!data || items.length === 0 ? (
        <div className="flex-grow flex flex-col items-center justify-center text-gray-500">
          <h2 className="text-2xl font-semibold">Нет данных о складах</h2>
          <p>Нажмите "API" для загрузки.</p>
        </div>
      ) : (
         <>
          <div className="bg-white rounded-xl border border-gray-200 flex-grow flex flex-col">
              <div className="grid grid-cols-[1fr_3fr_2fr_2fr] gap-x-4 px-4 py-3 text-xs font-medium text-gray-500 uppercase bg-gray-50/70 border-b">
                  <div>ID</div><div>Название</div><div>Тип груза</div><div>Тип доставки</div>
              </div>
              {filteredItems.length > 0 ? (
                  <div className="divide-y divide-gray-200 overflow-y-auto">
                      {filteredItems.map(item => <ListItem key={item.id} item={item} />)}
                  </div>
              ) : (
                  <div className="flex-grow flex items-center justify-center text-gray-500"><p>По запросу "{searchTerm}" ничего не найдено.</p></div>
              )}
          </div>
        </>
      )}
    </div>
  );
};
