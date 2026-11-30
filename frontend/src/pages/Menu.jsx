import { Link } from 'react-router-dom';

export default function Menu() {
  return (
    <div className="min-h-screen bg-[#d4e4d6] p-6 pt-12">
      {/* User Profile Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-3xl">
          🪴
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Your Garden</h2>
          <p className="text-sm text-gray-100">Manage your plants</p>
        </div>
      </div>

      {/* Menu Links */}
      <div className="flex flex-col gap-4">
        <Link to="/E-Garden" className="bg-white/20 p-4 rounded-xl text-white font-semibold flex justify-between">
          E-Garden <span>→</span>
        </Link>
        <Link to="/care-guide" className="bg-white/20 p-4 rounded-xl text-white font-semibold flex justify-between">
          Care Guide <span>→</span>
        </Link>
        <Link to="/discover" className="bg-white/20 p-4 rounded-xl text-white font-semibold flex justify-between">
          Discover <span>→</span>
        </Link>
        <Link to="/community" className="bg-white/20 p-4 rounded-xl text-white font-semibold flex justify-between">
          Community <span>→</span>
        </Link>
        <Link to="/settings" className="bg-white/20 p-4 rounded-xl text-white font-semibold flex justify-between">
          Settings <span>→</span>
        </Link>
      </div>

      {/* Upgrade Plan Button */}
      <div className="mt-12">
        <button className="w-full bg-green-400 text-white font-bold py-4 rounded-xl shadow-lg">
          Upgrade Plan
        </button>
      </div>
    </div>
  );
}