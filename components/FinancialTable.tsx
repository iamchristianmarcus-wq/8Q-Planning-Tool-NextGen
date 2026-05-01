import React, { useState, useEffect } from 'react';
import { RowData, ProjectPhase, FinancialTotals, CurrencyCode, RowCategory, Scenario } from '../types';
import { Plus, Trash2, Info } from 'lucide-react';

const LOCALE_MAP: Record<CurrencyCode, string> = {
  USD: 'en-US',
  EUR: 'de-DE',
  DKK: 'da-DK',
  NOK: 'nb-NO',
  SEK: 'sv-SE'
};

const CATEGORY_TIPS: Record<RowCategory, string> = {
  income: "Focus on net revenue (excluding VAT). Be realistic about payment terms—revenue isn't cash until it hits the bank. Account for churn in recurring models.",
  expense: "Don't underestimate 'Shadow Costs' like software seats, travel, and payroll taxes (20-30% on top of salary). Always include a buffer.",
  milestone: "Strategic Link: Major hires usually need 3 months lead time. Product launches often spike marketing costs 2 months prior."
};

interface FormattedNumberInputProps {
  value: number | string;
  onUpdate: (val: number) => void;
  currency: CurrencyCode;
  isPast: boolean;
  isStressValDifferent: boolean | undefined;
  category: RowCategory;
  readOnly: boolean;
}

