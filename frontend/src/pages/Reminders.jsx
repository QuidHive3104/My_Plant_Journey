import { useEffect, useState, useCallback } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Reminders() {
  const [plants, setPlants] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [selectedPlantId, setSelectedPlantId] = useState('');
  const [taskType, setTaskType] = useState('Watering');
  const [frequency, setFrequency] = useState('Weekly');
  const [nextDueDate, setNextDueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [plantsRes, remindersRes] = await Promise.all([
        fetch(`${API_BASE}/api/plants`),
        fetch(`${API_BASE}/api/reminders`),
      ]);
      const plantsJson = await plantsRes.json();
      const remindersJson = await remindersRes.json();

      if (plantsJson.success) {
        const list = plantsJson.data || [];
        setPlants(list);
        if (list.length > 0) {
          setSelectedPlantId((prev) => prev || list[0].id);
        }
      }

      if (remindersJson.success) {
        setReminders(remindersJson.data || []);
      }
    } catch {
      setError('Failed to load plants or reminders.');
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    const fetchInitialData = async () => {
      try {
        const [plantsRes, remindersRes] = await Promise.all([
          fetch(`${API_BASE}/api/plants`),
          fetch(`${API_BASE}/api/reminders`),
        ]);
        const plantsJson = await plantsRes.json();
        const remindersJson = await remindersRes.json();

        if (ignore) return;

        if (plantsJson.success) {
          const list = plantsJson.data || [];
          setPlants(list);
          if (list.length > 0) {
            setSelectedPlantId((prev) => prev || list[0].id);
          }
        }

        if (remindersJson.success) {
          setReminders(remindersJson.data || []);
        }
      } catch {
        if (!ignore) {
          setError('Failed to load plants or reminders.');
        }
      }
    };

    fetchInitialData();

    return () => {
      ignore = true;
    };
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!selectedPlantId || !nextDueDate) return;

    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/reminders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plant_id: selectedPlantId,
          task_type: taskType,
          frequency,
          next_due_date: nextDueDate,
          is_active: true,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        setError(json.error || 'Could not create reminder.');
      } else {
        setNextDueDate('');
        await loadData();
      }
    } catch {
      setError('Network error while creating reminder.');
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
    if (json.success) {
      await loadData();
    }
  };

  const handleDelete = async (id) => {
    const res = await fetch(`${API_BASE}/api/reminders/${id}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (json.success) {
      await loadData();
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Care Reminders</h1>

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-white border rounded-xl p-4 mb-6"
      >
        <select
          value={selectedPlantId}
          onChange={(e) => setSelectedPlantId(e.target.value)}
          className="border rounded-lg p-2"
          required
        >
          {plants.map((plant) => (
            <option key={plant.id} value={plant.id}>
              {plant.name}
            </option>
          ))}
        </select>

        <select
          value={taskType}
          onChange={(e) => setTaskType(e.target.value)}
          className="border rounded-lg p-2"
        >
          <option value="Watering">Watering</option>
          <option value="Fertilizing">Fertilizing</option>
          <option value="Pruning">Pruning</option>
          <option value="Misting / Sunlight">Misting / Sunlight</option>
        </select>

        <select
          value={frequency}
          onChange={(e) => setFrequency(e.target.value)}
          className="border rounded-lg p-2"
        >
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
          className="border rounded-lg p-2"
          required
        />

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-emerald-600 text-white px-4 py-2 font-medium hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Schedule'}
        </button>
      </form>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {reminders.length === 0 ? (
        <p className="text-gray-500 text-sm">No care reminders scheduled yet.</p>
      ) : (
        <div className="space-y-3">
          {reminders.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between border rounded-xl p-4 bg-white"
            >
              <div>
                <div className="font-semibold">
                  {r.plants?.name || 'Plant'} — {r.task_type}
                </div>
                <div className="text-sm text-gray-600">
                  Frequency: {r.frequency} · Next due:{' '}
                  {new Date(r.next_due_date).toLocaleString()}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleActive(r)}
                  className="px-3 py-1 rounded-lg border text-sm"
                >
                  {r.is_active ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
                  className="px-3 py-1 rounded-lg border border-red-300 text-red-600 text-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}