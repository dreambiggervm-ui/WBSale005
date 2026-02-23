import React, { useState, useCallback, useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Toaster, toast } from 'react-hot-toast';
import type { FetchedData, WholesalePricesData, WholesalePricePeriod, ReportData, AnalyticsData, AdditionalExpensesData, WbCabinet } from './types';


import { fetchAllCards } from './services/wildberriesService';
import { fetchFullReport } from './services/statisticsService';
import * as db from './services/databaseService';


import { Tabs } from './components/Tabs';
import { ApiModal } from './components/ApiModal';
import { ProductDownloader } from './components/ProductDownloader';
import { ReportDownloader } from './components/ReportDownloader';
import { CabinetSettings } from './components/Settings/CabinetSettings';

const ProductsView = lazy(() => import('./views/ProductsView').then(m => ({ default: m.ProductsView })));
const ReportDetailsView = lazy(() => import('./views/ReportDetailsView').then(m => ({ default: m.ReportDetailsView })));
const AnalyticsView = lazy(() => import('./views/AnalyticsView').then(m => ({ default: m.AnalyticsView })));

type ActiveTab = 'products' | 'report'; 
type ActiveModal = ActiveTab | null;


export default function App() {
  const navigate = useNavigate();
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  
  const [contentApiToken, setContentApiToken] = useState<string>('');
  const [statsApiToken, setStatsApiToken] = useState<string>('');
  const [wholesalePrices, setWholesalePrices] = useState<WholesalePricesData>({});
  const [additionalExpenses, setAdditionalExpenses] = useState<AdditionalExpensesData>({});
  
  const [cabinets, setCabinets] = useState<WbCabinet[]>([]);
  const [currentCabinetId, setCurrentCabinetId] = useState<string>('');

  const [fetchedData, setFetchedData] = useState<FetchedData | null>(null);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  
  
  const [isDbLoaded, setIsDbLoaded] = useState(false);

  
  useEffect(() => {
    const loadAllData = async () => {
        try {
            const [
                loadedPrices,
                loadedExpenses,
                loadedCabinets,
                loadedCurrentCabinetId,
                loadedProducts,
                loadedReport,
                loadedAnalytics
            ] = await Promise.all([
                db.loadWholesalePrices(),
                db.loadAdditionalExpenses(),
                db.loadCabinets(),
                db.loadCurrentCabinetId(),
                db.loadFetchedData(),
                db.loadReportData(),
                db.loadAnalyticsData()
            ]);
            
            setWholesalePrices(loadedPrices || {});
            setAdditionalExpenses(loadedExpenses || {});
            setCabinets(loadedCabinets || []);
            setCurrentCabinetId(loadedCurrentCabinetId || '');
            
            if (loadedProducts) setFetchedData(loadedProducts);
            if (loadedReport) setReportData(loadedReport);
            if (loadedAnalytics) setAnalyticsData(loadedAnalytics);

            console.log("All data loaded from local server.");
        } catch (e) {
            console.error("Failed to load data from server:", e);
            toast.error("Ошибка загрузки данных с локального сервера. Убедитесь, что сервер запущен.");
        } finally {
            setIsDbLoaded(true);
        }
    };
    loadAllData();
  }, []);

  
  useEffect(() => { if (isDbLoaded) db.saveWholesalePrices(wholesalePrices); }, [wholesalePrices, isDbLoaded]);
  useEffect(() => { if (isDbLoaded) db.saveAdditionalExpenses(additionalExpenses); }, [additionalExpenses, isDbLoaded]);
  useEffect(() => { if (isDbLoaded) db.saveCabinets(cabinets); }, [cabinets, isDbLoaded]);
  useEffect(() => { if (isDbLoaded) db.saveCurrentCabinetId(currentCabinetId); }, [currentCabinetId, isDbLoaded]);
  
  
  useEffect(() => {
      
      if (isDbLoaded && (fetchedData !== null)) db.saveFetchedData(fetchedData);
  }, [fetchedData, isDbLoaded]);

  useEffect(() => {
      if (isDbLoaded && (reportData !== null)) db.saveReportData(reportData);
  }, [reportData, isDbLoaded]);

  useEffect(() => {
      if (isDbLoaded && (analyticsData !== null)) db.saveAnalyticsData(analyticsData);
  }, [analyticsData, isDbLoaded]);


  
  useEffect(() => {
      if (!isDbLoaded) return;
      if (currentCabinetId && cabinets.length > 0) {
          const cabinet = cabinets.find(c => c.id === currentCabinetId);
          if (cabinet) {
              setContentApiToken(cabinet.contentApiToken);
              setStatsApiToken(cabinet.statsApiToken);
          }
      } else if (cabinets.length === 0) {
          setContentApiToken('');
          setStatsApiToken('');
      }
  }, [currentCabinetId, cabinets, isDbLoaded]); 

  const handleAddCabinet = (cabinet: WbCabinet) => {
    setCabinets(prev => [...prev, cabinet]);
    if (cabinets.length === 0 || !currentCabinetId) {
        setCurrentCabinetId(cabinet.id);
    }
    toast.success('Кабинет добавлен');
  };

  const handleDeleteCabinet = (id: string) => {
      setCabinets(prev => prev.filter(c => c.id !== id));
      if (currentCabinetId === id) {
          
          setCabinets(prev => {
              if (prev.length > 0) {
                  setCurrentCabinetId(prev[0].id);
              } else {
                  setCurrentCabinetId('');
                  setContentApiToken('');
                  setStatsApiToken('');
              }
              return prev;
          });
      }
      toast.success('Кабинет удален');
  };

  const handleSelectCabinet = (id: string) => {
      setCurrentCabinetId(id);
      toast.success('Кабинет переключен');
  };
  
  
  const [isProductLoading, setIsProductLoading] = useState<boolean>(false);
  const [productProgress, setProductProgress] = useState({ current: 0, total: 0 });
  const [productLogs, setProductLogs] = useState<string[]>([]);
  const [productError, setProductError] = useState<string | null>(null);
  
  const [productsSearchTerm, setProductsSearchTerm] = useState('');
  
  const [isReportLoading, setIsReportLoading] = useState<boolean>(false);
  const [reportProgress, setReportProgress] = useState({ current: 0, total: 0 });
  const [reportLogs, setReportLogs] = useState<string[]>([]);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportDateFrom, setReportDateFrom] = useState(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [reportDateTo, setReportDateTo] = useState(new Date().toISOString().split('T')[0]);


  
  const addLog = useCallback((setter: React.Dispatch<React.SetStateAction<string[]>>, message: string) => {
    const timestamp = new Date().toLocaleTimeString('ru-RU');
    setter(prev => [...prev, `[${timestamp}] ${message}`]);
  }, []);

  
  const createFetchHandler = <T, P extends any[]>(
    fetchFunction: (...args: P) => Promise<T>,
    stateSetters: {
      setLoading: React.Dispatch<React.SetStateAction<boolean>>;
      setError: React.Dispatch<React.SetStateAction<string | null>>;
      setLogs: React.Dispatch<React.SetStateAction<string[]>>;
      setProgress?: React.Dispatch<React.SetStateAction<{ current: number; total: number }>>;
      setData: React.Dispatch<React.SetStateAction<any>>;
    },
    buildData: (result: T) => any,
    logPrefix: string
  ) => async (...args: P) => {
    const { setLoading, setError, setLogs, setProgress, setData } = stateSetters;
    setLoading(true);
    setError(null);
    setLogs([]);
    setProgress?.({ current: 0, total: 0 });
    const log = (msg: string) => addLog(setLogs, msg);
    log(`Запуск: ${logPrefix}...`);
    try {
      const result = await fetchFunction(...args);
      const data = buildData(result);
      setData(data);
      log(`Успешно: ${logPrefix} загружен(о). Найдено ${(result as any[]).length} записей.`);
      toast.success(`${logPrefix}: успешно загружено!`);
    } catch (e) {
      let msg = e instanceof Error ? e.message : 'Произошла неизвестная ошибка.';
      if (msg.toLowerCase().includes('failed to fetch')) {
        msg = 'Не удалось выполнить запрос. Проверьте ваше интернет-соединение или попробуйте позже, возможно, API Wildberries временно недоступен.';
      }
      setError(msg);
      log(`Ошибка: ${msg}`);
      toast.error(`Ошибка при загрузке: ${logPrefix}`);
    } finally {
      setLoading(false);
    }
  };
  
  
  const handleWholesalePriceChange = useCallback((sizeIdentifier: string, periods: WholesalePricePeriod[]) => {
    setWholesalePrices(prev => {
        const newPrices = { ...prev };
        if (periods.length === 0) {
            delete newPrices[sizeIdentifier];
        } else {
            newPrices[sizeIdentifier] = periods;
        }
        return newPrices;
    });
  }, [setWholesalePrices]);

  const handleBulkWholesalePriceChange = useCallback((newPricesData: WholesalePricesData) => {
    setWholesalePrices(prev => {
        const updated = { ...prev };
        Object.entries(newPricesData).forEach(([id, periods]) => {
            if (updated[id]) {
                updated[id] = [...updated[id], ...periods].sort((a, b) => b.startDate.localeCompare(a.startDate));
            } else {
                updated[id] = periods;
            }
        });
        return updated;
    });
    toast.success('Оптовые цены обновлены');
  }, [setWholesalePrices]);

  const handleEditProductPrice = useCallback((identifier: string) => {
    setProductsSearchTerm(identifier);
    navigate('/products');
  }, [navigate]);

  const handleUpdateAdditionalExpense = useCallback((monthKey: string, value: number) => {
      setAdditionalExpenses(prev => ({ ...prev, [monthKey]: value }));
  }, [setAdditionalExpenses]);

  const handleFetchProducts = createFetchHandler(
    fetchAllCards,
    { setLoading: setIsProductLoading, setError: setProductError, setLogs: setProductLogs, setProgress: setProductProgress, setData: setFetchedData },
    (result) => ({ total_cards: result.length, cards: result, timestamp: new Date().toISOString() }),
    "Загрузка товаров"
  );
  
  const handleFetchReport = createFetchHandler(
    fetchFullReport,
    { setLoading: setIsReportLoading, setError: setReportError, setLogs: setReportLogs, setProgress: setReportProgress, setData: setReportData },
    (result) => ({ metadata: { date_from: reportDateFrom, date_to: reportDateTo, total_records: result.length, generated_at: new Date().toISOString() }, report_data: result }),
    "Загрузка детализации"
  );

  const handleRefreshProducts = useCallback(() => {
    if (!contentApiToken) {
        toast.error("API токен контента не найден. Проверьте настройки кабинета.");
        return;
    }
    handleFetchProducts(contentApiToken, setProductProgress, (msg) => addLog(setProductLogs, msg));
  }, [contentApiToken, handleFetchProducts]);

   const handleRequestReport = useCallback(() => {
    if (!statsApiToken) {
        toast.error("API токен статистики не найден. Проверьте настройки кабинета.");
        return;
    }
    setActiveModal('report');
  }, [statsApiToken]);


  const handleCloseModal = () => setActiveModal(null);

  
  return (
    <div className="min-h-screen bg-gray-100 text-gray-800 flex flex-col items-center justify-center p-4">
      <Toaster position="top-right" />
      
      {/* Cabinet Switcher */}
      <CabinetSettings 
          cabinets={cabinets} 
          currentCabinetId={currentCabinetId} 
          onAddCabinet={handleAddCabinet} 
          onDeleteCabinet={handleDeleteCabinet}
          onSelectCabinet={handleSelectCabinet}
      />

      <div className="w-full max-w-7xl h-[calc(100vh-2rem)] mx-auto bg-white rounded-3xl border border-gray-200 shadow-2xl flex flex-col overflow-hidden">
        <header className="text-center p-6 sm:p-8 border-b border-gray-200 flex-shrink-0 relative">
          <h1 className="text-3xl font-bold text-gray-900">Wildberries API Manager</h1>
          <p className="text-gray-500 mt-1">
             {cabinets.length > 0 && currentCabinetId 
                ? `Кабинет: ${cabinets.find(c => c.id === currentCabinetId)?.name}` 
                : 'Создайте кабинет для начала работы'}
          </p>
        </header>
        
        <Tabs />

        <main className="flex-grow p-4 sm:p-6 overflow-y-auto bg-gray-50/50">
          {!isDbLoaded ? (
              <div className="flex h-full items-center justify-center">
                  <div className="text-gray-500 font-medium">Загрузка данных с сервера...</div>
              </div>
          ) : (
            <Suspense fallback={
              <div className="flex h-full items-center justify-center">
                <div className="text-gray-500 font-medium">Загрузка интерфейса...</div>
              </div>
            }>
                <Routes>
                    <Route 
                        path="/products" 
                        element={
                            <ProductsView
                                cards={fetchedData?.cards || []}
                                wholesalePrices={wholesalePrices}
                                onWholesalePriceChange={handleWholesalePriceChange}
                                onBulkWholesalePriceChange={handleBulkWholesalePriceChange}
                                onOpenApiModal={() => {/* Deprecated, using direct actions */}}
                                onRefresh={handleRefreshProducts}
                                isLoading={isProductLoading}
                                searchTerm={productsSearchTerm}
                                setSearchTerm={setProductsSearchTerm}
                            />
                        } 
                    />
                    <Route 
                        path="/report" 
                        element={
                            <ReportDetailsView 
                                reportData={reportData} 
                                onOpenApiModal={handleRequestReport} 
                            />
                        } 
                    />
                    <Route 
                        path="/analytics" 
                        element={
                            <AnalyticsView
                                reportData={reportData}
                                savedAnalytics={analyticsData}
                                onSaveAnalytics={setAnalyticsData}
                                onSwitchToReportTab={() => navigate('/report')}
                                wholesalePrices={wholesalePrices}
                                onEditProductPrice={handleEditProductPrice}
                                additionalExpenses={additionalExpenses}
                                onUpdateAdditionalExpense={handleUpdateAdditionalExpense}
                            />
                        } 
                    />
                    {/* Removed Users Route */}
                    <Route path="*" element={<Navigate to="/products" replace />} />
                </Routes>
            </Suspense>
          )}
        </main>
      </div>

      {/* Modals */}
      <ApiModal isOpen={activeModal === 'products'} onClose={handleCloseModal} title="Загрузчик товаров">
         {/* This modal might be redundant if we just iterate on click. 
             If we want to keep it as a progress monitor, we can reuse it 
             or separate the view logic. 
             For "Update" button simplicity, we might not need a Modal for Input anymore, 
             just for Progress. 
         */}
         <ProductDownloader apiToken={contentApiToken} setApiToken={() => {}} isLoading={isProductLoading} progress={productProgress} logs={productLogs} error={productError} fetchedData={fetchedData} handleFetch={() => {}} handleDownload={() => {}} />
      </ApiModal>
      <ApiModal isOpen={activeModal === 'report'} onClose={handleCloseModal} title="Загрузка отчета">
        <ReportDownloader apiToken={statsApiToken} setApiToken={() => {}} isLoading={isReportLoading} progress={reportProgress} logs={reportLogs} error={reportError} reportData={reportData} handleFetch={() => handleFetchReport(statsApiToken, reportDateFrom, reportDateTo, setReportProgress, (msg) => addLog(setReportLogs, msg))} handleDownload={() => {}} dateFrom={reportDateFrom} setDateFrom={setReportDateFrom} dateTo={reportDateTo} setDateTo={setReportDateTo} />
      </ApiModal>
    </div>
  );
}
