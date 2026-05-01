
import React from 'react';
import { FinancialTotals, CurrencyCode } from '../types';
import { Wallet, TrendingUp, Calendar, AlertTriangle } from 'lucide-react';

interface SummaryCardsProps {
  totals: FinancialTotals[];
  currency: CurrencyCode;
}

const LOCALE_MAP: Record<CurrencyCode, string> = {
  USD: 'en-US',
  EUR: 'de-DE',
  DKK: 'da-DK',
  NOK: 'nb-NO',
  SEK: 'sv-SE'
};

const SummaryCards: React.FC<SummaryCardsProps> = ({ totals, currency }) => {
  const currentTotal = totals[totals.length - 1].cumulativeBalance;
  const isHealthy = currentTotal > 0;
  
  const avgMonthlyBurn = totals.reduce((acc, curr) => acc + curr.quarterlyExpense, 0) / (totals.length * 3);
  const runwayMonths = isHealthy ? Math.floor(currentTotal / avgMonthlyBurn) : 0;
  const finalRisk = totals[totals.length - 1].riskColor;

  const formatCurrency = (val: number) => {
    const locale = LOCALE_MAP[currency] || 'en-US';
    return new Intl.NumberFormat(locale, { style: 'currency', currency, notation: 'compact' }).format(val);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center gap-4 mb-3">
          <div className="p-3 bg-[#E10096]/10 rounded-xl text-[#E10096]">
            <Wallet size={24} />
          </div>
          <div className="flex-1">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Final Balance</p>
            <h3 className={`text-2xl font-black ${isHealthy ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatCurrency(currentTotal)}
            </h3>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center gap-4 mb-3">
          <div className={`p-3 rounded-xl ${finalRisk === 'green' ? 'bg-emerald-100 text-emerald-600' : finalRisk === 'yellow' ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-600'}`}>
            <Calendar size={24} />
          </div>
          <div className="flex-1">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Projected Runway</p>
            <h3 className="text-2xl font-black text-slate-800">
              {runwayMonths > 24 ? '24+ Months' : `${runwayMonths} Months`}
            </h3>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center gap-4 mb-3">
          <div className="p-3 bg-emerald-100 rounded-xl text-emerald-600">
            <TrendingUp size={24} />
          </div>
          <div className="flex-1">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Avg Monthly Burn</p>
            <h3 className="text-2xl font-black text-slate-800">
              {formatCurrency(avgMonthlyBurn)}
            </h3>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center gap-4 mb-3">
          <div className={`p-3 rounded-xl ${finalRisk === 'red' ? 'bg-rose-500 text-white animate-pulse' : 'bg-slate-100 text-slate-400'}`}>
            <AlertTriangle size={24} />
          </div>
          <div className="flex-1">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Opex Risk Level</p>
            <h3 className={`text-2xl font-black uppercase ${finalRisk === 'red' ? 'text-rose-600' : finalRisk === 'yellow' ? 'text-amber-600' : 'text-emerald-600'}`}>
              {finalRisk}
            </h3>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SummaryCards;
