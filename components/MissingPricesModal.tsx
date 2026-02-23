
import React from 'react';
import { CloseIcon, AlertIcon } from './Icons';

interface MissingItem {
    nm_id: number;
    sa_name: string;
    ts_name: string;
}

interface MissingPricesModalProps {
    isOpen: boolean;
    onClose: () => void;
    missingItems: MissingItem[];
    onFix: (item: MissingItem) => void;
}

export const MissingPricesModal: React.FC<MissingPricesModalProps> = ({ isOpen, onClose, missingItems, onFix }) => {
    if (!isOpen) return null;

    return (
        <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-lg bg-white/95 backdrop-blur-xl border border-gray-200 rounded-2xl shadow-2xl flex flex-col max-h-[80vh] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <header className="flex items-center justify-between p-5 border-b border-gray-100 flex-shrink-0 bg-white">
                    <div className="flex items-center gap-2 text-red-600">
                        <AlertIcon />
                        <h2 className="text-lg font-bold text-gray-900">Не указана себестоимость</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 transition-colors"
                    >
                        <CloseIcon />
                    </button>
                </header>
                
                {/* Content */}
                <div className="flex-grow overflow-y-auto p-0">
                    {missingItems.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">
                            Все цены успешно заполнены! 🎉
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            <div className="bg-orange-50 p-4 text-xs text-orange-800 border-b border-orange-100">
                                Внимание! Для корректного расчета прибыли необходимо указать закупочную цену для следующих товаров:
                            </div>
                            {missingItems.map((item, idx) => (
                                <div key={idx} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
                                    <div className="overflow-hidden mr-4">
                                        <div className="font-bold text-gray-800 truncate text-sm" title={item.sa_name}>{item.sa_name}</div>
                                        <div className="text-xs text-gray-500 flex gap-2">
                                            <span className="font-mono">NM: {item.nm_id}</span>
                                            <span>•</span>
                                            <span>Размер: {item.ts_name}</span>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => onFix(item)}
                                        className="flex-shrink-0 px-3 py-1.5 bg-white border border-gray-200 shadow-sm text-xs font-semibold text-blue-600 rounded-lg hover:bg-blue-50 hover:border-blue-200 transition-all"
                                    >
                                        Задать цену
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-4 border-t border-gray-100 bg-gray-50 text-center text-xs text-gray-400">
                    Всего товаров без цены: {missingItems.length}
                </div>
            </div>
        </div>
    );
};
