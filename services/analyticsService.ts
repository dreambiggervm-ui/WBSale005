import type { PaidStorageItem, SalesFunnelItem } from '../types';

const BASE_URL = "https://seller-analytics-api.wildberries.ru";
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const fetchApi = async (url: string, token: string, options: RequestInit = {}) => {
    const defaultOptions: RequestInit = {
        method: 'GET',
        headers: { 'Authorization': token, 'Content-Type': 'application/json' },
    };
    const response = await fetch(url, { ...defaultOptions, ...options });

    if (!response.ok) {
        let errorMsg = `HTTP error! Status: ${response.status}`;
        try {
            const errorData = await response.json();
            errorMsg = `API Error: ${errorData?.errors?.join(', ') || response.statusText}`;
        } catch (e) { /* Ignore */ }
        
        if (response.status === 401) throw new Error(`Unauthorized. Ваш API токен недействителен.`);
        if (response.status === 429) throw new Error(`Too Many Requests (429).`);
        throw new Error(errorMsg);
    }
    return response.json();
};

// === Paid Storage ===
export async function fetchPaidStorage(
  token: string, dateFrom: string, dateTo: string, addLog: (m: string) => void
): Promise<PaidStorageItem[]> {
  const TASK_POLL_INTERVAL_MS = 5000;
  
  addLog('1. Создание задачи на формирование отчета...');
  const createTaskUrl = `${BASE_URL}/api/v1/paid_storage?dateFrom=${dateFrom}&dateTo=${dateTo}`;
  const taskResponse = await fetchApi(createTaskUrl, token, { method: 'POST' });
  const taskId = taskResponse?.data?.taskId;
  if (!taskId) throw new Error('Не удалось создать задачу для отчета.');
  addLog(`Задача создана. ID: ${taskId}`);

  addLog('2. Ожидание готовности отчета...');
  const statusUrl = `${BASE_URL}/api/v1/paid_storage/tasks/${taskId}/status`;
  while (true) {
    const statusData = await fetchApi(statusUrl, token);
    if (statusData?.data?.status === 'done') {
      addLog('Отчет готов!');
      break;
    }
    if (statusData?.data?.status === 'error') throw new Error('Ошибка при генерации отчета на стороне WB.');
    addLog('Отчет еще в процессе... Ожидание 5 сек.');
    await delay(TASK_POLL_INTERVAL_MS);
  }

  addLog('3. Скачивание отчета...');
  const downloadUrl = `${BASE_URL}/api/v1/paid_storage/tasks/${taskId}/download`;
  const reportData = await fetchApi(downloadUrl, token);

  return reportData;
}

// === Sales Funnel ===
export async function fetchSalesFunnel(
  token: string, dateFrom: string, dateTo: string,
  onProgress: (p: { current: number; total: number }) => void, addLog: (m: string) => void
): Promise<SalesFunnelItem[]> {
  const RATE_LIMIT_MS = 21000;
  let allItems: SalesFunnelItem[] = [];
  let page = 1;
  let hasMore = true;

  while(hasMore) {
    addLog(`Запрос страницы ${page}...`);
    if(page > 1) {
      addLog(`Пауза ${RATE_LIMIT_MS / 1000} сек...`);
      await delay(RATE_LIMIT_MS);
    }
    
    const body = {
      period: { begin: `${dateFrom} 00:00:00`, end: `${dateTo} 23:59:59` },
      page: page
    };
    
    const response = await fetchApi(`${BASE_URL}/api/v2/nm-report/detail`, token, {
      method: 'POST',
      body: JSON.stringify(body)
    });
    
    const cards = response?.data?.cards || [];
    if (cards.length > 0) {
      const items = cards.map((c: any) => ({
        nmID: c.nmID,
        vendorCode: c.vendorCode,
        brandName: c.brandName,
        ordersCount: c.statistics.selectedPeriod.ordersCount,
        ordersSumRub: c.statistics.selectedPeriod.ordersSumRub,
        addToCartCount: c.statistics.selectedPeriod.addToCartCount,
        openCardCount: c.statistics.selectedPeriod.openCardCount
      }));
      allItems.push(...items);
      onProgress({ current: allItems.length, total: allItems.length });
      addLog(`Получено ${items.length} записей. Всего: ${allItems.length}.`);
    }

    hasMore = response?.data?.isNextPage || false;
    page++;
  }
  return allItems;
}
