import type { ReportDetailItem } from '../types';

const BASE_URL = "https://statistics-api.wildberries.ru";

// Helper to handle rate limiting and API calls
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const fetchApi = async (url: string, token: string) => {
    const response = await fetch(url, {
        method: 'GET',
        headers: { 'Authorization': token },
    });
    
    if (response.status === 204) return null;

    if (!response.ok) {
        let errorMsg = `HTTP error! Status: ${response.status}`;
        try {
            const errorData = await response.json();
            errorMsg = `API Error: ${errorData?.errors?.join(', ') || response.statusText}`;
        } catch (e) { /* Ignore */ }
        
        if (response.status === 400) throw new Error(`Bad Request. ${errorMsg}`);
        if (response.status === 401) throw new Error(`Unauthorized. Ваш API токен недействителен.`);
        if (response.status === 429) throw new Error(`Too Many Requests (429).`);
        throw new Error(errorMsg);
    }
    return response.json();
};

// === Report Detail By Period ===
export async function fetchFullReport(
  token: string, dateFrom: string, dateTo: string,
  onProgress: (p: { current: number; total: number }) => void,
  addLog: (m: string) => void
): Promise<ReportDetailItem[]> {
  let allRecords: ReportDetailItem[] = [];
  let rrdid = 0;
  let hasMore = true;
  let pageCount = 0;
  const RATE_LIMIT_MS = 61000;

  while (hasMore) {
    pageCount++;
    addLog(`Запрос страницы ${pageCount} (rrdid: ${rrdid})...`);
    
    if (pageCount > 1) {
        addLog(`Пауза ${RATE_LIMIT_MS / 1000} сек...`);
        await delay(RATE_LIMIT_MS);
    }

    try {
        const params = new URLSearchParams({ dateFrom, dateTo, limit: "100000", rrdid: String(rrdid) });
        const data = await fetchApi(`${BASE_URL}/api/v5/supplier/reportDetailByPeriod?${params}`, token);
        
        if (data === null || (Array.isArray(data) && data.length === 0)) {
            hasMore = false;
            addLog('Получен пустой ответ, выгрузка завершена.');
        } else {
            allRecords.push(...data);
            rrdid = data[data.length - 1].rrd_id;
            addLog(`Получено ${data.length} записей. Всего: ${allRecords.length}.`);
            onProgress({ current: allRecords.length, total: allRecords.length });
        }
    } catch (e) {
        if (e instanceof Error && e.message.includes('429')) {
             addLog(`Достигнут лимит (429). Ожидание ${RATE_LIMIT_MS / 1000} сек...`);
             await delay(RATE_LIMIT_MS);
             pageCount--;
        } else throw e;
    }
  }
  return allRecords;
}
