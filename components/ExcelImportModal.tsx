
import React, { useState } from 'react';
import type { WbCard, WholesalePricePeriod, WholesalePricesData } from '../types';
import { downloadTemplate, parseExcel } from '../services/excelService';
import { CloseIcon, DownloadIcon, LoaderIcon, ExcelIcon, InfoIcon, ErrorIcon } from './Icons';

interface ExcelImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    cards: WbCard[];
    onBulkUpdate: (newPrices: WholesalePricesData) => void;
}

type Step = 'upload' | 'mapping' | 'preview';

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({ isOpen, onClose, cards, onBulkUpdate }) => {
    const [step, setStep] = useState<Step>('upload');
    const [file, setFile] = useState<File | null>(null);
    const [rawRows, setRawRows] = useState<any[]>([]);
    const [headers, setHeaders] = useState<string[]>([]);
    
    // Mapping state: which Excel column maps to which internal field
    const [mapping, setMapping] = useState({
        article: '',
        price: '',
        startDate: '',
        endDate: ''
    });

    const [processing, setProcessing] = useState(false);
    const [matchStats, setMatchStats] = useState({ total: 0, matched: 0, unmatched: 0 });
    const [error, setError] = useState<string | null>(null);

    if (!isOpen) return null;

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            setFile(selectedFile);
            setError(null);
            
            try {
                setProcessing(true);
                const data = await parseExcel(selectedFile);
                if (data.length > 0) {
                    setRawRows(data);
                    // Extract headers from the first object keys
                    const keys = Object.keys(data[0]);
                    setHeaders(keys);
                    
                    // Auto-guess mapping
                    const guess = {
                        article: keys.find(k => k.toLowerCase().includes('артикул') || k.toLowerCase().includes('sku')) || '',
                        price: keys.find(k => k.toLowerCase().includes('цена') || k.toLowerCase().includes('price')) || '',
                        startDate: keys.find(k => k.toLowerCase().includes('начал') || k.toLowerCase().includes('start')) || '',
                        endDate: keys.find(k => k.toLowerCase().includes('оконча') || k.toLowerCase().includes('конец') || k.toLowerCase().includes('end')) || '',
                    };
                    setMapping(guess);
                    setStep('mapping');
                } else {
                    setError("Файл пуст или имеет неверный формат.");
                }
            } catch (err) {
                console.error(err);
                setError("Ошибка при чтении файла. Убедитесь, что это валидный Excel.");
            } finally {
                setProcessing(false);
            }
        }
    };

    const handleProcess = () => {
        if (!mapping.article || !mapping.price || !mapping.startDate) {
            setError("Пожалуйста, сопоставьте обязательные поля (Артикул, Цена, Дата начала).");
            return;
        }

        let matchedCount = 0;
        let unmatchedCount = 0;

        // Simulate processing to count stats
        const uniqueArticles = new Set<string>();
        
        rawRows.forEach(row => {
            const article = String(row[mapping.article] || '').trim();
            if (!article) return;
            
            // Find card by sa_name (Vendor Code)
            const card = cards.find(c => c.vendorCode.toLowerCase() === article.toLowerCase());
            
            if (card) {
                matchedCount++;
                uniqueArticles.add(article);
            } else {
                unmatchedCount++;
            }
        });

        setMatchStats({
            total: rawRows.length,
            matched: matchedCount,
            unmatched: unmatchedCount
        });
        setStep('preview');
    };

    const handleConfirmImport = () => {
        const newPricesData: WholesalePricesData = {};
        
        // Helper to parse dates: supports DD.MM.YYYY and YYYY-MM-DD
        const parseDate = (val: any): string | undefined => {
            if (!val) return undefined;
            const str = String(val).trim();
            
            // Try DD.MM.YYYY
            const dmy = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
            if (dmy) {
                const day = dmy[1].padStart(2, '0');
                const month = dmy[2].padStart(2, '0');
                const year = dmy[3];
                return `${year}-${month}-${day}`;
            }

            // Try YYYY-MM-DD
            const ymd = str.match(/^\d{4}-\d{2}-\d{2}$/);
            if (ymd) {
                return str;
            }

            return undefined;
        };
        
        rawRows.forEach(row => {
            const article = String(row[mapping.article] || '').trim();
            const priceVal = parseFloat(String(row[mapping.price]).replace(',', '.').replace(/\s/g, ''));
            
            const startVal = parseDate(row[mapping.startDate]);
            const endVal = row[mapping.endDate] ? parseDate(row[mapping.endDate]) : undefined;

            if (!article || isNaN(priceVal) || !startVal) return;

            // Find matching card
            const card = cards.find(c => c.vendorCode.toLowerCase() === article.toLowerCase());
            
            if (card) {
                // Apply price to ALL sizes of this card
                card.sizes.forEach(size => {
                    const identifier = `${card.nmID}-${size.techSize}`;
                    
                    const newPeriod: WholesalePricePeriod = {
                        id: Date.now() + Math.random().toString(),
                        price: priceVal,
                        startDate: startVal,
                        endDate: endVal
                    };

                    if (!newPricesData[identifier]) {
                        newPricesData[identifier] = [];
                    }
                    newPricesData[identifier].push(newPeriod);
                });
            }
        });

        onBulkUpdate(newPricesData);
        handleClose();
    };

    const handleClose = () => {
        setFile(null);
        setStep('upload');
        setMapping({ article: '', price: '', startDate: '', endDate: '' });
        setError(null);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm">
            <div className="relative w-full max-w-2xl bg-white border border-gray-200 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
                {/* Header */}
                <header className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50/50">
                    <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                        <ExcelIcon /> Импорт оптовых цен
                    </h2>
                    <button onClick={handleClose} className="p-2 hover:bg-gray-200 rounded-full transition"><CloseIcon /></button>
                </header>

                <div className="p-6 overflow-y-auto">
                    {/* Error Display */}
                    {error && (
                        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-2">
                            <ErrorIcon /> <span className="text-sm">{error}</span>
                        </div>
                    )}

                    {step === 'upload' && (
                        <div className="space-y-6 text-center">
                            <div className="bg-blue-50 border border-blue-100 rounded-xl p-6">
                                <p className="text-sm text-blue-800 mb-4 font-medium">1. Скачайте шаблон для заполнения</p>
                                <button onClick={downloadTemplate} className="inline-flex items-center gap-2 bg-white border border-blue-200 text-blue-600 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-50 transition shadow-sm">
                                    <DownloadIcon /> Скачать шаблон (XLSX)
                                </button>
                            </div>

                            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 hover:bg-gray-50 transition relative">
                                <input 
                                    type="file" 
                                    accept=".xlsx, .xls"
                                    onChange={handleFileChange}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                                {processing ? (
                                    <div className="flex flex-col items-center text-gray-500">
                                        <LoaderIcon /> <span className="mt-2">Обработка файла...</span>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center text-gray-500">
                                        <ExcelIcon /> 
                                        <span className="mt-2 font-medium text-gray-700">Нажмите для выбора файла</span>
                                        <span className="text-xs text-gray-400 mt-1">или перетащите его сюда</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {step === 'mapping' && (
                        <div className="space-y-6">
                            <div className="bg-gray-50 p-4 rounded-lg text-sm text-gray-600 mb-4 border border-gray-200">
                                <p className="font-semibold mb-2">Настройка колонок</p>
                                <p>Соотнесите заголовки из вашего Excel файла с полями в системе.</p>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Артикул продавца (sa_name)</label>
                                    <select 
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                        value={mapping.article}
                                        onChange={(e) => setMapping(prev => ({...prev, article: e.target.value}))}
                                    >
                                        <option value="">-- Выберите колонку --</option>
                                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                                    </select>
                                </div>
                                
                                <div className="grid grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Цена</label>
                                        <select 
                                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                            value={mapping.price}
                                            onChange={(e) => setMapping(prev => ({...prev, price: e.target.value}))}
                                        >
                                            <option value="">-- Выберите --</option>
                                            {headers.map(h => <option key={h} value={h}>{h}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Дата начала</label>
                                        <select 
                                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                            value={mapping.startDate}
                                            onChange={(e) => setMapping(prev => ({...prev, startDate: e.target.value}))}
                                        >
                                            <option value="">-- Выберите --</option>
                                            {headers.map(h => <option key={h} value={h}>{h}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Дата оконч. (опц.)</label>
                                        <select 
                                            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                            value={mapping.endDate}
                                            onChange={(e) => setMapping(prev => ({...prev, endDate: e.target.value}))}
                                        >
                                            <option value="">-- Выберите --</option>
                                            {headers.map(h => <option key={h} value={h}>{h}</option>)}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <button onClick={handleProcess} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition mt-4">
                                Обработать данные
                            </button>
                        </div>
                    )}

                    {step === 'preview' && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-3 gap-4 text-center">
                                <div className="bg-gray-100 p-3 rounded-lg">
                                    <div className="text-xl font-bold text-gray-800">{matchStats.total}</div>
                                    <div className="text-xs text-gray-500 uppercase">Строк в файле</div>
                                </div>
                                <div className="bg-green-50 border border-green-100 p-3 rounded-lg">
                                    <div className="text-xl font-bold text-green-700">{matchStats.matched}</div>
                                    <div className="text-xs text-green-600 uppercase">Найдено товаров</div>
                                </div>
                                <div className="bg-red-50 border border-red-100 p-3 rounded-lg">
                                    <div className="text-xl font-bold text-red-700">{matchStats.unmatched}</div>
                                    <div className="text-xs text-red-600 uppercase">Не найдено</div>
                                </div>
                            </div>
                            
                            <div className="bg-blue-50 border border-blue-200 text-blue-800 p-4 rounded-xl flex items-start gap-3">
                                <InfoIcon />
                                <div className="text-sm">
                                    <p className="font-bold">Внимание!</p>
                                    <p>Цены будут применены ко <strong>всем размерам</strong> каждого найденного артикула. Если для товара уже есть цены, новые периоды будут добавлены к существующим.</p>
                                </div>
                            </div>

                            <button onClick={handleConfirmImport} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg transition shadow-md">
                                Подтвердить импорт
                            </button>
                            <button onClick={() => setStep('mapping')} className="w-full bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium py-2 rounded-lg transition">
                                Назад
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
