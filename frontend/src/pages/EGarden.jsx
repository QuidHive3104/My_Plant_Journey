
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function EGarden() {
  const navigate = useNavigate();

  const [reminders, setReminders] = useState([]);
  const [myPlants, setMyPlants] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch reminders from the backend
  useEffect(() => {
    const fetchReminders = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/reminders`);
        const json = await res.json();

        if (json.success && Array.isArray(json.data)) {
          setReminders(json.data);
        }
      } catch (err) {
        console.error('Failed to fetch reminders:', err);
      }
    };

    fetchReminders();
  }, []);

  // Fetch plants belonging to the logged-in user
  useEffect(() => {
    const fetchMyPlants = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setMyPlants([]);
          return;
        }

        const res = await fetch(`${API_BASE}/api/plants`);
        const json = await res.json();

        if (json.success && Array.isArray(json.data)) {
          const userPlants = json.data
            .filter((plant) => plant.user_id === user.id)
            .map((plant) => ({
              id: plant.id,
              name: plant.name,
              image: plant.photo_url || null,
              health: plant.health_status || 'Healthy',
            }));

          setMyPlants(userPlants);
        }
      } catch (err) {
        console.error('Failed to fetch my plants:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMyPlants();
  }, []);

  // Get the next active reminder for a plant
  const getNextReminder = (plantId) => {
    return reminders.find(
      (reminder) =>
        String(reminder.plant_id) === String(plantId) &&
        reminder.is_active
    );
  };

  return (
    <div className="egarden-page">
      <main className="egarden-container">
        <header className="egarden-header">
          <div>
            <h1>My E-Garden</h1>
            <p>
              “The roots know what we buried long before the flowers bloom.”
            </p>
          </div>

          <button className="garden-menu" aria-label="Garden menu">
            ☰
          </button>
        </header>

        <section className="egarden-content">
          <div className="plant-grid">
            {loading ? (
              <p>Loading your plants...</p>
            ) : myPlants.length === 0 ? (
              <div className="empty-garden">
                <h3>Your garden is waiting!</h3>
                <p>Add your first plant to get started.</p>
              </div>
            ) : (
              myPlants.map((plant) => {
                const nextReminder = getNextReminder(plant.id);

                const isOverdue =
                  nextReminder &&
                  new Date(nextReminder.next_due_date) < new Date();

                return (
                  <article
                    className="plant-card"
                    key={plant.id}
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
                      <div className="plant-image plant-image-placeholder">
                        🌱
                      </div>
                    )}

                    <h3>{plant.name}</h3>

                    <div className="plant-card-meta">
                      <span
                        className={`health-badge ${
                          plant.health === 'Healthy'
                            ? 'healthy'
                            : 'needs-care'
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
                          {new Date(
                            nextReminder.next_due_date
                          ).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </main>

      <nav className="bottom-navigation">
        <button aria-label="Home">⌂</button>
        <button aria-label="Search">⌕</button>

        {/* Manual Add Plant */}
        <button
          aria-label="Add Plant"
          onClick={() => navigate('/add-plant')}
          className="fixed bottom-28 right-6 bg-brand-primary text-white font-bold py-3 px-6 rounded-full shadow-[0_8px_20px_rgba(16,217,139,0.5)] hover:scale-105 hover:bg-brand-dark transition flex items-center gap-2 z-30 border-2 border-white"
        >
          <span className="text-2xl leading-none">+</span>
          <span>Add Plant</span>
        </button>

        <button aria-label="Care Log">◷</button>
        <button aria-label="Profile">♙</button>
      </nav>
    </div>
  );
}
