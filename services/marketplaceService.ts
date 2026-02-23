import type { Warehouse } from '../types';

const API_URL = "https://marketplace-api.wildberries.ru/api/v3/warehouses";

const fetchApi = async (url: string, token: string) => {
    const response = await fetch(url, {
        method: 'GET',
        headers: { 'Authorization': token },
    });

    if (!response.ok) {
        let errorMsg = `HTTP error! Status: ${response.status}`;
        try {
            const errorData = await response.json();
            errorMsg = `API Error: ${errorData?.message || response.statusText}`;
        } catch (e) { /* Ignore */ }
        
        if (response.status === 401) throw new Error(`Unauthorized. Ваш API токен недействителен.`);
        if (response.status === 403) throw new Error(`Forbidden. Недостаточно прав у токена.`);
        throw new Error(errorMsg);
    }
    return response.json();
};

export async function fetchWarehouses(
  token: string,
  addLog: (message: string) => void
): Promise<Warehouse[]> {
  addLog('Запрос списка складов...');
  
  const data = await fetchApi(API_URL, token);

  if (!Array.isArray(data)) {
    throw new Error('Получен неверный формат данных о складах.');
  }
  
  addLog(`Найдено складов: ${data.length}`);
  return data;
}
