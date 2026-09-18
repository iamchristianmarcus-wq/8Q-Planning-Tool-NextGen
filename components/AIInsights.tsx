import React from 'react';
import { Sparkles, Server, ShieldCheck, TrendingDown } from 'lucide-react';

interface AIInsightsProps {
  content: string;
}

const AIInsights: React.FC<AIInsightsProps> = ({ content }) => {
  // Helper to extract text between specific headers
  const extractSection = (header: string, nextHeaders: string[]) => {
    // Escape special characters for regex
    const escapeRegExp = (string: string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    
    // Construct regex: Find the header, capture content until one of the next headers or End of String
    const nextPattern = nextHeaders.length > 0 
      ? `(?=${nextHeaders.map(h => `(?:${escapeRegExp(h)})`).join('|')}|$)` 
      : '$';
      
    const pattern = new RegExp(`${escapeRegExp(header)}[\\s\\S]*?${nextPattern}`, 'i');
    const match = content.match(pattern);
    
    if (!match) return null;
    
    // Remove the header itself from the result to get just the body
    let sectionBody = match[0].replace(new RegExp(`^${escapeRegExp(header)}\\s*`, 'i'), '').trim();
    
    // Basic markdown to HTML conversion for strong tags and line breaks
    return sectionBody
      .replace(/\n/g, '<br/>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  };

  const burnRate = extractSection('### 💰 Burn Rate & Runway Analysis', ['### ⚔️', '### ☁️']);
  const strategy = extractSection('### ⚔️ Strategic Allocation Critique', ['### ☁️', '### 💰']);
  const cloud = extractSection('### ☁️ Infrastructure Scaling Plan', ['### 💰', '### ⚔️']);

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="flex items-center gap-3">
        <h2 className="text-2xl font-outfit font-black text-slate-900">AI Strategic Analysis</h2>
        <div className="h-px flex-1 bg-slate-200"></div>
        <div className="px-3 py-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-black rounded-full uppercase shadow-sm flex items-center gap-1">
          <Sparkles size={12} /> Gemini 3 Flash (Free Tier)
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Section 1: Burn Rate */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col hover:shadow-md transition-shadow">
          <div className="bg-rose-50 px-6 py-4 border-b border-rose-100 flex items-center gap-3">
            <div className="p-2 bg-white rounded-lg shadow-sm text-rose-600">
              <TrendingDown size={20} />
            </div>
            <h3 className="font-bold text-rose-900">Burn Rate & Runway</h3>
          </div>
          <div className="p-6 flex-1">
            <div className="prose prose-sm prose-rose text-slate-600 text-[11px] leading-relaxed">
               {burnRate ? (
                 <div dangerouslySetInnerHTML={{ __html: burnRate }} />
               ) : (
                 <span className="italic opacity-50">Generating financial stress test...</span>
               )}
            </div>
          </div>
        </div>

        {/* Section 2: Strategy */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col hover:shadow-md transition-shadow">
          <div className="bg-blue-50 px-6 py-4 border-b border-blue-100 flex items-center gap-3">
            <div className="p-2 bg-white rounded-lg shadow-sm text-blue-600">
              <ShieldCheck size={20} />
            </div>
            <h3 className="font-bold text-blue-900">Strategic Critique</h3>
          </div>
          <div className="p-6 flex-1">
             <div className="prose prose-sm prose-blue text-slate-600 text-[11px] leading-relaxed">
               {strategy ? (
                 <div dangerouslySetInnerHTML={{ __html: strategy }} />
               ) : (
                 <span className="italic opacity-50">Analyzing resource allocation...</span>
               )}
            </div>
          </div>
        </div>

        {/* Section 3: Cloud Advisor */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col hover:shadow-md transition-shadow">
          <div className="bg-amber-50 px-6 py-4 border-b border-amber-100 flex items-center gap-3">
             <div className="p-2 bg-white rounded-lg shadow-sm text-amber-600">
              <Server size={20} />
            </div>
            <h3 className="font-bold text-amber-900">Cloud Scaling</h3>
          </div>
          <div className="p-6 flex-1">
             <div className="prose prose-sm prose-amber text-slate-600 text-[11px] leading-relaxed">
               {cloud ? (
                 <div dangerouslySetInnerHTML={{ __html: cloud }} />
               ) : (
                 <span className="italic opacity-50">Reviewing infrastructure needs...</span>
               )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIInsights;