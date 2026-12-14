import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient'; 
import myBackground from '../assets/bg1.png'; 

export default function UserLevel() {
  const navigate = useNavigate();
  const [statusText, setStatusText] = useState('Setting up your garden...'); 

  useEffect(() => {
    const initializeUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        navigate('/login');
        return;
      }

      const { data } = await supabase.from('users').select('level').eq('id', user.id).single();

      if (data && data.level) {
        navigate('/home'); 
        return;
      }

      setStatusText('Creating your beginner profile...');
      const { error } = await supabase.from('users').upsert({ 
        id: user.id, 
        level: 'BEGINNER',
        points: 0
      });

      if (!error) {
        localStorage.setItem('userLevel', 'BEGINNER');
        navigate('/home');
      }
    };

    initializeUser();
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-cover bg-center" style={{ backgroundImage: `url(${myBackground})` }}>
      <div className="w-full max-w-md bg-white/30 backdrop-blur-md rounded-2xl p-8 shadow-2xl border border-white/40 text-center">
        <h1 className="text-3xl font-extrabold mb-4 text-[#0d3b2e]">Welcome!</h1>
        <p className="text-lg font-medium text-[#0d3b2e] animate-pulse">{statusText}</p>
      </div>
    </div>
  );
}