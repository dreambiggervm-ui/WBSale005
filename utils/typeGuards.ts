import type { WbCard, ReportDetailItem } from '../types';

export const isWbCard = (obj: unknown): obj is WbCard => {
  if (typeof obj !== 'object' || obj === null) return false;
  const card = obj as Partial<WbCard>;
  return (
    typeof card.nmID === 'number' &&
    typeof card.vendorCode === 'string' &&
    typeof card.updatedAt === 'string' &&
    Array.isArray(card.sizes)
  );
};

export const isReportDetailItem = (obj: unknown): obj is ReportDetailItem => {
  if (typeof obj !== 'object' || obj === null) return false;
  const item = obj as Partial<ReportDetailItem>;
  return (
    typeof item.realizationreport_id === 'number' &&
    typeof item.nm_id === 'number' &&
    typeof item.barcode === 'string' &&
    typeof item.quantity === 'number'
  );
};

export const validateApiResponse = <T>(data: unknown, validator: (item: unknown) => item is T): T[] => {
  if (!Array.isArray(data)) {
    throw new Error('Invalid API response: expected array');
  }
  
  const validated = data.filter(validator);
  
  if (validated.length === 0 && data.length > 0) {
    throw new Error('Invalid API response: no valid items found');
  }
  
  return validated;
};