const FormattedNumberInput: React.FC<FormattedNumberInputProps> = ({ 
  value, onUpdate, currency, isPast, isStressValDifferent, category, readOnly 
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(value.toString());

  useEffect(() => {
    if (!isEditing) {
      setEditValue(value.toString());
    }
  }, [value, isEditing]);

  const locale = LOCALE_MAP[currency] || 'en-US';
  const formattedValue = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency,
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

  const handleBlur = () => {
    setIsEditing(false);
    const numVal = Number(editValue);
    if (!isNaN(numVal)) {
      onUpdate(numVal);
    } else {
      setEditValue(value.toString());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
  };

  const isNegative = Number(value) < 0;
  const showWarning = category === 'income' && isNegative;

  if (readOnly) {
    return (
      <div className={`w-full text-right text-[11px] font-medium p-1 flex items-center justify-end gap-1
        ${category === 'income' ? 'text-emerald-700 font-bold' : 'text-slate-700'}
        ${isStressValDifferent ? 'text-rose-600 font-black italic' : ''}
        ${isPast ? 'text-rose-800 bg-rose-100/30' : ''}`}>
        {showWarning && <span title="Negative income?" className="text-amber-500">⚠️</span>}
        {formattedValue}
      </div>
    );
  }

  return (
    <div className="relative flex items-center justify-end w-full">
      {showWarning && !isEditing && <span title="Negative income?" className="absolute left-1 text-[10px] text-amber-500">⚠️</span>}
      <input
        type={isEditing ? "number" : "text"}
        value={isEditing ? editValue : formattedValue}
        onChange={(e) => setEditValue(e.target.value)}
        onFocus={() => setIsEditing(true)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={`w-full bg-transparent border border-transparent hover:bg-slate-100/50 focus:bg-white focus:border-purple-300 text-right text-[11px] font-medium p-1 focus:ring-1 focus:ring-purple-200 rounded outline-none transition-colors
          ${category === 'income' ? 'text-emerald-700 font-bold' : 'text-slate-700'}
          ${isStressValDifferent ? 'text-rose-600 font-black italic' : ''}
          ${isPast ? 'text-rose-800 bg-rose-100/30' : ''}`}
      />
    </div>
  );
};

interface FinancialTableProps {
  rows: RowData[];
  phases: ProjectPhase[];
  setPhases: React.Dispatch<React.SetStateAction<ProjectPhase[]>>;
  onUpdateValue: (rowId: string, quarterIdx: number, value: any) => void;
  onUpdateLabel: (rowId: string, newLabel: string) => void;
  onAddRow: (category: RowCategory) => void;
  onDeleteRow: (rowId: string) => void;
  totals: FinancialTotals[];
  currency: CurrencyCode;
  masterCurrency: CurrencyCode;
  convert: (amount: number, from: CurrencyCode, to: CurrencyCode) => number;
  isMaster: boolean;
  activeScenario: Scenario;
  startDate: string; // YYYY-MM
  showPast: boolean;
}

const FinancialTable: React.FC<FinancialTableProps> = ({ 
  rows, phases, setPhases, onUpdateValue, onUpdateLabel, onAddRow, onDeleteRow, totals, currency, masterCurrency, convert, isMaster, activeScenario, startDate, showPast
}) => {
  const formatCurrency = (val: number) => {
    const locale = LOCALE_MAP[currency] || 'en-US';
    return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(val);
  };

  // --- Date Calculation Logic ---
  const quarterHeaders = Array.from({ length: 8 }).map((_, i) => {
    const date = new Date(startDate);
    // Force standard quarters: Jan-Mar, Apr-Jun, Jul-Sep, Oct-Dec
    const startMonth = Math.floor(date.getMonth() / 3) * 3;
    date.setMonth(startMonth + (i * 3));
    
    const year = date.getFullYear();
    const month = date.getMonth(); // 0, 3, 6, 9
    const quarter = Math.floor(month / 3) + 1;
    
    // Determine if "Past/Actual" or "Future/Forecast"
    // We compare the END of the specific quarter to Today
    const endOfQuarter = new Date(year, month + 3, 0); // Last day of that quarter
    const today = new Date();
    const isPast = endOfQuarter < today;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const subLabel = `${monthNames[month]} - ${monthNames[month + 2]}`;

    return {
      index: i,
      label: `Q${quarter} ${year}`,
      subLabel,
      isPast
    };
  });

  // determine which indices to actually render
  const visibleIndices = quarterHeaders
    .filter(h => showPast || !h.isPast)
    .map(h => h.index);

  const renderRow = (row: RowData) => {
    const values = activeScenario === 'stress' ? (row.stressValues || row.values) : row.values;
    // Check if stress values actually differ from base values
    const isDifferent = activeScenario === 'stress' && row.stressValues && JSON.stringify(row.values) !== JSON.stringify(row.stressValues);

    return (
      <tr key={row.id} className={`group hover:bg-slate-50/50 transition-colors ${isDifferent ? 'bg-rose-50/15' : ''}`}>
        <td className="p-3 bg-white sticky left-0 z-10 border-r border-slate-100 flex items-center gap-2 group/label shadow-[2px_0_5px_rgba(0,0,0,0.02)]">
          {isMaster ? (
            <>
              <input
                type="text"
                value={row.label}
                onChange={(e) => onUpdateLabel(row.id, e.target.value)}
                className="w-full bg-transparent border-0 focus:ring-1 focus:ring-[#E10096]/30 rounded text-xs font-semibold text-slate-700 p-1"
              />
              <button 
                onClick={() => onDeleteRow(row.id)}
                className="opacity-0 group-hover/label:opacity-100 p-1.5 text-slate-300 hover:text-red-500 transition-opacity"
              >
                <Trash2 size={12} />
              </button>
            </>
          ) : (
            <span className="text-xs font-semibold text-slate-600 px-1">{row.label}</span>
          )}
        </td>
        {visibleIndices.map((i) => {
          const rawVal = values[i];
          const isStressValDifferent = activeScenario === 'stress' && row.stressValues && row.stressValues[i] !== row.values[i];
          const isPast = quarterHeaders[i].isPast;

          let displayVal = rawVal;
          if (row.category !== 'milestone' && !isMaster) {
            displayVal = convert(Number(rawVal) || 0, masterCurrency, currency);
          }

          return (
            <td key={i} className={`p-1 border-l border-slate-100 ${row.category === 'milestone' ? getRiskBg(totals[i].riskColor) : ''} ${isPast ? 'bg-rose-50/40' : ''}`}>
              {row.category === 'milestone' ? (
                <input
                  type="text"
                  value={displayVal}
                  readOnly={!isMaster}
                  onChange={(e) => isMaster && onUpdateValue(row.id, i, e.target.value)}
                  placeholder="-"
                  className={`w-full bg-transparent border-0 text-center text-[11px] font-bold text-slate-800 focus:ring-1 focus:ring-purple-200 rounded p-1 ${isStressValDifferent ? 'text-rose-600 underline underline-offset-4 decoration-rose-200' : ''} ${isPast ? 'text-rose-800 bg-rose-100/30' : ''}`}
                />
              ) : (
                <FormattedNumberInput
                  value={displayVal}
                  onUpdate={(newVal) => isMaster && onUpdateValue(row.id, i, newVal)}
                  currency={currency}
                  isPast={isPast}
                  isStressValDifferent={isStressValDifferent}
                  category={row.category}
                  readOnly={!isMaster}
                />
              )}
            </td>
          );
        })}
      </tr>
    );
  };

  const getRiskBg = (color: string) => {
    switch(color) {
      case 'red': return 'bg-red-50/80';
      case 'yellow': return 'bg-amber-50/80';
      case 'green': return 'bg-emerald-50/80';
      default: return '';
    }
  };

  const categories: RowCategory[] = ['income', 'expense', 'milestone'];

  return (
    <div className="overflow-x-auto custom-scrollbar">
      <table className="w-full text-left border-collapse min-w-[1200px]">
        <thead>
          <tr className={`${activeScenario === 'stress' ? 'bg-rose-50 border-b-rose-200' : 'bg-slate-50/80 border-b-slate-200'} border-b`}>
            <th className="p-4 text-[10px] font-black text-slate-400 uppercase sticky left-0 bg-white z-20 w-64 border-r border-slate-100 shadow-[2px_0_5px_rgba(0,0,0,0.02)]">
              {activeScenario === 'stress' ? <span className="text-rose-500 font-black italic">Stress Parameters</span> : 'Operational Model'}
            </th>
            {visibleIndices.map((i) => {
              const h = quarterHeaders[i];
              return (
                <th key={i} className={`p-3 text-center border-l border-slate-100 min-w-[130px] ${h.isPast ? 'bg-rose-50/80' : ''}`}>
                  <div className="flex flex-col items-center">
                    <div className={`text-[10px] font-black uppercase flex items-center gap-1.5 ${h.isPast ? 'text-rose-800' : 'text-slate-800'}`}>
                      {h.label}
                      {h.isPast && <span className="bg-rose-200 text-rose-700 text-[8px] px-1.5 py-0.5 rounded cursor-help" title="Closed Quarter">CLOSED</span>}
                    </div>
                    <div className={`text-[9px] font-semibold mt-0.5 ${h.isPast ? 'text-rose-600' : 'text-slate-400'}`}>{h.subLabel}</div>
                    {h.isPast && isMaster && (
                      <button 
                        onClick={() => alert(`Please ensure all values for ${h.label} match your actual accounting records. This quarter is closed.`)}
                        className="mt-1.5 text-[8px] font-bold bg-rose-600 text-white px-2 py-0.5 rounded shadow-sm hover:bg-rose-700 transition-colors"
                      >
                        CONFIRM ACTUALS
                      </button>
                    )}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          <tr className="bg-white">
            <td className="p-4 text-xs font-bold text-slate-800 bg-white sticky left-0 z-10 border-r border-slate-100">Stage/Maturity</td>
            {visibleIndices.map((i) => (
              <td key={i} className="p-2 border-l border-slate-100 text-center">
                {isMaster ? (
                  <select
                    value={phases[i]}
                    onChange={(e) => setPhases(prev => {
                      const n = [...prev];
                      n[i] = e.target.value as ProjectPhase;
                      return n;
                    })}
                    className="w-full bg-slate-100 border-none rounded p-1.5 text-[10px] font-black text-[#58027B] text-center focus:ring-1 focus:ring-purple-200 cursor-pointer"
                  >
                    {Object.values(ProjectPhase).map(val => <option key={val} value={val}>{val}</option>)}
                  </select>
                ) : (
                  <span className="text-[10px] font-black text-[#58027B] px-2 py-1 bg-slate-100 rounded-full">{phases[i]}</span>
                )}
              </td>
            ))}
          </tr>

          {categories.map(cat => (
            <React.Fragment key={cat}>
              <tr className={`${cat === 'income' ? 'bg-emerald-50/30' : cat === 'expense' ? 'bg-rose-50/30' : 'bg-slate-200/50'}`}>
                <td className="p-3 text-[10px] font-black uppercase tracking-widest sticky left-0 z-10 hover:z-50 border-r border-slate-100 flex items-center justify-between group/cat">
                  <div className="flex items-center gap-2">
                    <span className={`${cat === 'income' ? 'text-emerald-700' : cat === 'expense' ? 'text-rose-700' : 'text-slate-800'}`}>{cat}</span>
                    <div className="relative group/tooltip">
                      <Info size={12} className="text-slate-400 cursor-help" />
                      <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 w-72 p-4 bg-slate-900 text-white rounded-xl shadow-2xl opacity-0 invisible group-hover/tooltip:opacity-100 group-hover/tooltip:visible transition-all z-[100]">
                        <div className="text-[10px] font-medium leading-relaxed">{CATEGORY_TIPS[cat]}</div>
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 -ml-1 border-4 border-transparent border-r-slate-900"></div>
                      </div>
                    </div>
                  </div>
                  {isMaster && (
                    <button 
                      onClick={() => onAddRow(cat)}
                      className="p-1 hover:bg-white/50 rounded transition-colors text-slate-400 hover:text-slate-600"
                    >
                      <Plus size={14} />
                    </button>
                  )}
                </td>
                {visibleIndices.map((i) => <td key={i} className="border-l border-slate-100" />)}
              </tr>
              {rows.filter(r => r.category === cat).map(renderRow)}
              
              {cat !== 'milestone' && (
                <tr className="bg-slate-50 font-bold border-t border-slate-200">
                  <td className="p-3 text-[10px] text-slate-500 uppercase sticky left-0 bg-slate-50 z-10 border-r border-slate-100">
                    Gross {cat}
                  </td>
                  {visibleIndices.map((i) => (
                    <td key={i} className={`p-3 text-right text-xs border-l border-slate-100 ${activeScenario === 'stress' ? 'text-rose-900' : 'text-slate-600'}`}>
                      {formatCurrency(cat === 'income' ? totals[i].quarterlyIncome : totals[i].quarterlyExpense)}
                    </td>
                  ))}
                </tr>
              )}
            </React.Fragment>
          ))}

          <tr className={`border-t-2 ${activeScenario === 'stress' ? 'bg-rose-100 border-rose-300' : 'bg-slate-100 border-slate-300'}`}>
            <td className="p-4 text-xs font-black text-slate-800 sticky left-0 bg-inherit z-10 border-r border-slate-100 uppercase">Quarterly Cash Flow</td>
            {visibleIndices.map((i) => (
              <td key={i} className={`p-4 text-right text-xs font-black border-l border-slate-100 ${totals[i].quarterlyBalance >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                {formatCurrency(totals[i].quarterlyBalance)}
              </td>
            ))}
          </tr>
          <tr className={`${activeScenario === 'stress' ? 'bg-rose-200/50' : 'bg-[#E10096]/10'}`}>
            <td className={`p-4 text-xs font-black sticky left-0 z-10 border-r uppercase shadow-inner ${activeScenario === 'stress' ? 'bg-rose-200 text-rose-900 border-rose-300' : 'bg-[#fce7f3] text-[#58027B] border-slate-200'}`}>Cumulative Position</td>
            {visibleIndices.map((i) => (
              <td key={i} className={`p-4 text-right text-xs font-black border-l border-slate-200 ${totals[i].cumulativeBalance >= 0 ? 'text-emerald-800' : 'text-rose-800'}`}>
                {formatCurrency(totals[i].cumulativeBalance)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default FinancialTable;