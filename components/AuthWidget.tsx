import React, { useEffect, useState } from 'react';
import { auth, signInWithGoogle, logout } from '../lib/firebase';
import { LogIn, LogOut } from 'lucide-react';

const AuthWidget: React.FC = () => {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((u: any) => setUser(u));
    return () => unsubscribe();
  }, []);

  if (!user) {
    return (
      <button onClick={signInWithGoogle} className="bg-slate-900 text-white px-3 py-1.5 rounded text-xs font-bold flex items-center gap-2 hover:bg-slate-800 transition-colors">
        <LogIn size={14} /> Sign In
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3 pl-3 border-l border-slate-200 auth-widget">
      <div className="flex flex-col items-end hidden sm:flex">
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="text-[11px] font-black text-slate-900 leading-none">{user.displayName || 'User'}</span>
        </div>
        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-tighter">{user.email}</span>
      </div>
      
      <div className="relative group">
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'User'}
            className="w-9 h-9 rounded-full border-2 border-white shadow-[0_0_10px_rgba(0,0,0,0.05)] ring-1 ring-slate-100"
          />
        ) : (
          <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200">
            <span className="text-[10px] font-bold">U</span>
          </div>
        )}
      </div>

      <button
        onClick={() => {
          if (window.confirm("Sign out of your session?")) {
            logout();
          }
        }}
        className="px-3 py-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all border border-slate-200 text-[10px] font-black uppercase"
      >
        <div className="flex items-center gap-2">
           <LogOut size={14} />
           <span className="hidden sm:inline">Sign Out</span>
        </div>
      </button>
    </div>
  );
};

export default AuthWidget;