import { useNavigate, useParams } from 'react-router-dom';
import { plants } from '../data/plants';

export default function GardenPlantDetails() {
  const { plantId } = useParams();
  const navigate = useNavigate();

  const plant = plants.find(
    (item) => item.id === Number(plantId)
  );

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
      
      {/* 🌟 THE BACK BUTTON */}
      <button 
        onClick={() => navigate('/E-Garden')} 
        className="text-brand-text font-bold text-lg mb-4 flex items-center hover:text-brand-primary transition"
      >
        ← Back to Garden
      </button>

      <main className="max-w-4xl mx-auto">
        <p className="text-sm font-bold text-brand-text/60 uppercase tracking-widest mb-2">Garden plant details</p>

        <header className="mb-8">
          <h1 className="text-4xl font-bold text-brand-dark font-serif">My E-Garden</h1>
          <p className="text-brand-text italic mt-2 font-handwritten text-xl">"It thrives on what I leave behind in the dark."</p>
        </header>

        <section className="glass-card p-6 md:p-8 flex flex-col md:flex-row gap-8 mb-8">
          {/* Plant Image */}
          <div className="flex flex-col items-center">
            <img
              src={plant.image}
              alt={plant.name}
              className="w-48 h-48 object-cover rounded-2xl shadow-md mb-4"
            />
            <h2 className="text-2xl font-bold text-brand-dark font-serif">{plant.name}</h2>
          </div>

          {/* Plant Care Info */}
          <div className="flex-1">
            <h3 className="text-lg font-bold text-brand-dark mb-1">Species Field:</h3>
            <p className="text-brand-text mb-6">{plant.species}</p>

            <h3 className="text-lg font-bold text-brand-dark mb-2">Specific Needs:</h3>
            <ul className="list-disc list-inside text-brand-text space-y-1">
              {plant.care.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* History Section */}
        <section className="glass-card p-6 md:p-8">
          <h2 className="text-2xl font-bold text-center text-brand-dark font-serif mb-6 bg-white/50 rounded-xl py-2">History</h2>
          
          <div>
            <h3 className="text-lg font-bold text-brand-dark mb-2">Logtime:</h3>
            <ul className="space-y-2 text-brand-text">
              <li>Adopted: Not recorded</li>
              <li>Last Watered: Not recorded</li>
              <li>Last Fertilized: Not recorded</li>
              <li className="font-bold text-brand-primary">Health Status: {plant.health}</li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}