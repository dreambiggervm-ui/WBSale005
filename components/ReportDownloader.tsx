import React from 'react';
import type { ReportData } from '../types';
import { ProgressBar } from './ProgressBar';
import { LogViewer } from './LogViewer';
import { DownloadIcon, ErrorIcon, InfoIcon, LoaderIcon, HelpIcon, ReportIcon } from './Icons';

interface ReportDownloaderProps {
  apiToken: string; // Keeps prop to match App.tsx, can be used for disabled check
  setApiToken: (token: string) => void;
  isLoading: boolean;
  progress: { current: number; total: number };
  logs: string[];
  error: string | null;
  reportData: ReportData | null;
  handleFetch: () => void;
  handleDownload: () => void;
  dateFrom: string;
  setDateFrom: (date: string) => void;
  dateTo: string;
  setDateTo: (date: string) => void;
}

export const ReportDownloader: React.FC<ReportDownloaderProps> = ({
  apiToken,
  isLoading,
  progress,
  logs,
  error,
  reportData,
  handleFetch,
  handleDownload,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
}) => {
  return (
    <div className="space-y-6">
       <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
             <div>
                 <label className="block text-sm font-medium text-gray-700">Дата начала:</label>
                 <input
                     type="date"
                     value={dateFrom}
                     onChange={(e) => setDateFrom(e.target.value)}
                     className="mt-1 w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                 />
             </div>
             <div>
                 <label className="block text-sm font-medium text-gray-700">Дата окончания:</label>
                 <input
                     type="date"
                     value={dateTo}
                     onChange={(e) => setDateTo(e.target.value)}
                     className="mt-1 w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                 />
             </div>
        </div>
      </div>
      
      <div className="bg-gray-100/80 border border-gray-200 rounded-xl p-4 flex items-start space-x-3 text-sm">
        <HelpIcon />
        <div>
          <h4 className="font-bold text-gray-800 mb-1">Как работает загрузчик отчетов</h4>
          <ul className="list-disc list-inside text-gray-600 space-y-1">
            <li>Загрузка идет страницами по 100,000 записей.</li>
            <li>API статистики имеет **строгий лимит**: 1 запрос в минуту. Пауза соблюдается автоматически.</li>
            <li>Процесс может занять много времени для больших периодов.</li>
          </ul>
        </div>
      </div>

      <button
        onClick={handleFetch}
        disabled={isLoading || !apiToken}
        className="w-full flex items-center justify-center bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white focus:ring-blue-500"
      >
        {isLoading ? <><LoaderIcon /> Загрузка отчета...</> : <><ReportIcon /> Загрузить отчет</>}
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

      {reportData && !isLoading && !error && (
        <div className="space-y-4">
           <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-start space-x-3">
             <InfoIcon />
             <div>
               <p className="font-bold">Последняя загрузка прошла успешно</p>
               <p className="text-sm">Найдено {reportData.metadata.total_records} записей. Вы можете скачать файл.</p>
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
