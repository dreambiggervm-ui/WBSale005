import React from 'react';
import type { FetchedData } from '../types';
import { ProgressBar } from './ProgressBar';
import { LogViewer } from './LogViewer';
import { DownloadIcon, ErrorIcon, InfoIcon, LoaderIcon, HelpIcon } from './Icons';

interface ProductDownloaderProps {
  apiToken: string;
  setApiToken: (token: string) => void;
  isLoading: boolean;
  progress: { current: number; total: number };
  logs: string[];
  error: string | null;
  fetchedData: FetchedData | null;
  handleFetch: () => void;
  handleDownload: () => void;
}

export const ProductDownloader: React.FC<ProductDownloaderProps> = ({
  apiToken,
  isLoading,
  progress,
  logs,
  error,
  fetchedData,
  handleFetch,
  handleDownload,
}) => {
  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200 space-y-6">
      <h3 className="text-lg font-bold text-gray-800">Загрузчик товаров</h3>

      {/* Input removed, token managed centrally */}

      <div className="bg-gray-100/80 border border-gray-200 rounded-xl p-4 flex items-start space-x-3 text-sm">
        <HelpIcon />
        <div>
          <h4 className="font-bold text-gray-800 mb-1">Как это работает?</h4>
          <ul className="list-disc list-inside text-gray-600 space-y-1">
            <li>Приложение запрашивает товары страницами по 100 штук.</li>
            <li>Соблюдается пауза в 600мс, чтобы не превышать лимиты API.</li>
          </ul>
        </div>
      </div>

      <button
        onClick={handleFetch}
        disabled={isLoading || !apiToken}
        className="w-full flex items-center justify-center bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white focus:ring-blue-500"
      >
        {isLoading ? <><LoaderIcon /> Загрузка...</> : 'Загрузить все товары'}
      </button>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-start space-x-3">
          <ErrorIcon />
          <div>
            <p className="font-bold">Ошибка</p>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      )}

      {isLoading && <ProgressBar current={progress.current} total={progress.total} />}

      {logs.length > 0 && <LogViewer logs={logs} />}

      {fetchedData && !isLoading && !error && (
        <div className="space-y-4">
           <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-start space-x-3">
             <InfoIcon />
             <div>
               <p className="font-bold">Загрузка прошла успешно</p>
               <p className="text-sm">Найдено {fetchedData.total_cards} карточек.</p>
             </div>
           </div>
          <button
            onClick={handleDownload}
            className="w-full flex items-center justify-center bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white focus:ring-green-500"
          >
            <DownloadIcon />
            Скачать JSON
          </button>
        </div>
      )}
    </div>
  );
};
