import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { plants } from '../data/plants';
import { supabase } from '../lib/supabaseClient';
import './EGarden.css';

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
        if (json.success && Array.isArray(json.data)) {
          setReminders(json.data);
        }
      } catch (err) {
        console.error('Failed to fetch reminders for E-Garden:', err);
      }
    };

    fetchReminders();
  }, []);

  // KAN-68: plants added from Dr. Plant (stored in Supabase plants table, own rows only)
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
        console.error('Failed to fetch my plants for E-Garden:', err);
      }
    };

    fetchMyPlants();
  }, []);

  const getNextReminder = (plantId) => {
    return reminders.find(
      (r) => String(r.plant_id) === String(plantId) && r.is_active
    );
  };

  // static demo plants + the user's own plants from the database
  const cards = [
    ...plants.map((p) => ({
      id: p.id,
      name: p.name,
      image: p.image,
      health: p.health,
    })),
    ...myPlants.map((p) => ({
      id: p.id,
      name: p.name,
      image: p.photo_url || null,
      health: p.health_status || 'Healthy',
    })),
  ];

  return (
    <div className="egarden-page">
      <main className="egarden-container">

        <header className="egarden-header">
          <div>
            <h1>My E-Garden</h1>
            <p>“The roots know what we buried long before the flowers bloom.”</p>
          </div>

          <button className="garden-menu" aria-label="Garden menu">
            ☰
          </button>
        </header>

        <section className="egarden-content">
          <div className="plant-grid">
            {cards.map((plant) => {
              const nextReminder = getNextReminder(plant.id);
              const isOverdue =
                nextReminder && new Date(nextReminder.next_due_date) < new Date();

              return (
                <article
                  className="plant-card"
                  key={String(plant.id)}
                  onClick={() => navigate(`/e-garden/${plant.id}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      navigate(`/e-garden/${plant.id}`);
                    }
                  }}
                >
                  {plant.image ? (
                    <img
                      src={plant.image}
                      alt={plant.name}
                      className="plant-image"
                    />
                  ) : (
                    <div
                      className="plant-image"
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44 }}
                    >
                      🪴
                    </div>
                  )}

                  <h3>{plant.name}</h3>

                  <div className="plant-card-meta">
                    <span
                      className={`health-badge ${
                        plant.health === 'Healthy' ? 'healthy' : 'needs-care'
                      }`}
                    >
                      {plant.health}
                    </span>

                    {nextReminder && (
                      <span
                        className={`reminder-badge ${
                          isOverdue ? 'overdue' : 'upcoming'
                        }`}
                        title={`Due: ${new Date(
                          nextReminder.next_due_date
                        ).toLocaleString()}`}
                      >
                        ⏰ {nextReminder.task_type} ·{' '}
                        {new Date(nextReminder.next_due_date).toLocaleDateString(
                          undefined,
                          { month: 'short', day: 'numeric' }
                        )}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <nav className="bottom-navigation">
        <button aria-label="Home">⌂</button>
        <button aria-label="Search">⌕</button>
        <button
          className="camera-button"
          aria-label="Dr. Plant AI"
          onClick={() => navigate('/dr-plant')}
        >
          <img
            src="/dr-plant-ai-logo.png"
            alt="Dr. Plant AI"
          />
        </button>
        <button aria-label="Care Log">◷</button>
        <button aria-label="Profile">♙</button>
      </nav>
    </div>
  );
}
