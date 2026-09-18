import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { RowData, RowCategory, FinancialTotals, CurrencyCode, ProjectPhase, QuarterData, Scenario } from './types';
import FinancialTable from './components/FinancialTable';
import SummaryCards from './components/SummaryCards';
import CashFlowChart from './components/CashFlowChart';
import AIInsights from './components/AIInsights';
import ExportMenu from './components/ExportMenu';
import AuthWidget from './components/AuthWidget';
import LandingPage from './components/LandingPage';
import HelpModal from './components/HelpModal';
import { analyzeFinancials } from './services/geminiService';
import { auth, db } from './lib/firebase';
// Removed modular imports: onAuthStateChanged, User, doc, getDoc, setDoc
import { BrainCircuit, Rocket, Globe, X, Trash2, Activity, ShieldAlert, Copy, Upload, CheckCircle2, HelpCircle, Plus, Calendar as CalendarIcon, Eye, EyeOff } from 'lucide-react';

const SUPPORTED_CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'DKK', 'NOK', 'SEK'];

const INITIAL_ROWS: RowData[] = [
  { id: '1', label: 'Investments (Note/Equity)', category: 'income', values: [2500000, 0, 0, 0, 0, 0, 0, 0] },
  { id: '2', label: 'Federal Grants', category: 'income', values: [0, 125000, 0, 0, 0, 0, 0, 0] },
  { id: '10', label: 'Debt/Loans', category: 'income', values: [0, 0, 0, 0, 0, 0, 0, 0] },
  { id: '3', label: 'Product Sales', category: 'income', values: [0, 0, 0, 0, 360000, 720000, 1500000, 2500000] },
  { id: '4', label: 'People / Payroll', category: 'expense', values: [110000, 125000, 170000, 180000, 225000, 350000, 375000, 400000] },
  { id: '5', label: 'Rent & Office', category: 'expense', values: [0, 15000, 15000, 15000, 27000, 27000, 75000, 75000] },
  { id: '6', label: 'Materials & Equipment', category: 'expense', values: [25000, 270000, 30000, 240000, 1000000, 800000, 100000, 50000] },
  { id: '7', label: 'Cloud & Infrastructure', category: 'expense', values: [5000, 5000, 5000, 10000, 15000, 20000, 25000, 30000] },
  { id: '8', label: 'Key Hires', category: 'milestone', values: ['', 'App Engineer', 'Tech Lead', 'Sales Head', '', '', '', ''] },
  { id: '9', label: 'Product Roadmap', category: 'milestone', values: ['Design', 'Prototype', 'MVP', 'Beta', 'Launch', 'Scale', 'V2', 'Global'] },
];

