import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { plants } from '../data/plants';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function GardenPlantDetails() {
  const { plantId } = useParams();
  const navigate = useNavigate();

  // Look up plant directly from ../data/plants
  const plant = plants.find((p) => String(p.id) === String(plantId));

  // Care reminders state
  const [reminders, setReminders] = useState([]);
  const [taskType, setTaskType] = useState('Watering');
  const [frequency, setFrequency] = useState('Weekly');
  const [nextDueDate, setNextDueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchReminders = async () => {
    if (!plantId) return;
    try {
      const res = await fetch(`${API_BASE}/api/reminders?plant_id=${plantId}`);
      const json = await res.json();
      if (json.success) setReminders(json.data || []);
    } catch {
      setError('Failed to load care reminders.');
    }
  };

  useEffect(() => {
    fetchReminders();
  }, [plantId]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!nextDueDate) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/reminders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plant_id: String(plantId),
          task_type: taskType,
          frequency,
          next_due_date: nextDueDate,
          is_active: true,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Could not create reminder');
      } else {
        setNextDueDate('');
        await fetchReminders();
      }
    } catch {
      setError('Network error while saving reminder.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (reminder) => {
    const res = await fetch(`${API_BASE}/api/reminders/${reminder.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !reminder.is_active }),
    });
    const json = await res.json();
    if (json.success) fetchReminders();
  };

  const handleDelete = async (id) => {
    const res = await fetch(`${API_BASE}/api/reminders/${id}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (json.success) fetchReminders();
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <button
        type="button"
        onClick={() => navigate('/e-garden')}
        className="text-sm text-emerald-700 hover:underline"
      >
        ← Back to E-Garden
      </button>

      {/* 1. PLANT DETAILS SECTION (TOP) */}
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        {!plant ? (
          <p className="text-gray-600">Plant not found.</p>
        ) : (
          <div className="flex flex-col md:flex-row gap-6">
            {plant.image && (
              <img
                src={plant.image}
                alt={plant.name}
                className="w-full md:w-56 h-56 object-cover rounded-lg border"
              />
            )}
            <div className="space-y-3 flex-1">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">{plant.name}</h2>
                  {plant.species && (
                    <p className="text-sm italic text-gray-500">{plant.species}</p>
                  )}
                </div>

                {plant.health && (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      plant.health === 'Healthy'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {plant.health}
                  </span>
                )}
              </div>

              {Array.isArray(plant.care) && plant.care.length > 0 && (
                <div className="pt-2">
                  <h3 className="text-sm font-semibold text-gray-800 mb-2">Care Guide</h3>
                  <ul className="space-y-1.5 text-sm text-gray-700 list-disc pl-5">
                    {plant.care.map((item, idx) => {
                      const [label, ...rest] = item.split(':');
                      return (
                        <li key={idx}>
                          {rest.length > 0 ? (
                            <>
                              <strong>{label}:</strong> {rest.join(':').trim()}
                            </>
                          ) : (
                            item
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. CARE REMINDERS SECTION (BOTTOM) */}
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold mb-3">Care Reminders</h3>

        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-4">
          <select value={taskType} onChange={(e) => setTaskType(e.target.value)} className="border rounded p-2">
            <option value="Watering">Watering</option>
            <option value="Fertilizing">Fertilizing</option>
            <option value="Pruning">Pruning</option>
            <option value="Misting / Sunlight">Misting / Sunlight</option>
          </select>

          <select value={frequency} onChange={(e) => setFrequency(e.target.value)} className="border rounded p-2">
            <option value="Daily">Daily</option>
            <option value="Every 3 Days">Every 3 Days</option>
            <option value="Weekly">Weekly</option>
            <option value="Bi-weekly">Bi-weekly</option>
            <option value="Monthly">Monthly</option>
          </select>

          <input
            type="datetime-local"
            value={nextDueDate}
            onChange={(e) => setNextDueDate(e.target.value)}
            required
            className="border rounded p-2"
          />

          <button type="submit" disabled={loading} className="rounded bg-emerald-600 text-white px-3 py-2">
            {loading ? 'Saving...' : 'Add Reminder'}
          </button>
        </form>

        {error && <p className="text-red-600 text-sm mb-2">{error}</p>}

        {reminders.length === 0 ? (
          <p className="text-sm text-gray-500">No care reminders scheduled for this plant yet.</p>
        ) : (
          <ul className="space-y-2">
            {reminders.map((r) => (
              <li key={r.id} className="flex items-center justify-between border rounded p-2 text-sm">
                <div>
                  <span className="font-medium">{r.task_type}</span> · <span>{r.frequency}</span>
                  <div className="text-gray-500">
                    Next due: {new Date(r.next_due_date).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(r)}
                    className="px-2 py-1 rounded border text-xs"
                  >
                    {r.is_active ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="px-2 py-1 rounded border text-red-600 text-xs"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}