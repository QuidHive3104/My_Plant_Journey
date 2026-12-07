import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

export default function AppLayout({ children }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen pb-24 relative overflow-x-hidden">
      
      {/* 🟢 MAIN CONTENT AREA (Renders the page you are on) */}
      <main>{children}</main>

      {/* 🟢 SLIDING MENU (Yours, restyled to use theme colors) */}
      {isMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 transition-opacity"
          onClick={() => setIsMenuOpen(false)} 
        />
      )}

      <div 
        className={`fixed top-0 right-0 h-full w-64 bg-brand-bg/90 backdrop-blur-xl border-l border-white/50 shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${isMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="p-6 flex flex-col h-full">
          <button onClick={() => setIsMenuOpen(false)} className="self-end text-2xl text-brand-dark mb-6">✕</button>
          
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-2xl shadow-sm">🪴</div>
            <div>
              <h2 className="font-bold text-brand-dark">Your Garden</h2>
              <p className="text-xs text-brand-text/70">Manage your plants</p>
            </div>
          </div>

          <div className="flex flex-col gap-2 font-medium text-brand-dark">
            <Link to="/care-guide" className="p-3 rounded-xl hover:bg-white/40 transition">Care Guide</Link>
            <Link to="/discover" className="p-3 rounded-xl hover:bg-white/40 transition">Discover</Link>
            <Link to="/community" className="p-3 rounded-xl hover:bg-white/40 transition">Community</Link>
            <Link to="/settings" className="p-3 rounded-xl hover:bg-white/40 transition">Settings</Link>
          </div>

          <div className="mt-auto">
            <button className="w-full bg-brand-primary text-white font-bold py-3 rounded-xl shadow-lg hover:opacity-90 transition">
              Upgrade Plan
            </button>
          </div>
        </div>
      </div>

      {/* 🟢 BOTTOM NAVIGATION BAR (From Dasneem's design) */}
      <nav className="fixed bottom-0 w-full bg-brand-dark text-white z-40 rounded-t-3xl shadow-[0_-10px_20px_rgba(0,0,0,0.1)] pb-safe">
        <div className="flex justify-around items-center h-20 px-4 relative">
          
          {/* Home Icon */}
          <Link to="/home" className={`text-2xl ${location.pathname === '/home' ? 'opacity-100' : 'opacity-50'}`}>
            🏠
          </Link>

          {/* Search Icon (Placeholder for E-Garden) */}
          <Link to="/E-Garden" className={`text-2xl ${location.pathname.includes('/E-Garden') ? 'opacity-100' : 'opacity-50'}`}>
            🔍
          </Link>

          {/* CENTER AI BUTTON (Dr. Plant) */}
          <div className="relative -top-6">
            <button 
              onClick={() => navigate('/dr-plant')}
              className="w-16 h-16 rounded-full bg-brand-primary border-4 border-brand-dark flex items-center justify-center text-white text-2xl shadow-lg hover:scale-105 transition"
            >
              📸
            </button>
          </div>

          {/* History/Calendar Icon */}
          <Link to="/home" className="text-2xl opacity-50">📅</Link>

          {/* Profile / Menu Toggle Icon */}
          <button onClick={() => setIsMenuOpen(true)} className="text-2xl opacity-50">
            👤
          </button>

        </div>
      </nav>
    </div>
  );
}