const App: React.FC = () => {
  // Use any for user to avoid type dependency issues with Compat SDK
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  
  const [masterCurrency, setMasterCurrency] = useState<CurrencyCode>('USD');
  const [activeScenario, setActiveScenario] = useState<Scenario>('base');
  const [activeViews, setActiveViews] = useState<CurrencyCode[]>([]);
  const [exchangeRates, setExchangeRates] = useState<Record<CurrencyCode, number>>({
    USD: 1.0,
    EUR: 0.94,
    DKK: 7.02,
    NOK: 10.85,
    SEK: 10.65,
  });
  
  // New State for Accountant Features
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [showPast, setShowPast] = useState(true);

  const [rows, setRows] = useState<RowData[]>(INITIAL_ROWS.map(r => ({ ...r, stressValues: [...r.values] })));
  const [phases, setPhases] = useState<ProjectPhase[]>(Array(8).fill(ProjectPhase.MVP));
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRates = async () => {
      try {
        const response = await fetch('https://open.er-api.com/v6/latest/USD');
        const data = await response.json();
        if (data && data.rates) {
          setExchangeRates({
            USD: 1.0,
            EUR: data.rates.EUR || 0.94,
            DKK: data.rates.DKK || 7.02,
            NOK: data.rates.NOK || 10.85,
            SEK: data.rates.SEK || 10.65,
          });
        }
      } catch (error) {
        console.error("Failed to fetch exchange rates", error);
      }
    };
    fetchRates();
  }, []);

  const syncToCloud = useCallback(async (data: any) => {
    if (!currentUser) return;
    setIsSaving(true);
    try {
      // Compat SDK Syntax: db.collection('users').doc(id).set(...)
      await db.collection('users').doc(currentUser.uid).set({
        lastModified: new Date().toISOString(),
        settings: { masterCurrency, activeViews, startDate },
        rows: data.rows,
        phases: data.phases
      }, { merge: true });
      setLastSaved(new Date());
    } catch (e) {
      console.error("Cloud sync failed", e);
    } finally {
      setIsSaving(false);
    }
  }, [currentUser, masterCurrency, activeViews, startDate]);

  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!currentUser || authLoading) return;
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(() => {
      syncToCloud({ rows, phases });
    }, 1500);
    return () => {
      if (saveTimeout.current) clearTimeout(saveTimeout.current);
    };
  }, [rows, phases, masterCurrency, activeViews, startDate, currentUser, authLoading, syncToCloud]);

  useEffect(() => {
    // Compat SDK Syntax for Auth Listener
    const unsubscribe = auth.onAuthStateChanged(async (user: any) => {
      setCurrentUser(user);
      if (user) {
        try {
          // Compat SDK Syntax: db.collection('users').doc(id).get()
          const userDoc = await db.collection('users').doc(user.uid).get();
          if (userDoc.exists) {
            const data = userDoc.data();
            if (data?.rows) {
              // Sanitize rows to ensure stressValues exist
              const sanitizedRows = data.rows.map((r: RowData) => ({
                ...r,
                stressValues: r.stressValues || [...r.values]
              }));
              setRows(sanitizedRows);
            }
            if (data?.phases) {
              // Sanitize phases to ensure 8 items
              const sanitizedPhases = [...data.phases];
              while (sanitizedPhases.length < 8) {
                sanitizedPhases.push(ProjectPhase.MVP);
              }
              setPhases(sanitizedPhases);
            }
            if (data?.settings?.masterCurrency) setMasterCurrency(data.settings.masterCurrency);
            if (data?.settings?.activeViews) setActiveViews(data.settings.activeViews);
            if (data?.settings?.startDate) setStartDate(data.settings.startDate);
          }
        } catch (error) {
           console.error("Error fetching user data:", error);
        }
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleResetData = () => {
    if (window.confirm("Are you sure you want to reset all data to defaults? This will overwrite your cloud storage.")) {
      setRows(INITIAL_ROWS.map(r => ({ ...r, stressValues: [...r.values] })));
      setPhases(Array(8).fill(ProjectPhase.MVP));
      setMasterCurrency('USD');
      setActiveScenario('base');
      setActiveViews([]);
      setAiAnalysis(null);
      setStartDate(new Date().toISOString().slice(0, 7));
    }
  };

  const handleCopyBaseToStress = () => {
    if (window.confirm("Copy all Base Case values to Stress Test? This will overwrite your current Stress Test data.")) {
      setRows(prev => prev.map(row => ({
        ...row,
        stressValues: [...row.values]
      })));
    }
  };

  const convert = useCallback((amount: number, from: CurrencyCode, to: CurrencyCode) => {
    return (amount / exchangeRates[from]) * exchangeRates[to];
  }, [exchangeRates]);

  const getTotalsForCurrency = useCallback((currency: CurrencyCode) => {
    let cumulative = 0;
    const totals: FinancialTotals[] = [];

    for (let q = 0; q < 8; q++) {
      let income = 0;
      let expense = 0;

      rows.forEach(row => {
        // Use stress values if scenario is active, otherwise base values
        const valArr = activeScenario === 'stress' ? (row.stressValues || row.values) : row.values;
        const val = Number(valArr[q]) || 0; // Ensure numeric value
        
        // Convert from Master Currency to View Currency
        const convertedVal = convert(val, masterCurrency, currency);
        
        if (row.category === 'income') income += convertedVal;
        if (row.category === 'expense') expense += convertedVal;
      });

      const balance = income - expense;
      cumulative += balance;
      
      // Runway Calculation: Based on current quarter's burn rate
      const avgMonthlyExpense = expense / 3;
      const runway = avgMonthlyExpense > 0 ? cumulative / avgMonthlyExpense : (cumulative > 0 ? 99 : 0);
      
      let risk: 'green' | 'yellow' | 'red' = 'green';
      if (runway < 3) risk = 'red';
      else if (runway <= 6) risk = 'yellow';

      totals.push({
        quarterlyIncome: income,
        quarterlyExpense: expense,
        quarterlyBalance: balance,
        cumulativeBalance: cumulative,
        runwayMonths: runway,
        riskColor: risk
      });
    }
    return totals;
  }, [rows, masterCurrency, convert, activeScenario]);

  const handleCurrencyChange = useCallback((newCurrency: CurrencyCode) => {
    if (newCurrency === masterCurrency) return;
    
    setRows(prev => prev.map(row => {
      if (row.category === 'milestone') return row;
      
      return {
        ...row,
        values: row.values.map(v => {
          const num = Number(v) || 0;
          return Math.round(convert(num, masterCurrency, newCurrency));
        }),
        stressValues: row.stressValues ? row.stressValues.map(v => {
          const num = Number(v) || 0;
          return Math.round(convert(num, masterCurrency, newCurrency));
        }) : undefined
      };
    }));
    setMasterCurrency(newCurrency);
  }, [masterCurrency, convert]);

  const masterTotals = useMemo(() => getTotalsForCurrency(masterCurrency), [getTotalsForCurrency, masterCurrency]);

  const handleUpdateValue = (rowId: string, quarterIdx: number, value: any) => {
    setRows(prev => prev.map(row => {
      if (row.id === rowId) {
        const key = activeScenario === 'stress' ? 'stressValues' : 'values';
        const currentValues = row[key] || [...row.values];
        const newValues = [...currentValues];
        newValues[quarterIdx] = value;
        return { ...row, [key]: newValues };
      }
      return row;
    }));
  };

  const handleUpdateLabel = (rowId: string, newLabel: string) => {
    setRows(prev => prev.map(row => row.id === rowId ? { ...row, label: newLabel } : row));
  };

  const addRow = (category: RowCategory) => {
    const defaultVals = category === 'milestone' ? Array(8).fill('') : Array(8).fill(0);
    const newRow: RowData = {
      id: Math.random().toString(36).substr(2, 9),
      label: `New ${category.charAt(0).toUpperCase() + category.slice(1)} Item`,
      category,
      values: [...defaultVals],
      stressValues: [...defaultVals]
    };
    setRows([...rows, newRow]);
  };

  const deleteRow = (rowId: string) => {
    if (window.confirm("Delete this row?")) {
      setRows(rows.filter(r => r.id !== rowId));
    }
  };

  const runAnalysis = async () => {
    setIsAnalyzing(true);
    setAiError(null);
    try {
      // Helper to calculate date for a quarter index
      const getQDate = (idx: number) => {
        const date = new Date(startDate);
        date.setMonth(date.getMonth() + (idx * 3));
        return `Q${Math.floor(date.getMonth() / 3) + 1} ${date.getFullYear()}`;
      };

      const formattedForAi = Array.from({ length: 8 }, (_, i) => ({
        id: i + 1,
        label: getQDate(i),
        phase: phases[i],
        income: rows.filter(r => r.category === 'income').reduce((acc, r) => ({ 
          ...acc, 
          [r.label]: (activeScenario === 'stress' ? (r.stressValues?.[i] ?? r.values[i]) : r.values[i]) 
        }), {}),
        expenses: rows.filter(r => r.category === 'expense').reduce((acc, r) => ({ 
          ...acc, 
          [r.label]: (activeScenario === 'stress' ? (r.stressValues?.[i] ?? r.values[i]) : r.values[i]) 
        }), {}),
        milestones: rows.filter(r => r.category === 'milestone').reduce((acc, r) => ({ 
          ...acc, 
          [r.label]: (activeScenario === 'stress' ? (r.stressValues?.[i] ?? r.values[i]) : r.values[i]) 
        }), {}),
      }));
      const result = await analyzeFinancials(formattedForAi as QuarterData[]);
      setAiAnalysis(result);
    } catch (err: any) {
      console.error("AI Analysis failed:", err);
      setAiError(err.message || "Failed to generate AI insights.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#E10096] to-[#58027B] flex items-center justify-center animate-bounce shadow-xl">
          <span className="text-white font-black text-2xl">8Q</span>
        </div>
        <div className="flex items-center gap-2 text-slate-400 font-bold text-sm tracking-widest uppercase">
          <div className="animate-spin h-4 w-4 border-2 border-[#E10096] border-t-transparent rounded-full" />
          Securing Session...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LandingPage />;
  }

  return (
    <div className={`min-h-screen pb-20 transition-colors duration-500 ${activeScenario === 'stress' ? 'bg-rose-50/40' : 'bg-slate-50'}`}>
      <HelpModal isOpen={showHelp} onClose={() => setShowHelp(false)} />
      
      <header className={`sticky top-0 z-40 bg-white border-b px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow-sm transition-all duration-300 ${activeScenario === 'stress' ? 'border-rose-200' : 'border-slate-200'}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#E10096] to-[#58027B] flex items-center justify-center text-white font-bold text-xl shadow-lg">8Q</div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 leading-tight font-outfit">Dynamic Operating Planner</h1>
              <button onClick={() => setShowHelp(true)} className="text-slate-400 hover:text-[#E10096] transition-colors" title="Guide & Help">
                <HelpCircle size={16} />
              </button>
            </div>
            <div className="flex items-center gap-4 mt-0.5">
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 font-bold uppercase tracking-wider">Currency:</span>
                <select 
                  value={masterCurrency}
                  onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                  className="text-[11px] font-bold text-[#E10096] bg-transparent border-none p-0 focus:ring-0 cursor-pointer outline-none"
                >
                  {SUPPORTED_CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              {/* Start Date Picker */}
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 hover:border-[#E10096]/50 transition-all">
                <CalendarIcon size={10} className="text-slate-400" />
                <span className="text-[10px] font-bold text-slate-500 uppercase">Start:</span>
                <input 
                  type="month" 
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="text-[10px] font-bold text-slate-700 bg-transparent border-none p-0 focus:ring-0 cursor-pointer outline-none w-[90px]"
                />
              </div>

              {/* Add View Dropdown Button */}
              <div className="relative group">
                  <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 hover:border-[#E10096]/50 hover:bg-[#E10096]/5 transition-all cursor-pointer">
                    <Plus size={10} className="text-slate-400 group-hover:text-[#E10096]" />
                    <span className="text-[10px] font-bold text-slate-500 group-hover:text-[#E10096]">Multi Currency</span>
                  </div>
                  <select
                      value=""
                      onChange={(e) => {
                         const val = e.target.value as CurrencyCode;
                         if (val && !activeViews.includes(val)) {
                           setActiveViews([...activeViews, val]);
                         }
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  >
                      <option value="" disabled>Select Currency...</option>
                      {SUPPORTED_CURRENCIES.map(c => (
                        <option key={c} value={c} disabled={c === masterCurrency || activeViews.includes(c as CurrencyCode)}>
                          {c}
                        </option>
                      ))}
                  </select>
              </div>

              <div className="w-px h-3 bg-slate-200 mx-1"></div>

              <div className="flex items-center gap-1.5 bg-slate-100 p-0.5 rounded-lg border border-slate-200" title="Switch between Plan A (Base) and a Hypothetical Scenario (Stress)">
                <button
                  onClick={() => setActiveScenario('base')}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-black transition-all ${activeScenario === 'base' ? 'bg-white text-[#E10096] shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  <Activity size={10} />
                  BASE CASE
                </button>
                <button
                  onClick={() => setActiveScenario('stress')}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-black transition-all ${activeScenario === 'stress' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-400 hover:text-rose-400'}`}
                >
                  <ShieldAlert size={10} />
                  STRESS TEST
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Collapse Past Toggle */}
          <button
            onClick={() => setShowPast(!showPast)}
            className={`p-2 rounded-lg transition-all border ${showPast ? 'text-slate-400 border-slate-200 bg-white' : 'text-purple-600 border-purple-200 bg-purple-50'}`}
            title={showPast ? "Collapse Past Quarters" : "Show All Quarters"}
          >
             {showPast ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>

          <div 
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg cursor-help hidden md:flex"
            title="Your data is automatically saved to the secure cloud."
          >
             {isSaving ? (
               <div className="flex items-center gap-2 text-[10px] font-bold text-[#E10096] animate-pulse">
                 <Upload size={14} />
                 Cloud Syncing...
               </div>
             ) : (
               <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-600">
                 <CheckCircle2 size={14} />
                 Last Sync: {lastSaved ? lastSaved.toLocaleTimeString() : 'Up to date'}
               </div>
             )}
          </div>

          {activeScenario === 'stress' && (
            <button 
              onClick={handleCopyBaseToStress}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 text-[10px] font-black hover:bg-rose-100 transition-all shadow-sm"
              title="Copy all values from Base Case to current Stress Test"
            >
              <Copy size={14} />
              COPY FROM BASE
            </button>
          )}

          <ExportMenu 
            rows={rows} 
            totals={masterTotals} 
            currency={masterCurrency} 
            activeScenario={activeScenario} 
          />

          <button 
            onClick={handleResetData}
            title="Reset Data"
            className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
          >
            <Trash2 size={20} />
          </button>
          
          <AuthWidget />

          <button
            onClick={runAnalysis}
            disabled={isAnalyzing}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-xs transition-all shadow-md disabled:opacity-50 tracking-wider uppercase ${activeScenario === 'stress' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#E10096] hover:bg-[#c00080]'} text-white ml-2`}
          >
            {isAnalyzing ? <div className="animate-spin h-3 w-3 border-2 border-white border-t-transparent rounded-full" /> : <BrainCircuit size={16} />}
            AI Insights
          </button>
        </div>
      </header>

      {activeScenario === 'stress' && (
        <div className="bg-rose-600 text-white text-center py-1.5 text-[9px] font-black tracking-[0.2em] uppercase animate-pulse sticky top-[73px] z-30 shadow-md">
          Simulation Active: Applying Worst-Case Assumptions
        </div>
      )}

      <main className="max-w-[1600px] mx-auto px-6 pt-8 space-y-8">
        <SummaryCards totals={masterTotals} currency={masterCurrency} />
        <CashFlowChart totals={masterTotals} currency={masterCurrency} startDate={startDate} />

        {/* Removed overflow-hidden from this container to prevent clipping tooltips */}
        <div className={`bg-white rounded-2xl shadow-sm border transition-all duration-300 ${activeScenario === 'stress' ? 'border-rose-200 ring-4 ring-rose-500/5' : 'border-slate-200'}`}>
          <div className={`p-4 border-b flex items-center justify-between ${activeScenario === 'stress' ? 'bg-rose-50/50 border-rose-100' : 'bg-slate-50/50 border-slate-100'}`}>
            <h2 className={`font-outfit font-bold flex items-center gap-2 ${activeScenario === 'stress' ? 'text-rose-800' : 'text-slate-800'}`}>
              <Rocket size={18} className={activeScenario === 'stress' ? 'text-rose-600' : 'text-[#E10096]'} />
              {activeScenario === 'stress' ? 'Scenario: Worst Case' : 'Scenario: Base Case'} — Operational Dashboard
            </h2>
            <div className="flex items-center gap-2">
               <span className="text-[10px] font-black text-slate-400 bg-slate-100 px-2 py-1 rounded uppercase tracking-tighter">Unit: {masterCurrency}</span>
               {activeScenario === 'stress' && (
                <span className="text-[10px] font-black text-rose-500 bg-rose-100 px-2 py-1 rounded uppercase animate-bounce">Stress Active</span>
               )}
            </div>
          </div>
          <FinancialTable 
            rows={rows}
            phases={phases}
            setPhases={setPhases}
            onUpdateValue={handleUpdateValue}
            onUpdateLabel={handleUpdateLabel}
            onAddRow={addRow}
            onDeleteRow={deleteRow}
            totals={masterTotals}
            currency={masterCurrency}
            masterCurrency={masterCurrency}
            convert={convert}
            isMaster={true}
            activeScenario={activeScenario}
            startDate={startDate}
            showPast={showPast}
          />
        </div>

        {activeViews.map(viewCurrency => (
          <div key={viewCurrency} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden relative group animate-in slide-in-from-left-4">
            <button 
              onClick={() => setActiveViews(activeViews.filter(v => v !== viewCurrency))}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-100 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity z-10"
            >
              <X size={14} />
            </button>
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h2 className="font-outfit font-bold text-slate-600 flex items-center gap-2">
                <Globe size={18} className="text-slate-400" />
                Multi-Currency Projection ({viewCurrency})
              </h2>
            </div>
            <FinancialTable 
              rows={rows}
              phases={phases}
              setPhases={() => {}}
              onUpdateValue={() => {}}
              onUpdateLabel={() => {}}
              onAddRow={() => {}}
              onDeleteRow={() => {}}
              totals={getTotalsForCurrency(viewCurrency)}
              currency={viewCurrency}
              masterCurrency={masterCurrency}
              convert={convert}
              isMaster={false}
              activeScenario={activeScenario}
              startDate={startDate}
              showPast={showPast}
            />
          </div>
        ))}

        {aiError && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-4 flex items-start justify-between gap-3 text-sm shadow-sm animate-in fade-in duration-300">
            <div>
              <p className="font-bold flex items-center gap-1.5 text-amber-900">
                <span>AI Insights Notice</span>
              </p>
              <p className="text-xs text-amber-800 mt-1">{aiError}</p>
              <p className="text-[11px] text-amber-700 mt-2 leading-relaxed">
                Tip: You can use a free-tier Gemini API key from <a href="https://aistudio.google.com" target="_blank" rel="noreferrer" className="underline font-bold">Google AI Studio</a>. Set <code className="bg-amber-100 px-1 py-0.5 rounded font-mono font-bold">GEMINI_API_KEY</code> in <strong>Settings &gt; Secrets</strong> to activate free AI analysis.
              </p>
            </div>
            <button 
              onClick={() => setAiError(null)} 
              className="text-amber-500 hover:text-amber-700 p-1 rounded-lg transition-colors"
              title="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {aiAnalysis && <AIInsights content={aiAnalysis} />}
      </main>
    </div>
  );
};

export default App;