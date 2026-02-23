import type { FetchedData, WholesalePricesData, ReportData, AnalyticsData, AdditionalExpensesData, WbCabinet } from '../types';


const API_URL = 'http://localhost:3001/api/data';


const apiGet = async <T>(key: string, defaultValue: T): Promise<T> => {
    try {
        const response = await fetch(`${API_URL}/${key}`);
        if (!response.ok) {
            
            return defaultValue;
        }
        const data = await response.json();
        return data === null ? defaultValue : data;
    } catch (error) {
        console.error(`Failed to load ${key} from API`, error);
        return defaultValue;
    }
};

const apiPost = async <T>(key: string, data: T | null): Promise<void> => {
    try {
        if (data === null) {
            await fetch(`${API_URL}/${key}`, { method: 'DELETE' });
        } else {
            await fetch(`${API_URL}/${key}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        }
    } catch (error) {
        console.error(`Failed to save ${key} to API`, error);
    }
};


const WHOLESALE_PRICES_KEY = 'wb_wholesale_prices';
const ADDITIONAL_EXPENSES_KEY = 'wb_additional_expenses';
const CABINETS_KEY = 'wb_cabinets';
const CURRENT_CABINET_ID_KEY = 'wb_current_cabinet_id';


const STORE_FETCHED_DATA = 'fetchedData';
const STORE_REPORT = 'reportData';
const STORE_ANALYTICS = 'analyticsData';


export const saveWholesalePrices = async (prices: WholesalePricesData) => await apiPost(WHOLESALE_PRICES_KEY, prices);
export const loadWholesalePrices = () => apiGet<WholesalePricesData>(WHOLESALE_PRICES_KEY, {});

export const saveAdditionalExpenses = async (expenses: AdditionalExpensesData) => await apiPost(ADDITIONAL_EXPENSES_KEY, expenses);
export const loadAdditionalExpenses = () => apiGet<AdditionalExpensesData>(ADDITIONAL_EXPENSES_KEY, {});


export const saveCabinets = async (cabinets: WbCabinet[]) => await apiPost(CABINETS_KEY, cabinets);
export const loadCabinets = () => apiGet<WbCabinet[]>(CABINETS_KEY, []);

export const saveCurrentCabinetId = async (id: string) => await apiPost(CURRENT_CABINET_ID_KEY, id);
export const loadCurrentCabinetId = () => apiGet<string>(CURRENT_CABINET_ID_KEY, '');


export const saveFetchedData = async (data: FetchedData | null) => await apiPost(STORE_FETCHED_DATA, data);
export const loadFetchedData = async (): Promise<FetchedData | null> => apiGet<FetchedData | null>(STORE_FETCHED_DATA, null);

export const saveReportData = async (data: ReportData | null) => await apiPost(STORE_REPORT, data);
export const loadReportData = async (): Promise<ReportData | null> => apiGet<ReportData | null>(STORE_REPORT, null);

export const saveAnalyticsData = async (data: AnalyticsData | null) => await apiPost(STORE_ANALYTICS, data);
export const loadAnalyticsData = async (): Promise<AnalyticsData | null> => apiGet<AnalyticsData | null>(STORE_ANALYTICS, null);
