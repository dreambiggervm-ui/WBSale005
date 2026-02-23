import React from 'react';
import { ProgressBar } from './ProgressBar';
import { LogViewer } from './LogViewer';
import { ErrorIcon, InfoIcon, LoaderIcon, HelpIcon, OrdersIcon } from './Icons';

interface OrdersDownloaderProps {
  apiToken: string;
  setApiToken: (token: string) => void;
  isLoading: boolean;
  progress: { current: number; total: number };
  logs: string[];
  error: string | null;
  handleFetch: () => void;
  dateFrom: string;
  setDateFrom: (date: string) => void;
}

export const OrdersDownloader: React.FC<OrdersDownloaderProps> = ({
  apiToken, setApiToken, isLoading, progress, logs, error, handleFetch, dateFrom, setDateFrom
}) => {
  return (
    <div className="space-y-6">
       <div className="space-y-4">
        <div>
          <label htmlFor="statsApiTokenOrders" className="block text-sm font-medium text-gray-700">Statistics API Token</label>
          <input id="statsApiTokenOrders" type="password" value={apiToken} onChange={(e) => setApiToken(e.target.value)} placeholder="Введите ваш API токен статистики" className="mt-1 w-full bg-white border border-gray-300 rounded-lg px-3 py-2" disabled={isLoading}/>
        </div>
        <div>
          <label htmlFor="dateFromOrders" className="block text-sm font-medium text-gray-700">Загрузить заказы с даты:</label>
          <input id="dateFromOrders" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} disabled={isLoading} className="mt-1 w-full bg-white border border-gray-300 rounded-lg px-3 py-2"/>
        </div>
      </div>
      
      <div className="bg-gray-100/80 border border-gray-200 rounded-xl p-4 flex items-start space-x-3 text-sm">
        <HelpIcon />
        <div>
          <h4 className="font-bold text-gray-800 mb-1">Как работает загрузчик заказов</h4>
          <ul className="list-disc list-inside text-gray-600 space-y-1">
            <li>API статистики имеет **строгий лимит**: 1 запрос в 61 секунду.</li>
            <li>Загрузка может занять очень много времени.</li>
          </ul>
        </div>
      </div>

      <button onClick={handleFetch} disabled={isLoading || !apiToken} className="w-full flex items-center justify-center bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-4 rounded-lg disabled:opacity-50">
        {isLoading ? <><LoaderIcon /> Загрузка...</> : <><OrdersIcon /> Загрузить заказы</>}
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
