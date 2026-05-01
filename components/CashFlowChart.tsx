import React from 'react';
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  Cell
} from 'recharts';
import { FinancialTotals, CurrencyCode } from '../types';

interface CashFlowChartProps {
  totals: FinancialTotals[];
  currency: CurrencyCode;
  startDate?: string;
}

const LOCALE_MAP: Record<CurrencyCode, string> = {
  USD: 'en-US',
  EUR: 'de-DE',
  DKK: 'da-DK',
  NOK: 'nb-NO',
  SEK: 'sv-SE'
};

const CustomTooltip = ({ active, payload, label, currency }: any) => {
  if (active && payload && payload.length) {
    const locale = LOCALE_MAP[currency] || 'en-US';
    const formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0
    });

    return (
      <div className="bg-white p-4 border border-slate-200 rounded-lg shadow-xl text-xs">
        <p className="font-bold text-slate-800 mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center justify-between gap-4 mb-1">
            <span style={{ color: entry.color }} className="font-medium">
              {entry.name}:
            </span>
            <span className="font-black text-slate-900">
              {formatter.format(entry.value)}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

const CashFlowChart: React.FC<CashFlowChartProps> = ({ totals, currency, startDate }) => {
  const getQLabel = (index: number) => {
    if (!startDate) return `Q${index + 1}`;
    const date = new Date(startDate);
    date.setMonth(date.getMonth() + (index * 3));
    const year = date.getFullYear().toString().slice(2);
    const quarter = Math.floor(date.getMonth() / 3) + 1;
    return `Q${quarter} '${year}`;
  };

  const data = totals.map((t, i) => ({
    name: getQLabel(i),
    balance: t.quarterlyBalance,
    cumulative: t.cumulativeBalance,
  }));

  const locale = LOCALE_MAP[currency] || 'en-US';
  const yAxisFormatter = (value: number) => {
    if (isNaN(value)) return '';
    return new Intl.NumberFormat(locale, { notation: 'compact', compactDisplay: 'short' }).format(value);
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <div className="mb-6">
        <h3 className="text-lg font-bold text-slate-800 font-outfit">Financial Runway Projection</h3>
        <p className="text-xs text-slate-500">Quarterly cashflow vs. Cumulative bank balance</p>
      </div>
      <div className="h-[350px] min-h-[350px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis 
              dataKey="name" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }}
              dy={10}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fontSize: 10, fill: '#94a3b8' }}
              tickFormatter={yAxisFormatter}
            />
            <Tooltip content={<CustomTooltip currency={currency} />} />
            <Legend 
              verticalAlign="top" 
              align="right" 
              iconType="circle"
              wrapperStyle={{ fontSize: '10px', fontWeight: 700, paddingBottom: '20px' }}
            />
            <ReferenceLine y={0} stroke="#94a3b8" strokeWidth={1} />
            
            <Bar 
              name="Quarterly Net" 
              dataKey="balance" 
              radius={[4, 4, 0, 0]}
              barSize={40}
              isAnimationActive={false}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.balance >= 0 ? '#10b981' : '#f43f5e'} />
              ))}
            </Bar>
            
            <Line
              name="Cumulative Cash"
              type="monotone"
              dataKey="cumulative"
              stroke="#E10096"
              strokeWidth={4}
              dot={{ r: 6, fill: '#fff', stroke: '#E10096', strokeWidth: 2 }}
              activeDot={{ r: 8, fill: '#E10096' }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default CashFlowChart;