export const sanitizeApiToken = (token: string): string => {
  return token.trim().replace(/[^\w\-\.]/g, '');
};

export const isValidDateRange = (dateFrom: string, dateTo: string): boolean => {
  const from = new Date(dateFrom);
  const to = new Date(dateTo);
  return !isNaN(from.getTime()) && !isNaN(to.getTime()) && from <= to;
};

export const sanitizeHtml = (str: string): string => {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
};

export const validateNumber = (value: unknown, min?: number, max?: number): number | null => {
  const num = typeof value === 'number' ? value : parseFloat(String(value));
  if (isNaN(num)) return null;
  if (min !== undefined && num < min) return null;
  if (max !== undefined && num > max) return null;
  return num;
};
