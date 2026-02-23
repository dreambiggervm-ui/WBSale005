
import React, { useState, useMemo } from 'react';
import type { ReportData, ReportDetailItem } from '../types';
import { ApiKeyIcon, FilterIcon, SortIcon } from '../components/Icons';

interface ReportDetailsViewProps {
  reportData: ReportData | null;
  onOpenApiModal: () => void;
}

const ITEMS_PER_LOAD = 50;

const KEY_TRANSLATIONS: Record<string, string> = {
  realizationreport_id: "ID отчета реализации",
  date_from: "Дата начала периода",
  date_to: "Дата окончания периода",
  create_dt: "Дата формирования",
  currency_name: "Валюта",
  suppliercontract_code: "Договор",
  rrd_id: "Номер строки",
  gi_id: "Номер поставки",
  dlv_prc: "Согласованный тариф доставки",
  fix_tariff_date_from: "Дата начала действия тарифа",
  fix_tariff_date_to: "Дата окончания действия тарифа",
  subject_name: "Предмет",
  nm_id: "Артикул WB",
  brand_name: "Бренд",
  sa_name: "Артикул продавца",
  ts_name: "Размер",
  barcode: "Баркод",
  doc_type_name: "Тип документа",
  quantity: "Количество",
  retail_price: "Цена розничная",
  retail_amount: "Сумма продаж",
  sale_percent: "Согласованная скидка",
  commission_percent: "Процент комиссии",
  office_name: "Склад",
  supplier_oper_name: "Обоснование для оплаты",
  order_dt: "Дата заказа",
  sale_dt: "Дата продажи",
  rr_dt: "Дата операции",
  shk_id: "Штрих-код",
  retail_price_withdisc_rub: "Цена розничная с учетом согласованной скидки",
  delivery_amount: "Количество доставок",
  return_amount: "Количество возвратов",
  delivery_rub: "Стоимость логистики",
  gi_box_type_name: "Тип коробов",
  product_discount_for_report: "Согласованный продуктовый дисконт",
  supplier_promo: "Промокод",
  ppvz_spp_prc: "Скидка постоянного покупателя (СПП)",
  ppvz_kvw_prc_base: "Размер кВВ без НДС, % базовый",
  ppvz_kvw_prc: "Итоговый кВВ без НДС, %",
  sup_rating_prc_up: "Надбавка за рейтинг, %",
  is_kgvp_v2: "Признак крупногабаритного товара",
  ppvz_sales_commission: "Вознаграждение с продаж до вычета НДС",
  ppvz_for_pay: "К перечислению продавцу за реализованный товар",
  ppvz_reward: "Возмещение за выдачу и возврат товаров на ПВЗ",
  acquiring_fee: "Возмещение издержек по эквайрингу",
  acquiring_percent: "Процент эквайринга",
  payment_processing: "Наименование банка-эквайера",
  acquiring_bank: "Банк-эквайер",
  ppvz_vw: "Вознаграждение WB без НДС",
  ppvz_vw_nds: "НДС с вознаграждения WB",
  ppvz_office_name: "Наименование офиса доставки",
  ppvz_office_id: "Номер офиса",
  ppvz_supplier_id: "Номер партнера",
  ppvz_supplier_name: "Партнер",
  ppvz_inn: "ИНН партнера",
  declaration_number: "Номер таможенной декларации",
  bonus_type_name: "Обоснование штрафов и доплат",
  sticker_id: "Анаリティческий код",
  site_country: "Страна продажи",
  srv_dbs: "Cервис DBS",
  penalty: "Штрафы",
  additional_payment: "Доплаты",
  rebill_logistic_cost: "Сумма сторнирования",
  rebill_logistic_org: "Организация-исполнитель логистики",
  storage_fee: "Стоимость хранения",
  deduction: "Удержания",
  acceptance: "Платная приемка",
  assembly_id: "Номер сборки",
  kiz: "Код маркировки",
  srid: "Уникальный идентификатор заказа",
  report_type: "Тип отчета",
  is_legal_entity: "Признак юридического лица",
  trbx_id: "Номер заказа",
  installment_cofinancing_amount: "Софинансирование рассрочки",
  wibes_wb_discount_percent: "Скидка по программе лояльности",
  cashback_amount: "Кешбэк",
  cashback_discount: "Скидка за счет кешбэка",
  cashback_commission_change: "Изменение комиссии за счет кешбэка",
  order_uid: "Уникальный идентификатор заказа (UID)",
};


