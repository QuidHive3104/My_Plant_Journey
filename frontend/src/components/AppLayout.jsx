import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function AppLayout({ children }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen pb-24 relative overflow-x-hidden">
      
      {/* 🟢 MAIN CONTENT AREA (Renders the page you are on) */}
      <main>{children}</main>

      {/* 🟢 GLOBAL MENU BUTTON (Top Right) */}
      <button 
        onClick={() => setIsMenuOpen(true)} 
        className="fixed top-6 right-6 z-40 text-3xl text-brand-dark/70 hover:text-brand-dark transition drop-shadow-sm"
      >
        ☰
      </button>

      {/* 🟢 SLIDING MENU OVERLAY (Darkens background) */}
      {isMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setIsMenuOpen(false)} 
        />
      )}

      {/* 🟢 SLIDING MENU PANEL */}
      <div 
        className={`fixed top-0 right-0 h-full w-72 bg-brand-bg/90 backdrop-blur-xl border-l border-white/50 shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${isMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="p-6 flex flex-col h-full">
          <button onClick={() => setIsMenuOpen(false)} className="self-end text-2xl text-brand-dark mb-6 hover:text-brand-primary transition">✕</button>
          
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-2xl shadow-sm border border-brand-dark/10">🪴</div>
            <div>
              <h2 className="font-bold text-brand-dark text-lg">Your Garden</h2>
              <p className="text-xs text-brand-text/70 font-medium">Free Plan</p>
            </div>
          </div>

          <div className="flex flex-col gap-2 font-bold text-brand-dark">
            <Link to="/settings" onClick={() => setIsMenuOpen(false)} className="p-3 rounded-xl hover:bg-white/50 transition flex items-center gap-3">
              <span>⚙️</span> Settings
            </Link>
            <Link to="/qna" onClick={() => setIsMenuOpen(false)} className="p-3 rounded-xl hover:bg-white/50 transition flex items-center gap-3">
              <span>❓</span> Help & QnA
            </Link>
            <Link to="/care-guide" onClick={() => setIsMenuOpen(false)} className="p-3 rounded-xl hover:bg-white/50 transition flex items-center gap-3">
              <span>📖</span> Care Guide
            </Link>
          </div>

          <div className="mt-auto">
            <button className="w-full bg-brand-primary text-white font-bold py-3 rounded-xl shadow-lg hover:opacity-90 transition">
              Upgrade to Premium
            </button>
          </div>
        </div>
      </div>

      {/* 🟢 BOTTOM NAVIGATION BAR */}
      <nav className="fixed bottom-0 w-full bg-brand-dark text-white z-40 rounded-t-[2rem] shadow-[0_-10px_20px_rgba(0,0,0,0.1)] pb-safe">
        <div className="flex justify-around items-center h-20 px-2 relative max-w-lg mx-auto">
          
          {/* 1. Community */}
          <Link to="/community" className={`flex flex-col items-center justify-center w-16 h-full gap-1 transition ${location.pathname === '/community' ? 'text-brand-primary' : 'text-white/60 hover:text-white'}`}>
            <span className="text-2xl">👥</span>
            <span className="text-[10px] font-bold">Community</span>
          </Link>

          {/* 2. AI (Dr. Plant) */}
          <Link to="/dr-plant" className={`flex flex-col items-center justify-center w-16 h-full gap-1 transition ${location.pathname === '/dr-plant' ? 'text-brand-primary' : 'text-white/60 hover:text-white'}`}>
            <span className="text-2xl">🤖</span>
            <span className="text-[10px] font-bold">Dr. Plant</span>
          </Link>

          {/* 3. HOME (CENTER BIG BUTTON) */}
          <div className="relative -top-6 flex justify-center w-16">
            <Link 
              to="/home"
              className="w-16 h-16 rounded-full bg-brand-primary border-[5px] border-brand-bg flex items-center justify-center text-brand-dark shadow-lg hover:scale-105 transition"
            >
              <span className="text-2xl">🏠</span>
            </Link>
          </div>

          {/* 4. E-Garden */}
          <Link to="/E-Garden" className={`flex flex-col items-center justify-center w-16 h-full gap-1 transition ${location.pathname.includes('/E-Garden') ? 'text-brand-primary' : 'text-white/60 hover:text-white'}`}>
            <span className="text-2xl">🌱</span>
            <span className="text-[10px] font-bold">Garden</span>
          </Link>

          {/* 5. Profile */}
          <Link to="/profile" className={`flex flex-col items-center justify-center w-16 h-full gap-1 transition ${location.pathname === '/profile' ? 'text-brand-primary' : 'text-white/60 hover:text-white'}`}>
            <span className="text-2xl">👤</span>
            <span className="text-[10px] font-bold">Profile</span>
          </Link>

        </div>
      </nav>
    </div>
  );
}