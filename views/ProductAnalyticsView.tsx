import React from 'react';
import { ProductAnalyticsDashboard } from '../components/ProductAnalyticsDashboard';
import type { AnalyticsData, WholesalePricesData } from '../types';

interface ProductAnalyticsViewProps {
    analyticsData: AnalyticsData | null;
    wholesalePrices: WholesalePricesData;
}

export const ProductAnalyticsView: React.FC<ProductAnalyticsViewProps> = ({ analyticsData, wholesalePrices }) => {
    // Если еще не загружали отчеты, показываем заглушку
    if (!analyticsData || analyticsData.items.length === 0) {
        return (
            <div className="flex-grow flex flex-col items-center justify-center text-center text-gray-500 h-full space-y-4">
                <div className="bg-gray-100 p-4 rounded-full text-4xl">📈</div>
                <h2 className="text-2xl font-semibold text-gray-600">Нет данных для анализа</h2>
                <p className="max-w-md">Сначала перейдите в "Аналитика" и нажмите "Запустить анализ", чтобы данные рассчитались.</p>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col space-y-4">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex-shrink-0">
                <h2 className="text-lg font-bold text-gray-800">Потоварная аналитика</h2>
                <p className="text-sm text-gray-500">Сравнивайте продажи и прибыль конкретных артикулов за период</p>
            </div>
            <div className="flex-grow">
                {/* Вызываем наш график, который мы сделали на Шаге 1 */}
                <ProductAnalyticsDashboard 
                    items={analyticsData.items} 
                    wholesalePrices={wholesalePrices} 
                />
            </div>
        </div>
    );
};