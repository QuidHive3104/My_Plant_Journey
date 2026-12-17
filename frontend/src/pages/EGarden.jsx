
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { plants } from '../data/plants';
import './EGarden.css';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function EGarden() {
  const navigate = useNavigate();

  const [reminders, setReminders] = useState([]);
  const [allPlants, setAllPlants] = useState(plants);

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
        console.error('Failed to fetch reminders for E-Garden:', err);
      }
    };

    fetchReminders();
  }, []);

  // Get the next active reminder for a plant
  const getNextReminder = (plantId) => {
    return reminders.find(
      (reminder) =>
        String(reminder.plant_id) === String(plantId) &&
        reminder.is_active
    );
  };

  // Load manually added plants from localStorage
  useEffect(() => {
    try {
      const savedPlants = JSON.parse(
        localStorage.getItem('myAddedPlants') || '[]'
      );

      if (Array.isArray(savedPlants)) {
        setAllPlants([...plants, ...savedPlants]);
      }
    } catch (err) {
      console.error('Failed to load manually added plants:', err);
    }
  }, []);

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

          <button
            className="add-plant-button"
            onClick={() => navigate('/add-plant')}
          >
            + Add Plant
          </button>
        </header>

        <section className="egarden-content">
          <div className="plant-grid">
            {allPlants.map((plant) => {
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
                  <img
                    src={plant.image}
                    alt={plant.name}
                    className="plant-image"
                  />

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
            })}
          </div>
        </section>
      </main>

      <nav className="bottom-navigation">
        <button
          aria-label="Home"
          onClick={() => navigate('/home')}
        >
          ⌂
        </button>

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

        <button
          aria-label="Profile"
          onClick={() => navigate('/profile')}
        >
          ♙
        </button>
      </nav>
    </div>
  );
}