const ReportListItem: React.FC<{ item: ReportDetailItem }> = ({ item }) => {
    const [isExpanded, setIsExpanded] = useState(false);

    // Filter out null, undefined, or empty string values for cleaner display
    const validEntries = Object.entries(item).filter(([, value]) => value !== null && value !== undefined && value !== '');

    return (
        <div className={`transition-colors duration-200 ${isExpanded ? 'bg-blue-50/50' : 'bg-white hover:bg-gray-50'}`}>
            <div 
              className="grid grid-cols-[2fr_1fr_1.5fr_1.5fr] gap-x-4 items-center px-4 py-3 text-sm cursor-pointer"
              onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="truncate">
                    <p className="font-semibold text-gray-800">{item.sa_name}</p>
                    <p className="text-xs text-gray-500">{item.subject_name}</p>
                </div>
                <div className="font-mono text-xs text-gray-600">
                    {(item.rr_dt || item.create_dt || '').split('T')[0]}
                </div>
                <div className="truncate text-gray-700">{item.doc_type_name}</div>
                <div className="text-right font-semibold text-lg text-green-600">
                    {item.ppvz_for_pay.toFixed(2)} BYN
                </div>
            </div>
            
            {isExpanded && (
                <div className="px-6 pb-4 pt-2 border-t border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-3 text-xs">
                        {validEntries.map(([key, value]) => (
                            <div key={key} className="grid grid-cols-[1fr_1fr] gap-x-2 items-baseline">
                                <span className="text-gray-500 truncate">{KEY_TRANSLATIONS[key] || key}</span>
                                <span className="text-gray-800 font-medium break-words text-right">{String(value)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export const ReportDetailsView: React.FC<ReportDetailsViewProps> = ({ reportData, onOpenApiModal }) => {
  const [displayCount, setDisplayCount] = useState(ITEMS_PER_LOAD);
  
  // Filter States
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [sortField, setSortField] = useState<'date' | 'amount'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const reportItems = reportData?.report_data || [];

  // Filter and Sort Logic
  const processedItems = useMemo(() => {
    let result = [...reportItems];

    // Filter by Date (using rr_dt as primary op date, fallback to create_dt)
    if (dateStart || dateEnd) {
        result = result.filter(item => {
            const date = (item.rr_dt || item.create_dt || '').split('T')[0];
            if (!date) return false;
            if (dateStart && date < dateStart) return false;
            if (dateEnd && date > dateEnd) return false;
            return true;
        });
    }

    // Sort
    result.sort((a, b) => {
        let valA: any, valB: any;

        if (sortField === 'date') {
            valA = a.rr_dt || a.create_dt || '';
            valB = b.rr_dt || b.create_dt || '';
            return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        } else if (sortField === 'amount') {
            valA = a.ppvz_for_pay;
            valB = b.ppvz_for_pay;
            return sortOrder === 'asc' ? valA - valB : valB - valA;
        }
        return 0;
    });

    return result;
  }, [reportItems, dateStart, dateEnd, sortField, sortOrder]);

  const currentItems = processedItems.slice(0, displayCount);
  const hasMore = displayCount < processedItems.length;
  
  const handleLoadMore = () => {
    setDisplayCount(prev => prev + ITEMS_PER_LOAD);
  };

  return (
     <div className="space-y-6 h-full flex flex-col">
       {/* Filters Header */}
       <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex-shrink-0">
           <div className="flex flex-wrap items-center gap-4">
               <div className="flex items-center gap-2">
                   <FilterIcon />
                   <span className="text-sm font-bold text-gray-700">Фильтры:</span>
               </div>
               <div className="flex items-center gap-2">
                   <input 
                        type="date" 
                        value={dateStart} 
                        onChange={e => { setDateStart(e.target.value); setDisplayCount(ITEMS_PER_LOAD); }}
                        className="border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-500 outline-none" 
                        placeholder="С даты"
                   />
                   <span className="text-gray-400">—</span>
                   <input 
                        type="date" 
                        value={dateEnd} 
                        onChange={e => { setDateEnd(e.target.value); setDisplayCount(ITEMS_PER_LOAD); }}
                        className="border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-500 outline-none" 
                        placeholder="По дату"
                   />
               </div>
           </div>

           <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                   <SortIcon />
                   <span className="text-sm font-bold text-gray-700">Сортировка:</span>
               </div>
               <select 
                    value={sortField} 
                    onChange={e => { setSortField(e.target.value as any); setDisplayCount(ITEMS_PER_LOAD); }}
                    className="border border-gray-300 rounded-lg px-2 py-1.5 text-xs bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                >
                   <option value="date">По дате</option>
                   <option value="amount">По сумме</option>
               </select>
               <div className="flex bg-gray-100 rounded-lg p-0.5">
                   <button 
                        onClick={() => { setSortOrder('desc'); setDisplayCount(ITEMS_PER_LOAD); }}
                        className={`px-3 py-1 text-xs rounded-md transition ${sortOrder === 'desc' ? 'bg-white shadow text-blue-600 font-bold' : 'text-gray-500'}`}
                    >
                        По убыванию
                   </button>
                   <button 
                        onClick={() => { setSortOrder('asc'); setDisplayCount(ITEMS_PER_LOAD); }}
                        className={`px-3 py-1 text-xs rounded-md transition ${sortOrder === 'asc' ? 'bg-white shadow text-blue-600 font-bold' : 'text-gray-500'}`}
                    >
                        По возрастанию
                   </button>
               </div>
               
               <button
                    onClick={onOpenApiModal}
                    className="flex-shrink-0 flex items-center space-x-2 bg-blue-50 border border-blue-200 rounded-full px-4 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 transition ml-2"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    <span>Загрузить отчет</span>
                </button>
           </div>
       </div>

      {!reportData || reportItems.length === 0 ? (
        <div className="flex-grow flex flex-col items-center justify-center text-center text-gray-500">
          <h2 className="text-2xl font-semibold mb-2 text-gray-600">Нет данных для отображения</h2>
          <p>Нажмите кнопку "Загрузить отчет", чтобы получить данные из API.</p>
        </div>
      ) : (
         <>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden flex-grow flex flex-col">
              <div className="grid grid-cols-[2fr_1fr_1.5fr_1.5fr] gap-x-4 items-center px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200 flex-shrink-0 bg-gray-50/70">
                  <div>Артикул</div>
                  <div>Дата</div>
                  <div>Тип документа</div>
                  <div className="text-right">К перечислению</div>
              </div>
              
              {processedItems.length > 0 ? (
                  <div className="divide-y divide-gray-200 overflow-y-auto">
                      {currentItems.map(item => (
                          <ReportListItem key={item.rrd_id} item={item} />
                      ))}
                      {hasMore && (
                          <div className="p-4 flex justify-center bg-gray-50 border-t border-gray-100">
                              <button 
                                onClick={handleLoadMore}
                                className="px-6 py-2 bg-white border border-gray-300 shadow-sm rounded-full text-sm font-medium text-gray-700 hover:bg-gray-100 transition-all"
                              >
                                  Загрузить еще
                              </button>
                          </div>
                      )}
                  </div>
              ) : (
                  <div className="flex-grow flex flex-col items-center justify-center text-center text-gray-500 py-10">
                      <h3 className="text-lg font-semibold text-gray-600">Нет данных по выбранным фильтрам</h3>
                  </div>
              )}
          </div>
        </>
      )}
    </div>
  );
};
