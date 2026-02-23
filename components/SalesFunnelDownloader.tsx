import React from 'react';
import { ProgressBar } from './ProgressBar';
import { LogViewer } from './LogViewer';
import { ErrorIcon, LoaderIcon, HelpIcon, FunnelIcon } from './Icons';

interface SalesFunnelDownloaderProps {
  apiToken: string;
  setApiToken: (token: string) => void;
  isLoading: boolean;
  progress: { current: number; total: number };
  logs: string[];
  error: string | null;
  handleFetch: () => void;
  dateFrom: string;
  setDateFrom: (date: string) => void;
  dateTo: string;
  setDateTo: (date: string) => void;
}

export const SalesFunnelDownloader: React.FC<SalesFunnelDownloaderProps> = ({
  apiToken, setApiToken, isLoading, progress, logs, error, handleFetch, dateFrom, setDateFrom, dateTo, setDateTo
}) => {
  return (
    <div className="space-y-6">
       <div className="space-y-4">
        <div>
          <label htmlFor="analyticsApiTokenSF" className="block text-sm font-medium text-gray-700">Analytics API Token</label>
          <input id="analyticsApiTokenSF" type="password" value={apiToken} onChange={(e) => setApiToken(e.target.value)} placeholder="Введите ваш API токен аналитики" className="mt-1 w-full bg-white border border-gray-300 rounded-lg px-3 py-2" disabled={isLoading}/>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="dateFromSF" className="block text-sm font-medium text-gray-700">Дата начала</label>
            <input id="dateFromSF" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} disabled={isLoading} className="mt-1 w-full bg-white border border-gray-300 rounded-lg px-3 py-2"/>
          </div>
          <div>
            <label htmlFor="dateToSF" className="block text-sm font-medium text-gray-700">Дата окончания</label>
            <input id="dateToSF" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} disabled={isLoading} className="mt-1 w-full bg-white border border-gray-300 rounded-lg px-3 py-2"/>
          </div>
        </div>
      </div>
      
      <div className="bg-gray-100/80 border border-gray-200 rounded-xl p-4 flex items-start space-x-3 text-sm">
        <HelpIcon />
        <div>
          <h4 className="font-bold text-gray-800 mb-1">Как работает отчет</h4>
          <ul className="list-disc list-inside text-gray-600 space-y-1">
            <li>API аналитики имеет лимит: 1 запрос в 21 секунду.</li>
            <li>Загрузка может занять время.</li>
          </ul>
        </div>
      </div>

      <button onClick={handleFetch} disabled={isLoading || !apiToken} className="w-full flex items-center justify-center bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-4 rounded-lg disabled:opacity-50">
        {isLoading ? <><LoaderIcon /> Загрузка...</> : <><FunnelIcon /> Загрузить воронку</>}
      </button>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-start space-x-3">
          <ErrorIcon />
          <div><p className="font-bold">Ошибка</p><p className="text-sm">{error}</p></div>
        </div>
      )}

      {isLoading && <ProgressBar current={progress.current} total={progress.total} />}
      {logs.length > 0 && <LogViewer logs={logs} />}
    </div>
  );
};
