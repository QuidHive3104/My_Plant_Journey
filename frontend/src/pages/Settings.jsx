import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useToast } from '../components/Toast';
import myBackground from '../assets/bg1.png';

export default function Settings() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  
  // User Data State
  const [username, setUsername] = useState('Loading...');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [notifications, setNotifications] = useState(true);
  
  // Change Password State
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        const { data } = await supabase
          .from('users')
          .select('username, avatar_url, notifications_enabled')
          .eq('id', user.id)
          .single();

        if (data) {
          setUsername(data.username || 'My Account');
          setAvatarUrl(data.avatar_url || '');
          setNotifications(data.notifications_enabled ?? true); 
        }
      }
    };

    fetchUserData();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  // --- NOTIFICATION TOGGLE LOGIC ---
  const toggleNotifications = async () => {
    const newValue = !notifications;
    setNotifications(newValue);

    const { data: { user } } = await supabase.auth.getUser();
    await supabase
      .from('users')
      .update({ notifications_enabled: newValue })
      .eq('id', user.id);

    showToast(newValue ? 'Notifications enabled' : 'Notifications disabled', 'info');
  };

  // --- CHANGE PASSWORD LOGIC ---
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      return showToast("Passwords do not match!", "error");
    }
    if (newPassword.length < 6) {
      return showToast("Password must be at least 6 characters.", "error");
    }

    setPasswordLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      showToast("Error updating password: " + error.message, "error");
    } else {
      showToast("Password updated successfully!", "success");
      setShowPasswordForm(false);
      setNewPassword('');
      setConfirmPassword('');
    }
    setPasswordLoading(false);
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4 bg-cover bg-center"
      style={{ backgroundImage: `url(${myBackground})` }}
    >
      <div className="w-full max-w-md bg-white/30 backdrop-blur-md rounded-3xl p-6 shadow-2xl border border-white/40">
        
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-extrabold text-[#0d3b2e]">Settings</h1>
          <button onClick={handleLogout} className="text-2xl text-[#0d3b2e] hover:text-red-600 transition">
            ⍈
          </button>
        </div>

        <div className="flex items-center gap-4 mb-8 pb-4 border-b border-[#0d3b2e]/20">
          <div className="w-14 h-14 rounded-full bg-white/50 flex items-center justify-center border-2 border-[#0d3b2e] overflow-hidden">
             {avatarUrl ? (
               <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
             ) : (
               <span className="text-2xl">👤</span>
             )}
          </div>
          <span className="text-xl font-bold text-[#0d3b2e]">{username}</span>
        </div>

        {/* --- CHANGE PASSWORD FORM --- */}
        {showPasswordForm ? (
          <form onSubmit={handlePasswordChange} className="bg-white/50 p-4 rounded-2xl mb-4 border border-white/60">
            <h2 className="text-lg font-bold text-[#0d3b2e] mb-3">Change Password</h2>
            <input
              type="password"
              placeholder="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full p-2 mb-3 border-2 border-[#0d3b2e] rounded-lg bg-transparent focus:outline-none"
              required
            />
            <input
              type="password"
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full p-2 mb-4 border-2 border-[#0d3b2e] rounded-lg bg-transparent focus:outline-none"
              required
            />
            <div className="flex gap-2">
              <button 
                type="button" 
                onClick={() => setShowPasswordForm(false)}
                className="w-1/2 bg-gray-300 text-gray-800 font-bold py-2 rounded-lg hover:bg-gray-400 transition"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={passwordLoading}
                className="w-1/2 bg-[#3b82f6] text-white font-bold py-2 rounded-lg hover:bg-blue-600 transition disabled:bg-gray-400"
              >
                {passwordLoading ? 'Saving...' : 'Confirm'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <button 
              onClick={() => navigate('/profile')}
              className="w-full bg-white/40 border border-white/60 p-4 rounded-2xl flex items-center justify-between hover:bg-white/60 transition"
            >
              <div className="flex items-center gap-3 text-[#0d3b2e] font-bold text-lg">
                <span>👤</span> Profile
              </div>
              <span className="text-[#0d3b2e]">›</span>
            </button>

            <button 
              onClick={() => setShowPasswordForm(true)}
              className="w-full bg-white/40 border border-white/60 p-4 rounded-2xl flex items-center justify-between hover:bg-white/60 transition"
            >
              <div className="flex items-center gap-3 text-[#0d3b2e] font-bold text-lg">
                <span>🔒</span> Change Password
              </div>
              <span className="text-[#0d3b2e]">›</span>
            </button>

            <div className="w-full bg-white/40 border border-white/60 p-4 rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-3 text-[#0d3b2e] font-bold text-lg">
                <span>🔔</span> Notifications
              </div>
              <div 
                onClick={toggleNotifications}
                className={`w-12 h-6 rounded-full relative cursor-pointer transition-colors ${notifications ? 'bg-green-500' : 'bg-gray-400'}`}
              >
                <div className={`absolute top-1 bg-white w-4 h-4 rounded-full transition-all ${notifications ? 'right-1' : 'left-1'}`}></div>
              </div>
            </div>
          </div>
        )}

        <button 
          onClick={() => navigate('/E-Garden')}
          className="w-full mt-8 bg-[#0d3b2e] text-white font-bold py-3 rounded-xl hover:bg-gray-800 transition shadow-md"
        >
          Back to Garden
        </button>

      </div>
    </div>
  );
}