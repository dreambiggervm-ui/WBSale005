import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { ProductIcon, ReportIcon, AnalyticsIcon } from './Icons';

export const Tabs: React.FC = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  // ДОБАВИЛИ 4-Ю ВКЛАДКУ СЮДА:
  const tabs = [
    { id: 'products', name: 'Товары', path: '/products', icon: <ProductIcon /> },
    { id: 'report', name: 'Детализация', path: '/report', icon: <ReportIcon /> },
    { id: 'analytics', name: 'Аналитика', path: '/analytics', icon: <AnalyticsIcon /> },
    { id: 'product-analytics', name: 'Товарная аналитика', path: '/product-analytics', icon: <AnalyticsIcon /> },
  ];
  
  const isActive = (path: string) => {
    if (path === '/products' && currentPath === '/') return true;
    return currentPath.startsWith(path);
  };

  return (
    <div className="px-6 sm:px-8 border-b border-gray-200 flex-shrink-0">
      <nav className="-mb-px flex space-x-6 overflow-x-auto" aria-label="Tabs">
        {tabs.map((tab) => (
          <Link
            key={tab.id}
            to={tab.path}
            className={`
              ${
                isActive(tab.path)
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }
              flex items-center space-x-2 whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors duration-200 focus:outline-none
            `}
          >
            {tab.icon}
            <span>{tab.name}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
};