import React from 'react';
import { X, Cloud, ShieldAlert, Activity, Sparkles } from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-xl font-black font-outfit text-slate-800">Dashboard Guide</h2>
          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="p-8 grid gap-8">
          
          {/* Cloud Sync Section */}
          <div className="flex gap-5">
            <div className="flex-shrink-0 w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
              <Cloud size={24} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 mb-1">Cloud Auto-Sync</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                We automatically save your progress to a secure database every time you make a change. 
                Look for the <span className="text-emerald-600 font-bold text-xs">Last Sync</span> indicator in the header. 
                You can close your browser and log back in from any device to resume planning.
              </p>
            </div>
          </div>

          {/* Scenarios Section */}
          <div className="flex gap-5">
            <div className="flex-shrink-0 w-12 h-12 bg-rose-100 text-rose-600 rounded-xl flex items-center justify-center">
              <div className="relative">
                <ShieldAlert size={24} />
                <Activity size={12} className="absolute -bottom-1 -right-1 bg-white rounded-full text-rose-600" />
              </div>
            </div>
            <div>
              <h3 className="font-bold text-slate-900 mb-1">Base Case vs. Stress Test</h3>
              <p className="text-sm text-slate-500 leading-relaxed mb-2">
                Use the toggle in the header to switch realities:
              </p>
              <ul className="space-y-2">
                <li className="text-xs flex items-start gap-2">
                  <span className="font-black text-[#E10096] bg-slate-100 px-1.5 rounded">BASE CASE</span>
                  <span className="text-slate-500">Your primary operating plan. This is your "Plan A".</span>
                </li>
                <li className="text-xs flex items-start gap-2">
                  <span className="font-black text-rose-600 bg-rose-100 px-1.5 rounded">STRESS TEST</span>
                  <span className="text-slate-500">A safe sandbox to simulate worst-case scenarios (e.g., 50% revenue drop). Changing numbers here <strong>does not affect</strong> your Base Case.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* AI Section */}
          <div className="flex gap-5">
            <div className="flex-shrink-0 w-12 h-12 bg-[#E10096]/10 text-[#E10096] rounded-xl flex items-center justify-center">
              <Sparkles size={24} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 mb-1">Gemini AI Analyst</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Click the <span className="font-bold text-[#E10096]">AI INSIGHTS</span> button to have Google's Gemini 3 Pro model analyze your current grid. 
                It will point out cash flow risks, suggest cloud infrastructure based on your growth stage, and critique your spending strategy.
              </p>
            </div>
          </div>

        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button 
            onClick={onClose}
            className="px-6 py-2.5 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};

export default HelpModal;