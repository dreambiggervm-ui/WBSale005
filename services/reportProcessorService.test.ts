import { describe, it, expect } from 'vitest';
import { processReportForAnalytics } from './reportProcessorService';
import { 
    DOC_TYPE_SALE, 
    DOC_TYPE_RETURN, 
    STATUS_SOLD 
} from '../utils/constants';
import type { ReportDetailItem, WholesalePricesData } from '../types';

describe('reportProcessorService', () => {
    it('should calculate sale amount correctly', () => {
        const mockData: ReportDetailItem[] = [
            {
                srid: 'srid1',
                shk_id: 123,
                doc_type_name: DOC_TYPE_SALE,
                supplier_oper_name: 'Продажа',
                quantity: 1,
                retail_amount: 1000,
                ppvz_for_pay: 900,
                delivery_rub: 50,
                penalty: 0,
                additional_payment: 0,
                rebill_logistic_cost: 0,
                sale_dt: '2023-01-01',
                nm_id: 111,
                sa_name: 'Art1',
                ts_name: 'M',
                // required fields
                realizationreport_id: 1,
                date_from: '',
                date_to: '',
                create_dt: '',
                rrd_id: 1,
                gi_id: 1,
                subject_name: '',
                brand_name: '',
                barcode: '',
                retail_price: 1000,
                sale_percent: 0,
                commission_percent: 0,
                order_dt: '',
                rr_dt: '2023-01-01T00:00:00',
                retail_price_withdisc_rub: 1000,
                delivery_amount: 0,
                return_amount: 0,
                product_discount_for_report: 0,
                supplier_promo: 0,
                ppvz_reward: 0
            }
        ];
        
        const prices: WholesalePricesData = {};
        
        const result = processReportForAnalytics(mockData, prices);
        
        expect(result).toHaveLength(1);
        expect(result[0].sale_amount).toBe(900);
        expect(result[0].status).toBe(STATUS_SOLD);
    });

    it('should include items with missing SRID (Logistics)', () => {
        const mockData: ReportDetailItem[] = [
            {
                srid: null as unknown as string, // missing srid
                shk_id: 999,
                doc_type_name: 'Логистика',
                supplier_oper_name: 'Логистика',
                quantity: 0,
                retail_amount: 0,
                ppvz_for_pay: 0,
                delivery_rub: 30,
                penalty: 0,
                additional_payment: 0,
                rebill_logistic_cost: 0,
                sale_dt: '',
                nm_id: 0,
                sa_name: '',
                ts_name: '',
                 // required fields
                realizationreport_id: 1,
                date_from: '',
                date_to: '',
                create_dt: '',
                rrd_id: 1,
                gi_id: 1,
                subject_name: '',
                brand_name: '',
                barcode: '',
                retail_price: 0,
                sale_percent: 0,
                commission_percent: 0,
                order_dt: '',
                rr_dt: '',
                retail_price_withdisc_rub: 0,
                delivery_amount: 0,
                return_amount: 0,
                product_discount_for_report: 0,
                supplier_promo: 0,
                ppvz_reward: 0
            }
        ];

        const result = processReportForAnalytics(mockData, {});
        
        expect(result).toHaveLength(1);
        expect(result[0].logistics_amount).toBe(30);
        expect(result[0].srid).toBe(''); // fallback
    });
});
