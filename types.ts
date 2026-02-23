export interface WbSize {
  techSize: string;
  skus: string[];
}

export interface WbCard {
  nmID: number;
  vendorCode: string;
  updatedAt: string;
  subjectName?: string;
  sizes: WbSize[];
  photos?: { c516x688: string }[];
  rating?: number;
  reviewCount?: number;
  stock?: number;
  color?: string;
  tags?: { id: number, name: string }[];
  brand?: string;
  description?: string;
  price?: number;
  discount?: number;
}

export interface FetchedData {
  total_cards: number;
  cards: WbCard[];
  timestamp: string;
}

export interface WbApiResponse {
  cards: WbCard[];
  cursor: {
    updatedAt: string;
    nmID: number;
    total: number;
  };
}

export interface WholesalePricePeriod {
  id: string; // Unique ID (uuid or timestamp)
  price: number;
  startDate: string; // YYYY-MM-DD
  endDate?: string;  // YYYY-MM-DD, optional
}

export type WholesalePricesData = Record<string, WholesalePricePeriod[]>;

export type AdditionalExpensesData = Record<string, number>; // Key: "YYYY-MM", Value: number

export interface ReportDetailItem {
  realizationreport_id: number;
  date_from: string;
  date_to: string;
  create_dt: string;
  currency_name?: string;
  suppliercontract_code?: string | null;
  rrd_id: number;
  gi_id: number;
  dlv_prc?: number;
  fix_tariff_date_from?: string;
  fix_tariff_date_to?: string;
  subject_name: string;
  nm_id: number;
  brand_name: string;
  sa_name: string;
  ts_name: string;
  barcode: string;
  doc_type_name: string;
  quantity: number;
  retail_price: number;
  retail_amount: number;
  sale_percent: number;
  commission_percent: number;
  office_name?: string;
  supplier_oper_name: string;
  order_dt: string;
  sale_dt: string;
  rr_dt: string;
  shk_id: number;
  retail_price_withdisc_rub: number;
  delivery_amount: number;
  return_amount: number;
  delivery_rub: number;
  gi_box_type_name?: string;
  product_discount_for_report: number;
  supplier_promo: number;
  ppvz_spp_prc?: number;
  ppvz_kvw_prc_base?: number;
  ppvz_kvw_prc?: number;
  sup_rating_prc_up?: number;
  is_kgvp_v2?: number;
  ppvz_sales_commission?: number;
  ppvz_for_pay: number;
  ppvz_reward: number;
  acquiring_fee?: number;
  acquiring_percent?: number;
  
  // Inferred from usage
  srid: string;
  penalty?: number;
  additional_payment?: number;
  rebill_logistic_cost?: number; // Inferred
  bonus_type_name?: string; // Inferred
}

export interface AnalyticsItem {
  srid: string;
  rr_dt: string; // Realization date (YYYY-MM-DD)
  shk_id: number | null;
  nm_id: number | null;
  sa_name: string | null; // Vendor Code (Article)
  ts_name: string | null; // Size
  status: string; // Sold, Returned, Logistics Only, Returned to Seller
  
  // Financials
  sale_amount: number;      // Продажи (ppvz_for_pay where doc_type=sale)
  return_amount: number;    // Возвраты (ppvz_for_pay where doc_type=return)
  logistics_amount: number; // delivery_rub
  fines_amount: number;     // penalty
  reimbursement_amount: number; // rebill_logistic_cost
  
  wholesale_cost: number;   // Calculated from WholesalePrices
  final_to_pay: number;     // Net amount

  original_items: ReportDetailItem[];
}

export interface ReportData {
  metadata: {
    date_from: string;
    date_to: string;
    total_records: number;
    generated_at: string;
  };
  report_data: ReportDetailItem[];
}

export interface AnalyticsData {
  generated_at: string;
  items: AnalyticsItem[];
}

// === NEW TYPES FOR CABINETS ===
export interface WbCabinet {
  id: string;
  name: string;
  contentApiToken: string; // Standard API Token
  statsApiToken: string;   // Statistics API Token
}
