
import React from 'react';
import { Download, Printer, Archive } from 'lucide-react';
import { RowData, FinancialTotals, CurrencyCode, Scenario } from '../types';

interface ExportMenuProps {
  rows: RowData[];
  totals: FinancialTotals[];
  currency: CurrencyCode;
  activeScenario: Scenario;
}

const ExportMenu: React.FC<ExportMenuProps> = ({ rows, totals, currency, activeScenario }) => {
  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCSV = () => {
    const headers = ['Category', 'Item', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8'];
    const csvRows = [headers.join(',')];

    rows.forEach(row => {
      const values = activeScenario === 'stress' ? (row.stressValues || row.values) : row.values;
      const escapedLabel = `"${row.label.replace(/"/g, '""')}"`;
      const rowData = [
        row.category.toUpperCase(),
        escapedLabel,
        ...values.map(v => typeof v === 'number' ? v : `"${String(v).replace(/"/g, '""')}"`)
      ];
      csvRows.push(rowData.join(','));
    });

    // Add totals rows
    const incomeRow = [
      'TOTAL',
      'Total Income',
      ...totals.map(t => t.quarterlyIncome)
    ];
    const expenseRow = [
      'TOTAL',
      'Total Expense',
      ...totals.map(t => t.quarterlyExpense)
    ];
    const balanceRow = [
      'TOTAL',
      'Net Cashflow',
      ...totals.map(t => t.quarterlyBalance)
    ];
    const cumulativeRow = [
      'TOTAL',
      'Cumulative Balance',
      ...totals.map(t => t.cumulativeBalance)
    ];

    csvRows.push(''); // Empty line
    csvRows.push(incomeRow.join(','));
    csvRows.push(expenseRow.join(','));
    csvRows.push(balanceRow.join(','));
    csvRows.push(cumulativeRow.join(','));

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `8q-financial-plan-${activeScenario}-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex items-center gap-2">
      <a
        href="/startup-operating-tool.zip"
        download="startup-operating-tool.zip"
        className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-[#58027B] hover:bg-purple-50 rounded-lg transition-colors border border-slate-200 shadow-sm bg-white"
        title="Download complete app source code (.zip) for Netlify or local deployment"
      >
        <Archive size={14} className="text-[#58027B]" />
        <span>App .ZIP</span>
      </a>
      <button
        onClick={handleDownloadCSV}
        className="p-2.5 text-slate-500 hover:text-[#E10096] hover:bg-slate-50 rounded-lg transition-colors border border-slate-200 shadow-sm bg-white"
        title="Download CSV"
      >
        <Download size={18} />
      </button>
      <button
        onClick={handlePrint}
        className="p-2.5 text-slate-500 hover:text-[#E10096] hover:bg-slate-50 rounded-lg transition-colors border border-slate-200 shadow-sm bg-white"
        title="Print Dashboard"
      >
        <Printer size={18} />
      </button>
    </div>
  );
};

export default ExportMenu;
