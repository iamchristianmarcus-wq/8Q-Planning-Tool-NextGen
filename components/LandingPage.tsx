import React, { useState } from 'react';
import { signInWithGoogle, auth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from '../lib/firebase';
import { ShieldCheck, Cloud, Sparkles, LayoutDashboard, Mail, Key, ChevronRight, TrendingUp, Wallet, Calendar, AlertTriangle, ExternalLink } from 'lucide-react';
import { ComposedChart, Line, Bar, ResponsiveContainer, Cell } from 'recharts';

const LandingPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error(error);
      // Alert is handled in lib/firebase.ts for specific errors
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (authMode === 'register') {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error: any) {
      console.error(error);
      alert(error.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  // Mock Data for the visualization
  const mockData = [
    { name: 'Q1', net: 150000, cash: 150000 },
    { name: 'Q2', net: -40000, cash: 110000 },
    { name: 'Q3', net: -55000, cash: 55000 },
    { name: 'Q4', net: 80000, cash: 135000 },
    { name: 'Q5', net: -20000, cash: 115000 },
    { name: 'Q6', net: 45000, cash: 160000 },
    { name: 'Q7', net: 90000, cash: 250000 },
    { name: 'Q8', net: 120000, cash: 370000 },
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFD] text-slate-900 font-inter overflow-x-hidden selection:bg-[#E10096]/10">
      {/* Decorative background elements - Minimal Nordic Style */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-[#E10096]/3 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-5%] left-[-5%] w-[500px] h-[500px] bg-slate-200/20 rounded-full blur-[100px]" />
      </div>

      {/* Navigation */}
      <nav className="relative z-50 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white font-black text-sm">8Q</div>
          <span className="font-outfit font-bold tracking-tight text-lg">Operating Planner</span>
        </div>
        <div className="flex items-center gap-8">
          <a 
            href="https://www.itunextgen.dk/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-sm font-bold px-5 py-2.5 bg-[#E10096] text-white rounded-full hover:bg-[#c00080] transition-all shadow-sm flex items-center gap-2 group"
          >
            Visit ITU NextGen
            <ExternalLink size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </a>
        </div>
      </nav>

      <main className="relative z-10 max-w-7xl mx-auto px-8 pt-12 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
          
          {/* Hero Content */}
          <div className="lg:col-span-7 space-y-12">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full text-[10px] font-black uppercase tracking-widest text-slate-500">
                <Sparkles size={12} className="text-[#E10096]" /> Built by Founders, for Founders
              </div>
              <h1 className="text-6xl md:text-7xl font-outfit font-black leading-[1.05] tracking-tight text-slate-900">
                The Blueprint for <br />
                {/* Updated Gradient: #E10086 -> #5B027B -> #43CDBE */}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#E10086] via-[#5B027B] to-[#43CDBE]">Global Scalability.</span>
              </h1>
              <p className="text-lg text-slate-500 max-w-xl leading-relaxed font-medium">
                Turn financial complexity into operational confidence. Interactively map your budgets and milestones, stress-test your funding strategy, and get the sharp insights you need to navigate your next 24 months.
              </p>
            </div>

            {/* Dashboard Preview Mockup (Live React Component) */}
            <div className="relative group perspective-[2000px]">
              <div className="absolute -inset-1 bg-gradient-to-r from-slate-100 to-[#E10096]/10 rounded-[24px] blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
              
              {/* The Window Frame */}
              <div className="relative bg-slate-50 border border-slate-200 rounded-[16px] shadow-2xl overflow-hidden aspect-[16/10] flex flex-col transform transition-transform duration-700 hover:scale-[1.01] hover:rotate-x-1">
                
                {/* Browser Toolbar */}
                <div className="h-8 bg-white border-b border-slate-200 flex items-center px-4 gap-2 sticky top-0 z-20">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                  </div>
                  <div className="ml-4 flex-1 max-w-sm h-5 bg-slate-100 rounded-md flex items-center px-2 text-[10px] text-slate-400 font-medium">
                    8q.nextgen-itu.dk/dashboard/v2
                  </div>
                </div>

                {/* App Content */}
                <div className="flex-1 overflow-hidden p-4 flex flex-col gap-4">
                  
                  {/* App Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <div className="w-7 h-7 bg-gradient-to-br from-[#E10096] to-[#58027B] rounded-lg flex items-center justify-center text-white text-[10px] font-black shadow-sm">8Q</div>
                       <div>
                         <div className="text-xs font-bold text-slate-900">Operating Planner</div>
                         <div className="text-[9px] text-slate-400 font-medium">Base Case Scenario</div>
                       </div>
                    </div>
                    <div className="flex gap-2">
                      <div className="h-6 px-2 bg-white border border-slate-200 rounded-md text-[9px] font-bold text-slate-600 flex items-center">USD ($)</div>
                      <div className="h-6 px-2 bg-[#E10096] rounded-md text-[9px] font-bold text-white flex items-center shadow-sm gap-1">
                        <Sparkles size={10} /> AI Analysis
                      </div>
                    </div>
                  </div>

                  {/* Summary Cards */}
                  <div className="grid grid-cols-4 gap-3">
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="p-1 bg-[#E10096]/10 rounded-md text-[#E10096]"><Wallet size={12} /></div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase">Balance</span>
                      </div>
                      <div className="text-sm font-black text-emerald-600">$370k</div>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="p-1 bg-slate-100 rounded-md text-slate-500"><Calendar size={12} /></div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase">Runway</span>
                      </div>
                      <div className="text-sm font-black text-slate-800">14 Mo</div>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="p-1 bg-emerald-100 rounded-md text-emerald-600"><TrendingUp size={12} /></div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase">Burn</span>
                      </div>
                      <div className="text-sm font-black text-slate-800">$42k</div>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm">
                      <div className="flex items-center gap-2 mb-1">
                         <div className="p-1 bg-emerald-100 rounded-md text-emerald-600"><AlertTriangle size={12} /></div>
                         <span className="text-[9px] font-bold text-slate-400 uppercase">Risk</span>
                      </div>
                      <div className="text-sm font-black text-emerald-600">LOW</div>
                    </div>
                  </div>

                  {/* Chart Area */}
                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex-1 flex flex-col">
                    <div className="flex items-center justify-between mb-2">
                       <div className="text-[10px] font-bold text-slate-700">Financial Runway Projection</div>
                       <div className="flex gap-2">
                          <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-400"></div><span className="text-[8px] text-slate-400 font-bold">Net +</span></div>
                          <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-rose-400"></div><span className="text-[8px] text-slate-400 font-bold">Net -</span></div>
                       </div>
                    </div>
                    <div className="flex-1 min-h-[100px] w-full">
                       <ResponsiveContainer width="100%" height="100%">
                         <ComposedChart data={mockData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                           <Bar dataKey="net" barSize={24} radius={[3, 3, 0, 0]}>
                             {mockData.map((entry, index) => (
                               <Cell key={`cell-${index}`} fill={entry.net >= 0 ? '#10b981' : '#f43f5e'} opacity={0.8} />
                             ))}
                           </Bar>
                           <Line type="monotone" dataKey="cash" stroke="#E10096" strokeWidth={3} dot={{r: 2, fill: 'white', stroke:'#E10096'}} />
                         </ComposedChart>
                       </ResponsiveContainer>
                    </div>
                  </div>
                  
                  {/* Table Hint */}
                  <div className="bg-white rounded-t-xl border-x border-t border-slate-200 p-2 mt-[-8px]">
                     <div className="flex items-center gap-2 mb-2">
                        <div className="h-2 w-20 bg-slate-100 rounded-full"></div>
                        <div className="h-2 w-8 bg-slate-50 rounded-full"></div>
                     </div>
                     <div className="space-y-1.5">
                        <div className="flex gap-2"><div className="w-16 h-1.5 bg-slate-100 rounded-full"/><div className="flex-1 h-1.5 bg-slate-50 rounded-full"/></div>
                        <div className="flex gap-2"><div className="w-16 h-1.5 bg-slate-100 rounded-full"/><div className="flex-1 h-1.5 bg-slate-50 rounded-full"/></div>
                     </div>
                  </div>

                </div>
                
                {/* Overlay Gradient for depth */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-50/50 via-transparent to-transparent pointer-events-none" />
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pt-8 border-t border-slate-100">
              <div className="space-y-1">
                <div className="text-xl font-bold font-outfit">8 Quarters</div>
                <div className="text-[10px] font-black uppercase text-slate-400">Total Horizon</div>
              </div>
              <div className="space-y-1">
                <div className="text-xl font-bold font-outfit">Secure Cloud</div>
                <div className="text-[10px] font-black uppercase text-slate-400">Data Privacy</div>
              </div>
              <div className="space-y-1">
                <div className="text-xl font-bold font-outfit">Multi-Currency</div>
                <div className="text-[10px] font-black uppercase text-slate-400">Global Ready</div>
              </div>
              <div className="space-y-1">
                <div className="text-xl font-bold font-outfit">AI Guided</div>
                <div className="text-[10px] font-black uppercase text-slate-400">Powered by Gemini</div>
              </div>
            </div>
          </div>

          {/* Auth Sidebar Card */}
          <div id="auth-card" className="lg:col-span-5 sticky top-24">
            <div className="bg-white rounded-[32px] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] border border-slate-100 p-10 space-y-8">
              <div className="space-y-2 text-center">
                <h2 className="text-2xl font-black font-outfit tracking-tight">Secure Access</h2>
                <p className="text-sm text-slate-400 font-medium uppercase tracking-widest">Enterprise-Grade Planning</p>
              </div>

              {/* Login/Register Tabs */}
              <div className="flex p-1 bg-slate-100 rounded-xl">
                <button 
                  onClick={() => setAuthMode('login')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Login
                </button>
                <button 
                  onClick={() => setAuthMode('register')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${authMode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Register
                </button>
              </div>

              <div className="space-y-4">
                <button
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-3 py-4 px-6 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-all group disabled:opacity-50"
                >
                  {loading ? (
                    <div className="animate-spin h-5 w-5 border-2 border-[#E10096] border-t-transparent rounded-full" />
                  ) : (
                    <>
                      <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
                      <span className="text-slate-900 font-bold text-sm">Continue with Google</span>
                    </>
                  )}
                </button>

                <div className="relative py-4 flex items-center">
                  <div className="flex-grow border-t border-slate-100"></div>
                  <span className="flex-shrink mx-4 text-[10px] font-black text-slate-300 uppercase tracking-widest">or use email</span>
                  <div className="flex-grow border-t border-slate-100"></div>
                </div>

                <form onSubmit={handleEmailAuth} className="space-y-4">
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="email" 
                      placeholder="Email Address" 
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-[#E10096]/20 focus:bg-white outline-none transition-all text-sm font-medium" 
                    />
                  </div>
                  <div className="relative">
                    <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="password" 
                      placeholder="Password" 
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-12 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-[#E10096]/20 focus:bg-white outline-none transition-all text-sm font-medium" 
                    />
                  </div>
                  <button 
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all flex items-center justify-center gap-2 group"
                  >
                    {authMode === 'register' ? 'Create Account' : 'Sign In'}
                    <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </form>
              </div>

              <div className="space-y-6 pt-6 border-t border-slate-100">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="text-emerald-500 mt-1 flex-shrink-0" size={18} />
                  <div>
                    <h4 className="text-xs font-black uppercase text-slate-800 tracking-tight">University Trusted</h4>
                    <p className="text-[11px] text-slate-400 font-medium">Built to meet the security standards of leading Northern European academic institutions.</p>
                  </div>
                </div>
              </div>

              <p className="text-center text-[10px] text-slate-400 font-bold uppercase tracking-widest pt-4">
                © 2026 ITU NextGen Innovation & Startup Hub
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Feature Section */}
      <section id="features" className="bg-slate-50 border-t border-slate-200 py-24 relative z-10">
        <div className="max-w-7xl mx-auto px-8 grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-[#E10096]">
              <LayoutDashboard size={24} />
            </div>
            <h3 className="text-xl font-bold font-outfit">Dynamic Grids</h3>
            <p className="text-sm text-slate-500 leading-relaxed font-medium">
              Flexible 8-quarter financial modeling. Edit labels, categories, and phases with a UI that feels like a native desktop application.
            </p>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-emerald-600">
              <Cloud size={24} />
            </div>
            <h3 className="text-xl font-bold font-outfit">Cloud-Sync</h3>
            <p className="text-sm text-slate-500 leading-relaxed font-medium">
              Every change is automatically persisted to our secure cloud. Access your models from any device, anytime.
            </p>
          </div>
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center text-blue-600">
              <Sparkles size={24} />
            </div>
            <h3 className="text-xl font-bold font-outfit">AI Strategic Insight</h3>
            <p className="text-sm text-slate-500 leading-relaxed font-medium">
              Get an expert second opinion. Gemini 3 Pro analyzes your burn rate, strategy, and infrastructure needs in real-time.
            </p>
          </div>
        </div>
      </section>

      {/* Trust Banner */}
      <footer className="bg-white py-12 border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-8 flex flex-col md:flex-row items-center justify-between gap-8">
           <div className="flex items-center gap-6 opacity-40 grayscale hover:grayscale-0 transition-all">
             <span className="text-xs font-black uppercase tracking-[0.2em] text-slate-900">Developed with precision in Copenhagen, Denmark</span>
           </div>
           <div className="flex items-center gap-4 text-slate-400 hover:text-slate-900 transition-colors cursor-pointer opacity-80 hover:opacity-100">
             <img 
               src="https://i.ibb.co/6P01wD6/ITU-Next-Gen-Innovation-startup-hub-Logo-RGB.png" 
               alt="ITU NextGen Logo" 
               className="h-8 w-auto"
             />
           </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;