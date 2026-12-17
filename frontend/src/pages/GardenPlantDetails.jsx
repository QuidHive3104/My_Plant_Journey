import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { plants } from '../data/plants';
import { getLevelFromPoints } from '../utils/levelCalculator';
import { supabase } from '../lib/supabaseClient';

export default function GardenPlantDetails() {
  const { plantId } = useParams();
  const navigate = useNavigate();
  const [isWatering, setIsWatering] = useState(false);

  const plant = plants.find(
    (item) => item.id === Number(plantId)
  );

  const handleLogCare = async () => {
    setIsWatering(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        navigate('/login');
        return;
      }

      const { data: userData } = await supabase
        .from('users')
        .select('points')
        .eq('id', user.id)
        .single();

      const currentPoints = userData?.points || 0;
      const newPoints = currentPoints + 1; // +1 point per watering
      const newLevel = getLevelFromPoints(newPoints);

      const { error } = await supabase
        .from('users')
        .update({ points: newPoints, level: newLevel })
        .eq('id', user.id);

      if (error) throw error;

      alert(`💧 Care logged for ${plant.name}!\n+1 Point!\n\nTotal Points: ${newPoints}\nCurrent Level: ${newLevel}`);
    } catch (error) {
      alert("Error logging care: " + error.message);
    } finally {
      setIsWatering(false);
    }
  };

  if (!plant) {
    return (
      <div className="p-6 text-center mt-20">
        <h2 className="text-2xl font-bold text-brand-dark mb-4">Plant not found</h2>
        <button
          onClick={() => navigate('/E-Garden')}
          className="bg-brand-primary text-white px-6 py-2 rounded-xl"
        >
          Back to E-Garden
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-bg pt-6 pb-10 px-4 md:px-8">
      <button
        onClick={() => navigate('/E-Garden')}
        className="text-brand-text font-bold text-lg mb-4 flex items-center hover:text-brand-primary transition"
      >
        ← Back to Garden
      </button>

      <main className="max-w-4xl mx-auto">
        <p className="text-sm font-bold text-brand-text/60 uppercase tracking-widest mb-2">
          Garden plant details
        </p>

        <header className="mb-8">
          <h1 className="text-4xl font-bold text-brand-dark font-serif">My E-Garden</h1>
          <p className="text-brand-text italic mt-2 font-handwritten text-xl">
            "It thrives on what I leave behind in the dark."
          </p>
        </header>

        <section className="glass-card p-6 md:p-8 flex flex-col md:flex-row gap-8 mb-8">
          <div className="flex flex-col items-center">
            <img
              src={plant.image}
              alt={plant.name}
              className="w-48 h-48 object-cover rounded-2xl shadow-md mb-4"
            />
            <h2 className="text-2xl font-bold text-brand-dark font-serif">{plant.name}</h2>
          </div>

          <div className="flex-1">
            <h3 className="text-lg font-bold text-brand-dark mb-1">Species Field:</h3>
            <p className="text-brand-text mb-6">{plant.species}</p>

            <h3 className="text-lg font-bold text-brand-dark mb-2">Specific Needs:</h3>
            <ul className="list-disc list-inside text-brand-text space-y-1">
              {plant.care && plant.care.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="glass-card p-6 md:p-8">
          <h2 className="text-2xl font-bold text-center text-brand-dark font-serif mb-6 bg-white/50 rounded-xl py-2">
            History
          </h2>

          <div>
            <h3 className="text-lg font-bold text-brand-dark mb-2">Logtime:</h3>
            <ul className="space-y-2 text-brand-text mb-6">
              <li>Adopted: Not recorded</li>
              <li>Last Watered: Not recorded</li>
              <li>Last Fertilized: Not recorded</li>
              <li className="font-bold text-brand-primary">
                Health Status: {plant.health || 'Healthy'}
              </li>
            </ul>

            <button
              onClick={handleLogCare}
              disabled={isWatering}
              className="w-full bg-brand-primary text-white text-lg font-bold py-3 rounded-xl hover:bg-brand-dark transition shadow-md disabled:bg-gray-400"
            >
              {isWatering ? 'Logging...' : '💧 Log Watering (+1 Point)'}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}