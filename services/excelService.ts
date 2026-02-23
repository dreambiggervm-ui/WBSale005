
import * as XLSX from 'xlsx';

export const downloadTemplate = () => {
    // Basic template data with DD.MM.YYYY format
    const data = [
        { "Артикул продавца": "SKU-123", "Цена (BYN)": 1500, "Дата начала (DD.MM.YYYY)": "01.01.2024", "Дата окончания (DD.MM.YYYY)": "31.12.2024" },
        { "Артикул продавца": "SKU-456", "Цена (BYN)": 2000, "Дата начала (DD.MM.YYYY)": "01.06.2024", "Дата окончания (DD.MM.YYYY)": "" },
    ];

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Шаблон цен");
    
    // Adjust column widths for better UX
    const wscols = [
        { wch: 25 }, // Article
        { wch: 15 }, // Price
        { wch: 25 }, // Start
        { wch: 25 }, // End
    ];
    worksheet['!cols'] = wscols;

    XLSX.writeFile(workbook, "Шаблон_Оптовые_Цены.xlsx");
};

export const parseExcel = async (file: File): Promise<any[]> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                const workbook = XLSX.read(data, { type: 'binary' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                
                // Parse as JSON, header: 1 returns array of arrays (rows)
                // header: 0 (default) returns array of objects using first row as keys
                // We use default to get objects
                const json = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
                resolve(json);
            } catch (err) {
                reject(err);
            }
        };

        reader.onerror = (err) => reject(err);
        reader.readAsBinaryString(file);
    });
};
