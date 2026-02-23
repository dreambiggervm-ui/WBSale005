import React, { useState } from 'react';
import { toast } from 'react-hot-toast';
import type { WbCabinet } from '../../types';

interface CabinetSettingsProps {
    cabinets: WbCabinet[];
    currentCabinetId: string;
    onAddCabinet: (cabinet: WbCabinet) => void;
    onDeleteCabinet: (id: string) => void;
    onSelectCabinet: (id: string) => void;
}

export const CabinetSettings: React.FC<CabinetSettingsProps> = ({
    cabinets,
    currentCabinetId,
    onAddCabinet,
    onDeleteCabinet,
    onSelectCabinet
}) => {
    const [isAdding, setIsAdding] = useState(false);
    const [newName, setNewName] = useState('');
    const [newContentToken, setNewContentToken] = useState('');
    const [newStatsToken, setNewStatsToken] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    let timeoutId: NodeJS.Timeout;

    const handleMouseEnter = () => {
        clearTimeout(timeoutId);
        setIsOpen(true);
    };

    const handleMouseLeave = () => {
        timeoutId = setTimeout(() => {
            setIsOpen(false);
            // Reset adding state when closing to avoid UI clutter next time
            if (!isOpen) setIsAdding(false);
        }, 300); // 300ms delay to allow moving mouse to the dropdown
    };

    const handleSaveNew = () => {
        if (!newName || !newContentToken || !newStatsToken) {
            toast.error("Все поля обязательны");
            return;
        }
        const newCabinet: WbCabinet = {
            id: Date.now().toString(),
            name: newName,
            contentApiToken: newContentToken,
            statsApiToken: newStatsToken
        };
        onAddCabinet(newCabinet);
        setIsAdding(false);
        setNewName('');
        setNewContentToken('');
        setNewStatsToken('');
    };

    return (
        <div className="absolute top-4 right-4 z-50">
            <div
                className="relative"
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
            >
                <button className="flex items-center space-x-2 bg-white border border-gray-300 rounded-lg px-4 py-2 hover:bg-gray-50 focus:outline-none shadow-sm transition-colors">
                    <span className="font-medium text-sm text-gray-700">
                        {cabinets.find(c => c.id === currentCabinetId)?.name || "Выберите кабинет"}
                    </span>
                    <svg className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </button>

                {/* Dropdown */}
                {isOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden z-[60]">
                    {/* List */}
                    <div className="max-h-60 overflow-y-auto">
                        {cabinets.map(cab => (
                            <div key={cab.id} className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-0">
                                <span
                                    className={`flex-1 font-medium text-sm ${cab.id === currentCabinetId ? 'text-blue-600' : 'text-gray-700'}`}
                                    onClick={() => onSelectCabinet(cab.id)}
                                >
                                    {cab.name}
                                </span>
                                <button
                                    onClick={(e) => { e.stopPropagation(); if(confirm('Удалить кабинет?')) onDeleteCabinet(cab.id); }}
                                    className="text-gray-400 hover:text-red-500 p-1"
                                    title="Удалить"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
                            </div>
                        ))}
                    </div>

                    {/* Add New Section */}
                    {isAdding ? (
                        <div className="p-4 bg-gray-50 border-t border-gray-200 space-y-3">
                           <input type="text" placeholder="Название кабинета" className="w-full text-sm p-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none" value={newName} onChange={e => setNewName(e.target.value)} />
                           <input type="text" placeholder="Токен Контент (Товары)" className="w-full text-sm p-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none" value={newContentToken} onChange={e => setNewContentToken(e.target.value)} />
                           <input type="text" placeholder="Токен Статистика" className="w-full text-sm p-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none" value={newStatsToken} onChange={e => setNewStatsToken(e.target.value)} />
                           <div className="flex space-x-2">
                               <button onClick={handleSaveNew} className="flex-1 bg-blue-600 text-white text-xs py-2 rounded hover:bg-blue-700 transition">Сохранить</button>
                               <button onClick={() => setIsAdding(false)} className="flex-1 bg-gray-200 text-gray-700 text-xs py-2 rounded hover:bg-gray-300 transition">Отмена</button>
                           </div>
                        </div>
                    ) : (
                        <div className="p-2 border-t border-gray-200 bg-gray-50 text-center">
                            <button onClick={() => setIsAdding(true)} className="text-sm text-blue-600 font-medium hover:text-blue-700 py-1 transition block w-full">
                                + Добавить кабинет
                            </button>
                        </div>
                    )}
                </div>
                )}
            </div>
        </div>
    );
};
