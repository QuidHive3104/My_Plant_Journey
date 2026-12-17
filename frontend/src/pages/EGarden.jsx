import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { plants } from '../data/plants';
import { supabase } from '../lib/supabaseClient';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function EGarden() {
  const navigate = useNavigate();
  const [reminders, setReminders] = useState([]);
  const [myPlants, setMyPlants] = useState([]);

  useEffect(() => {
    const fetchReminders = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/reminders`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) setReminders(json.data);
      } catch (err) {
        console.error('Failed to fetch reminders:', err);
      }
    };
    fetchReminders();
  }, []);

  useEffect(() => {
    const fetchMyPlants = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const res = await fetch(`${API_BASE}/api/plants`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setMyPlants(json.data.filter((p) => p.user_id === user.id));
        }
      } catch (err) {
        console.error('Failed to fetch my plants:', err);
      }
    };
    fetchMyPlants();
  }, []);

  const getNextReminder = (plantId) =>
    reminders.find((r) => String(r.plant_id) === String(plantId) && r.is_active);

  const cards = [
    ...plants.map((p) => ({ id: p.id, name: p.name, image: p.image, health: p.health })),
    ...myPlants.map((p) => ({
      id: p.id,
      name: p.name,
      image: p.photo_url || null,
      health: p.health_status || 'Healthy',
    })),
  ];

  const shelves = [];
  for (let i = 0; i < cards.length; i += 2) {
    shelves.push(cards.slice(i, i + 2));
  }

  return (
    <div className="min-h-screen bg-brand-bg p-6 pb-24 relative overflow-hidden font-sans">
      
      {/* Background blobs */}
      <div className="absolute top-[-50px] left-[-50px] w-64 h-64 bg-brand-primary/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-50px] right-[-50px] w-80 h-80 bg-white/40 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-4xl mx-auto relative z-10">
        
        <header className="mb-8">
          <h1 className="text-4xl font-serif font-bold text-brand-dark mb-2">My E-Garden</h1>
          <p className="text-brand-text/70 italic font-handwritten text-lg">
            "The roots know what we buried long before the flowers bloom."
          </p>
        </header>

        {/* Garden Room Board */}
        <div className="glass-card p-6 md:p-10 rounded-[3rem] border-2 border-white/60 shadow-xl space-y-14">
          
          {shelves.map((shelf, shelfIndex) => (
            <div key={shelfIndex} className="relative">
              
              {/* Plants on the shelf */}
              <div className="flex justify-around items-end px-4 md:px-12 mb-3">
                {shelf.map((plant) => {
                  const nextReminder = getNextReminder(plant.id);
                  const isOverdue = nextReminder && new Date(nextReminder.next_due_date) < new Date();
                  
                  return (
                    <div 
                      key={String(plant.id)} 
                      onClick={() => navigate(`/e-garden/${plant.id}`)}
                      className="flex flex-col items-center group w-44 cursor-pointer"
                    >
                      {/* 🌱 THE PLANT + POT */}
                      <div className="relative flex flex-col items-center transition-transform duration-300 group-hover:-translate-y-2 group-hover:scale-105">
                        
                        {/* Plant foliage (image) */}
                        <div className="w-28 h-28 md:w-36 md:h-36 rounded-full overflow-hidden border-4 border-white/80 shadow-md bg-white z-10 relative">
                          {plant.image ? (
                            <img src={plant.image} alt={plant.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-5xl bg-white">🪴</div>
                          )}
                        </div>
                        
                        {/* 🌟 THE FLOWER POT (overlapping bottom of image) */}
                        <div className="relative -mt-6 w-20 h-12 md:w-24 md:h-14 bg-gradient-to-b from-amber-600 to-amber-800 rounded-b-[2rem] rounded-t-sm shadow-lg border-t-4 border-amber-500/80 flex items-center justify-center z-20">
                          {/* Pot rim */}
                          <div className="absolute -top-2 w-24 md:w-28 h-3 bg-amber-700 rounded-full shadow-inner border border-amber-900/30"></div>
                          {/* Tiny heart/dot on pot */}
                          <div className="w-2 h-2 rounded-full bg-amber-900/30 mt-2"></div>
                        </div>

                        {/* Health Badge floating */}
                        <div className={`absolute -bottom-6 left-1/2 transform -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-bold shadow-sm whitespace-nowrap
                          ${plant.health === 'Healthy' ? 'bg-green-100 text-green-800 border border-green-300' : 'bg-yellow-100 text-yellow-800 border border-yellow-300'}`}
                        >
                          {plant.health}
                        </div>
                      </div>
                      
                      <h3 className="font-bold text-brand-dark text-center mt-8 group-hover:text-brand-primary transition">
                        {plant.name}
                      </h3>

                      {nextReminder && (
                        <span className={`mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm whitespace-nowrap ${isOverdue ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-blue-100 text-blue-700 border border-blue-200'}`}>
                          ⏰ {nextReminder.task_type} · {new Date(nextReminder.next_due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Wooden Shelf */}
              <div className="w-full h-4 bg-gradient-to-r from-amber-200/80 via-amber-100/90 to-amber-200/80 rounded-full shadow-[0_4px_10px_rgba(0,0,0,0.1)] border-b-4 border-amber-300/50 relative">
                <div className="absolute top-4 left-4 right-4 h-4 bg-black/5 blur-md rounded-full"></div>
              </div>

            </div>
          ))}

        </div>

        {/* Add New Plant Button */}
        <button 
          onClick={() => navigate('/dr-plant')}
          className="fixed bottom-28 right-6 bg-brand-primary text-white font-bold py-3 px-6 rounded-full shadow-[0_8px_20px_rgba(16,217,139,0.5)] hover:scale-105 hover:bg-brand-dark transition flex items-center gap-2 z-30 border-2 border-white"
        >
          <span className="text-2xl leading-none">+</span>
          <span>Add Plant</span>
        </button>

      </div>
    </div>
  );
}