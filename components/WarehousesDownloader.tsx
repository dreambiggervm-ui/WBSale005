import React from 'react';
import { LogViewer } from './LogViewer';
import { ErrorIcon, LoaderIcon, HelpIcon, WarehouseIcon } from './Icons';

interface WarehousesDownloaderProps {
  apiToken: string;
  setApiToken: (token: string) => void;
  isLoading: boolean;
  logs: string[];
  error: string | null;
  handleFetch: () => void;
}

export const WarehousesDownloader: React.FC<WarehousesDownloaderProps> = ({
  apiToken, setApiToken, isLoading, logs, error, handleFetch
}) => {
  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="marketplaceApiToken" className="block text-sm font-medium text-gray-700">Marketplace API Token</label>
        <input id="marketplaceApiToken" type="password" value={apiToken} onChange={(e) => setApiToken(e.target.value)} placeholder="Введите ваш API токен" className="mt-1 w-full bg-white border border-gray-300 rounded-lg px-3 py-2" disabled={isLoading}/>
      </div>
      
      <div className="bg-gray-100/80 border border-gray-200 rounded-xl p-4 flex items-start space-x-3 text-sm">
        <HelpIcon />
        <div><h4 className="font-bold text-gray-800">Загрузка складов</h4><p className="text-gray-600">Будет загружен полный список доступных складов Wildberries.</p></div>
      </div>

      <button onClick={handleFetch} disabled={isLoading || !apiToken} className="w-full flex items-center justify-center bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-4 rounded-lg disabled:opacity-50">
        {isLoading ? <><LoaderIcon /> Загрузка...</> : <><WarehouseIcon /> Загрузить склады</>}
      </button>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-start space-x-3">
          <ErrorIcon />
          <div><p className="font-bold">Ошибка</p><p className="text-sm">{error}</p></div>
        </div>
      )}

      {logs.length > 0 && <LogViewer logs={logs} />}
    </div>
  );
};
