import type { ReportDetailItem, AnalyticsItem, WholesalePricesData, WholesalePricePeriod } from '../types';
import {
    DOC_TYPE_SALE,
    DOC_TYPE_RETURN,
    KEYWORD_SELLER_1,
    KEYWORD_SELLER_2,
    STATUS_LOGISTICS_ONLY,
    STATUS_RETURNED_TO_SELLER,
    STATUS_RETURNED,
    STATUS_SOLD,
    IGNORED_OPERATION_REIMBURSEMENT
} from '../utils/constants';

/**
 * Helper to safely parse numbers.
 */
export const safeNum = (val: unknown): number => {
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
        const cleaned = val.replace(/\s/g, '').replace(',', '.');
        const num = parseFloat(cleaned);
        return isNaN(num) ? 0 : num;
    }
    return 0;
};

/**
 * Normalizes size string to ensure matching between Product Card (techSize) and Report (ts_name).
 * e.g. "" -> "0", " " -> "0"
 */
export const normalizeSize = (size: string | null | undefined): string => {
    if (!size) return "0";
    const s = String(size).trim();
    return s === "" ? "0" : s;
};

/**
 * Finds the applicable wholesale price for a specific date.
 */
export const findPriceForDate = (periods: WholesalePricePeriod[] | undefined, dateStr: string): number => {
    if (!periods || periods.length === 0 || !dateStr) return 0;
    
    // Sort periods by startDate desc (newest first)
    const sorted = [...periods].sort((a, b) => b.startDate.localeCompare(a.startDate));

    for (const p of sorted) {
        // If the period started on or before the target date
        if (p.startDate <= dateStr) {
            // And (it has no end date OR it ended on or after the target date)
            if (!p.endDate || p.endDate >= dateStr) {
                return p.price;
            }
        }
    }
    return 0;
};

/**
 * Main function to process the raw report into the analytics format.
 */
export function processReportForAnalytics(rawData: ReportDetailItem[], wholesalePrices: WholesalePricesData): AnalyticsItem[] {
    
    // 1. Remove duplicates (Deduping based on key fields)
    const uniqueMap = new Map<string, ReportDetailItem>();

    rawData.forEach(item => {
        // Construct a unique key for the operation
        const key = [
            item.srid,
            item.shk_id,
            item.doc_type_name,
            item.supplier_oper_name,
            item.sale_dt,
            item.quantity,
            item.retail_amount,
            item.ppvz_for_pay,
            item.delivery_rub,
            item.penalty,
            item.additional_payment,
            item.rebill_logistic_cost
        ].join('|');

        if (!uniqueMap.has(key)) {
            uniqueMap.set(key, item);
        }
    });

    const dedupedData = Array.from(uniqueMap.values());

    // 2. Group by SRID
    const groups = new Map<string, ReportDetailItem[]>();

    dedupedData.forEach(item => {
        // Filter out ignored operations
        if (item.supplier_oper_name === IGNORED_OPERATION_REIMBURSEMENT) {
            return;
        }

        // We do NOT want to skip items without srid (like some logistics items)
        const groupKey = String(item.shk_id); // Group by SHK
        if (!groups.has(groupKey)) {
            groups.set(groupKey, []);
        }
        groups.get(groupKey)?.push(item);
    });

    // 3. Process each group
    const result: AnalyticsItem[] = [];

    groups.forEach((items, groupKey) => {
        const srid = items[0].srid || ""; // Get srid from the group items, fallback to empty
        // --- Basic Info ---
        const validDates = items.map(i => i.order_dt || i.rr_dt || i.sale_dt).filter(d => d);
        if (validDates.length > 0) validDates.sort();
        const rr_dt = validDates.length > 0 ? validDates[0].split('T')[0] : "";

        // Find the first valid occurrence of product details in the group
        let nm_id: number | null = null;
        let sa_name: string | null = null;
        let ts_name: string | null = null;
        let shk_id: number | null = null;

        for (const i of items) {
            if (!nm_id && i.nm_id) nm_id = i.nm_id;
            if (!sa_name && i.sa_name) sa_name = i.sa_name;
            if (!ts_name && i.ts_name) ts_name = i.ts_name;
            if (!shk_id && i.shk_id) shk_id = i.shk_id;
        }

        // --- Determine Wholesale Cost ---
        let wholesale_cost = 0;
        if (nm_id && rr_dt) {
            const sizeKey = normalizeSize(ts_name);
            const priceKey = `${nm_id}-${sizeKey}`;
            const periods = wholesalePrices[priceKey];
            wholesale_cost = findPriceForDate(periods, rr_dt);
        }

        // --- Financial Calculation Buckets ---
        let sale_amount = 0;
        let return_amount = 0;
        let logistics_amount = 0;
        let fines_amount = 0;
        let reimbursement_amount = 0;

        // --- Status Determination Flags ---
        let hasSale = false;
        let hasReturn = false;
        let isReturnedToSeller = false;

        items.forEach(item => {
            const docType = (item.doc_type_name || "").toLowerCase();
            const operName = (item.supplier_oper_name || "").toLowerCase();
            const bonusName = (item.bonus_type_name || "").toLowerCase();
            const ppvz = safeNum(item.ppvz_for_pay);

            // 1. Calculate Sales and Returns (Revenue & Refunds)
            if (docType === DOC_TYPE_SALE) {
                sale_amount += ppvz;
                hasSale = true;
            } else if (docType === DOC_TYPE_RETURN) {
                return_amount += ppvz;
                hasReturn = true;
            }

            // 2. Logistics
            logistics_amount += safeNum(item.delivery_rub);

            // 3. Fines
            fines_amount += safeNum(item.penalty);

            // 4. Reimbursements
            reimbursement_amount += safeNum(item.rebill_logistic_cost);

            // 5. Check for "Returned to Seller" status
            if (bonusName.includes(KEYWORD_SELLER_1) || operName.includes(KEYWORD_SELLER_1) || operName.includes(KEYWORD_SELLER_2)) {
                isReturnedToSeller = true;
            }
        });

        // --- Determine Status ---
        let status = STATUS_LOGISTICS_ONLY;
        if (isReturnedToSeller) {
            status = STATUS_RETURNED_TO_SELLER;
        } else if (hasReturn) {
            status = STATUS_RETURNED;
        } else if (hasSale) {
            status = STATUS_SOLD;
        }

        // --- Final Net Payout Formula ---
        const final_to_pay = sale_amount - return_amount - logistics_amount - fines_amount + reimbursement_amount;

        result.push({
            srid,
            rr_dt,
            shk_id,
            nm_id,
            sa_name,
            ts_name,
            status,
            sale_amount: parseFloat(sale_amount.toFixed(2)),
            return_amount: parseFloat(return_amount.toFixed(2)),
            logistics_amount: parseFloat(logistics_amount.toFixed(2)),
            fines_amount: parseFloat(fines_amount.toFixed(2)),
            reimbursement_amount: parseFloat(reimbursement_amount.toFixed(2)),
            wholesale_cost: parseFloat(wholesale_cost.toFixed(2)),
            final_to_pay: parseFloat(final_to_pay.toFixed(2)),
            original_items: items
        });
    });

    return result;
}
