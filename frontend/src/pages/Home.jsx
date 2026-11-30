import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  const [showLogModal, setShowLogModal] = useState(false);

  return (
    <div className="min-h-screen bg-[#d4e4d6] relative pb-24">
      {/* Header */}
      <header className="flex justify-between items-center p-6">
        <h1 className="text-3xl font-bold text-white drop-shadow-md">Care Log</h1>
        <Link to="/menu" className="text-2xl">☰</Link>
      </header>

      {/* Calendar Area (We'll build a mock for now) */}
      <div className="bg-white/40 rounded-xl p-4 mx-6 shadow-lg">
        <div className="flex justify-between mb-4">
           {/* Dropdowns for Month/Year */}
           <span>Nov 2026</span>
        </div>
        
        {/* Grid for calendar days... */}
        <div className="grid grid-cols-7 gap-2 text-center">
            {/* Example Day */}
            <div 
              className="p-2 cursor-pointer"
              onClick={() => setShowLogModal(true)} // Open modal on click
            >
              9
              <div className="text-blue-500 text-xs">💧</div>
            </div>
        </div>
      </div>

      {/* Log Event Modal */}
      {showLogModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm">
            <h2 className="text-xl font-bold mb-4">Log Event</h2>
            {/* Form fields here */}
            <button 
              className="w-full bg-green-400 text-white py-2 rounded-lg mt-4"
              onClick={() => setShowLogModal(false)}
            >
              Save Log
            </button>
          </div>
        </div>
      )}
    </div>
  );
}