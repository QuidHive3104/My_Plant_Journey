import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import myBackground from '../assets/bg1.png';

export default function Profile() {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  // Form State
  const [username, setUsername] = useState('');
  const [phoneNumber, setPhoneNumber] = useState(''); 
  const [email, setEmail] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Gamification State
  const [level, setLevel] = useState('BEGINNER');
  const [points, setPoints] = useState(0);

  const isNewUser = location.state?.isNewUser || false;
  // If brand new user, start directly in Edit Mode; otherwise start in View Mode
  const [isEditing, setIsEditing] = useState(isNewUser);

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        setEmail(user.email);
        
        const { data } = await supabase
          .from('users')
          .select('username, phone_number, avatar_url, level, points')
          .eq('id', user.id)
          .single();
          
        if (data) {
          setUsername(data.username || '');
          setPhoneNumber(data.phone_number || ''); 
          setAvatarUrl(data.avatar_url || '');
          setLevel(data.level || 'BEGINNER');
          setPoints(data.points || 0);
        }
      }
      setLoading(false);
    };
    fetchProfile();
  }, []);

  const handleImageUpload = async (event) => {
    try {
      setUploading(true);
      
      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('You must select an image to upload.');
      }

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
      const publicUrl = data.publicUrl;

      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from('users').update({ avatar_url: publicUrl }).eq('id', user.id);

      setAvatarUrl(publicUrl);
      alert('Profile picture updated!');

    } catch (error) {
      alert(error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('users')
        .update({ username: username, phone_number: phoneNumber })
        .eq('id', user.id);

      if (error) throw error;
      
      if (isNewUser) {
        navigate('/user-level'); 
      } else {
        alert("Profile updated successfully!");
        setIsEditing(false); // Switch back to View Mode after saving
      }
    } catch (error) {
      alert("Error updating profile: " + error.message);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="text-center mt-20 font-bold text-[#0d3b2e]">Loading...</div>;

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4 pb-28 bg-cover bg-center"
      style={{ backgroundImage: `url(${myBackground})` }}
    >
      <div className="w-full max-w-md bg-white/30 backdrop-blur-md rounded-3xl p-8 shadow-2xl border border-white/40">
        
        <h1 className="text-3xl font-extrabold text-[#0d3b2e] mb-6 text-center">Profile</h1>
        
        {/* Profile Picture */}
        <div className="flex flex-col items-center mb-6">
          <label 
            htmlFor="single-file-upload" 
            className={`w-24 h-24 rounded-full bg-white/50 flex items-center justify-center border-2 border-[#0d3b2e] overflow-hidden relative group ${
              isEditing ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''
            }`}
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <span className="text-5xl">👤</span>
            )}
            
            {/* Show hover overlay only in Edit Mode */}
            {isEditing && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <span className="text-white text-xs font-bold">Edit</span>
              </div>
            )}
          </label>

          {/* Camera button only in Edit Mode */}
          {isEditing && (
            <>
              <div 
                className="mt-2 bg-[#0d3b2e] text-white p-1.5 rounded-full shadow-md text-sm cursor-pointer" 
                onClick={() => document.getElementById('single-file-upload').click()}
              >
                📷
              </div>
              <input 
                type="file" 
                id="single-file-upload" 
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploading}
                className="hidden" 
              />
              {uploading && <p className="text-sm text-[#0d3b2e] mt-2 animate-pulse">Uploading...</p>}
            </>
          )}
        </div>

        {/* ================= VIEW MODE ================= */}
        {!isEditing ? (
          <div className="space-y-4">
            <div className="bg-white/40 p-4 rounded-xl border border-white/60">
              <p className="text-xs font-bold text-[#0d3b2e]/70 uppercase">Username</p>
              <p className="text-lg font-bold text-[#0d3b2e]">{username || 'Not set'}</p>
            </div>

            <div className="bg-white/40 p-4 rounded-xl border border-white/60">
              <p className="text-xs font-bold text-[#0d3b2e]/70 uppercase">Email</p>
              <p className="text-lg font-medium text-[#0d3b2e]">{email}</p>
            </div>

            <div className="bg-white/40 p-4 rounded-xl border border-white/60">
              <p className="text-xs font-bold text-[#0d3b2e]/70 uppercase">Phone Number</p>
              <p className="text-lg font-medium text-[#0d3b2e]">{phoneNumber || 'Not set'}</p>
            </div>

            {/* Gamification Display */}
            <div className="bg-white/40 p-4 rounded-xl border border-white/60 flex justify-between items-center shadow-sm">
              <div>
                <p className="text-sm font-bold text-[#0d3b2e]">Current Level</p>
                <p className="text-xl font-extrabold text-green-700">{level}</p>
              </div>
              <div>
                <p className="text-sm font-bold text-[#0d3b2e]">Total Points</p>
                <p className="text-xl font-extrabold text-blue-600">{points}</p>
              </div>
            </div>

            {/* Edit Button */}
            <button 
              type="button"
              onClick={() => setIsEditing(true)}
              className="w-full mt-4 bg-[#3b82f6] text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition shadow-md"
            >
               Edit Profile
            </button>
          </div>
        ) : (
          /* ================= EDIT MODE ================= */
          <form onSubmit={handleSave}>
            <div className="mb-4">
              <label className="block text-[#0d3b2e] font-bold mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full p-3 border-2 border-[#0d3b2e] rounded-xl bg-white/50 text-[#0d3b2e] font-medium focus:outline-none"
                required
              />
            </div>

            <div className="mb-4">
              <label className="block text-[#0d3b2e] font-bold mb-1">Email</label>
              <input
                type="email"
                value={email}
                disabled
                className="w-full p-3 border-2 border-[#0d3b2e]/50 rounded-xl bg-white/20 text-gray-500 font-medium cursor-not-allowed"
              />
            </div>

            <div className="mb-6">
              <label className="block text-[#0d3b2e] font-bold mb-1">Phone Number</label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g., +60 12-345 6789"
                className="w-full p-3 border-2 border-[#0d3b2e] rounded-xl bg-white/50 text-[#0d3b2e] font-medium focus:outline-none placeholder-gray-500"
              />
            </div>

            {/* Gamification Display */}
            <div className="mb-6 bg-white/40 p-4 rounded-xl border border-white/60 flex justify-between items-center shadow-sm">
              <div>
                <p className="text-sm font-bold text-[#0d3b2e]">Current Level</p>
                <p className="text-xl font-extrabold text-green-700">{level}</p>
              </div>
              <div>
                <p className="text-sm font-bold text-[#0d3b2e]">Total Points</p>
                <p className="text-xl font-extrabold text-blue-600">{points}</p>
              </div>
            </div>

            <div className="flex gap-3">
              {!isNewUser && (
                <button 
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="w-1/3 bg-white/60 text-[#0d3b2e] font-bold py-3 rounded-xl hover:bg-white/80 transition shadow-sm"
                >
                  Cancel
                </button>
              )}
              <button 
                type="submit" 
                disabled={updating || uploading}
                className={`${isNewUser ? 'w-full' : 'w-2/3'} bg-[#3b82f6] text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition shadow-md disabled:bg-gray-400`}
              >
                {updating ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
}