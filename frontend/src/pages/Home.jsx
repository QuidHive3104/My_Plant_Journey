import { useEffect, useMemo, useState } from 'react';
import Calendar from 'react-calendar';
import AIScanEntry from '../components/AIScanEntry';
import 'react-calendar/dist/Calendar.css';
import { supabase } from '../lib/supabaseClient';
import { useToast } from '../components/Toast';
import { getPlantNeedStatus, getLogDate } from '../utils/careStatus';
import { getLevelFromPoints } from '../utils/levelCalculator';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const FUN_FACTS = [
  "Bamboo is the fastest-growing woody plant on Earth, shooting up as much as 35 inches in a single day!",
  "The smell of freshly cut grass is actually a plant distress call to warn nearby plants.",
  "Some plants, like the Venus flytrap, can count to five to close their traps.",
  "A single mature oak tree can drop up to 90,000 acorns in one year.",
  "The oldest known living tree is over 4,800 years old (a Great Basin bristlecone pine).",
  "Plants 'talk' to each other using underground fungal networks called mycorrhizae.",
  "The Amazon rainforest produces about 20% of the oxygen on Earth.",
  "Cacti have spines instead of leaves to reduce water loss and stop animals from eating them.",
  "Tomatoes were once believed to be poisonous in Europe during the 18th century.",
  "Orchids have evolved flowers that mimic insects to trick them into pollinating.",
  "Sunflowers track the sun across the sky as they grow—this is called heliotropism.",
  "Some bamboo species can grow nearly a metre in a single day under ideal conditions.",
  "A single teaspoon of soil can contain more microorganisms than there are people on Earth.",
  "The giant water lily can support the weight of a small child on its leaves.",
  "Mosses were among the first plants to grow on land over 450 million years ago."
];

function isUuid(v) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(v || '')
  );
}

function buildTimestamp(selectedDate) {
  const now = new Date();
  const combined = new Date(
    selectedDate.getFullYear(),
    selectedDate.getMonth(),
    selectedDate.getDate(),
    now.getHours(),
    now.getMinutes(),
    now.getSeconds()
  );
  return combined.toISOString();
}

function EmptyDroplet() {
  return (
    <svg
      width="14"
      height="18"
      viewBox="0 0 24 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="absolute bottom-1 left-1/2 transform -translate-x-1/2"
    >
      <path
        d="M12 2C12 2 3 14 3 21C3 26.5 7.03 31 12 31C16.97 31 21 26.5 21 21C21 14 12 2 12 2Z"
        stroke="#60A5FA"
        strokeWidth="2.5"
        fill="none"
      />
    </svg>
  );
}

export default function Home() {
  const { showToast } = useToast();

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [plants, setPlants] = useState([]);
  const [careLogs, setCareLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showDayModal, setShowDayModal] = useState(false);
  const [duePlants, setDuePlants] = useState([]);

  const [showModal, setShowModal] = useState(false);
  const [selectedPlantId, setSelectedPlantId] = useState('');
  const [watered, setWatered] = useState('Yes');
  const [fertilized, setFertilized] = useState('No');
  const [journal, setJournal] = useState('');
  const [saving, setSaving] = useState(false);

  // 🌟 RANDOM FUN FACT
  const [funFact, setFunFact] = useState(
    () => FUN_FACTS[Math.floor(Math.random() * FUN_FACTS.length)]
  );
  const nextFunFact = () => {
    let next = funFact;
    while (next === funFact) {
      next = FUN_FACTS[Math.floor(Math.random() * FUN_FACTS.length)];
    }
    setFunFact(next);
  };

  useEffect(() => {
    async function loadData() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setPlants([]);
          setCareLogs([]);
          setLoading(false);
          return;
        }

        // 1) Fetch user's E-Garden plants from backend API first
        let userPlants = [];
        try {
          const res = await fetch(`${API_BASE}/api/plants`);
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            userPlants = json.data.filter(
              (p) => !p.user_id || p.user_id === user.id
            );
          }
        } catch (err) {
          console.warn('API plants fetch failed, trying Supabase:', err);
        }

        // 2) Fallback: Supabase plants table
        if (userPlants.length === 0) {
          const { data: dbPlants, error: plantsError } = await supabase
            .from('plants')
            .select('*')
            .eq('user_id', user.id);

          if (plantsError) console.error('Plants fetch error:', plantsError);
          userPlants = dbPlants || [];
        }

        setPlants(userPlants);
        if (userPlants[0]?.id) setSelectedPlantId(userPlants[0].id);

        // 3) Fetch care logs, filter to only this user's plants
        const { data: logsData, error: logsError } = await supabase
          .from('care_logs')
          .select('*');

        if (logsError) console.error('Care logs fetch error:', logsError);

        const myPlantIds = new Set(userPlants.map((p) => String(p.id)));
        const myLogs = (logsData || []).filter((l) =>
          myPlantIds.has(String(l.plant_id))
        );

        const sortedLogs = myLogs.sort((a, b) => {
          const da = new Date(getLogDate(a) || 0).getTime();
          const db = new Date(getLogDate(b) || 0).getTime();
          return db - da;
        });

        setCareLogs(sortedLogs);
      } catch (err) {
        console.error('Care log load error:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const isSameDay = (a, b) =>
    a && b && new Date(a).toDateString() === new Date(b).toDateString();

  const logsForPlant = (plantId) =>
    careLogs.filter((l) => String(l.plant_id) === String(plantId));

  const getDuePlantsForDate = (date) => {
    const list = [];
    plants.forEach((plant) => {
      const logs = logsForPlant(plant.id);
      const status = getPlantNeedStatus(plant, logs, date);
      if (status.waterDue || status.fertDue) {
        list.push({ plant, status });
      }
    });
    return list;
  };

  const nextWaterDueSet = useMemo(() => {
    const set = new Set();
    plants.forEach((plant) => {
      const logs = careLogs.filter(
        (l) => String(l.plant_id) === String(plant.id)
      );
      const status = getPlantNeedStatus(plant, logs, new Date());
      if (status.nextWaterDueDate) {
        set.add(status.nextWaterDueDate.toDateString());
      }
    });
    return set;
  }, [plants, careLogs]);

  // Calendar droplet:
  // - Full blue 💧 = care log exists on that date (all watered)
  // - Empty outline droplet = next due date for watering (not watered yet)
  const tileContent = ({ date, view }) => {
    if (view !== 'month' || loading) return null;

    const hasLog = careLogs.some((l) => isSameDay(getLogDate(l), date));
    const isNextDue = nextWaterDueSet.has(date.toDateString());

    if (hasLog) {
      return (
        <div className="text-blue-600 text-lg absolute bottom-1 left-1/2 transform -translate-x-1/2">
          💧
        </div>
      );
    }
    if (isNextDue) {
      return <EmptyDroplet />;
    }
    return null;
  };

  const handleDateClick = (date) => {
    setSelectedDate(date);
    setDuePlants(getDuePlantsForDate(date));
    setShowDayModal(true);
  };

  const openLogEventForPlant = (plant) => {
    setSelectedPlantId(plant.id);
    setWatered('Yes');
    setFertilized('No');
    setJournal('');
    setShowDayModal(false);
    setShowModal(true);
  };

  const selectedPlant = plants.find(
    (p) => String(p.id) === String(selectedPlantId)
  );

  const selectedStatus = selectedPlant
    ? getPlantNeedStatus(
        selectedPlant,
        logsForPlant(selectedPlant.id),
        selectedDate
      )
    : null;

  const handleSaveLog = async () => {
    if (!selectedPlantId) {
      showToast('Please select a plant first', 'error');
      return;
    }

    if (!isUuid(selectedPlantId)) {
      showToast(
        'Please add this plant from Dr. Plant / E-Garden before logging care',
        'error'
      );
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const actions = [];
      if (watered === 'Yes') actions.push('Watered');
      if (fertilized === 'Yes') actions.push('Fertilized');
      if (actions.length === 0) actions.push('Checked');

      const actionText = actions.join(' + ');
      const timestamp = buildTimestamp(selectedDate);

      let savedLog = null;
      let saved = false;

      // 1) Try backend API first
      try {
        const res = await fetch(`${API_BASE}/api/care-log`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            plant_id: selectedPlantId,
            action: actionText,
            notes: journal || null,
            timestamp,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.success) {
          saved = true;
          savedLog = json.data || {
            plant_id: selectedPlantId,
            action: actionText,
            notes: journal || null,
            timestamp,
          };
        }
      } catch (err) {
        console.warn('Backend care-log save failed, trying Supabase:', err);
      }

      // 2) Supabase fallback — real columns only
      if (!saved) {
        const payload = {
          plant_id: selectedPlantId,
          action: actionText,
          notes: journal || null,
          timestamp,
        };

        const { data: inserted, error } = await supabase
          .from('care_logs')
          .insert(payload)
          .select()
          .single();

        if (error) throw error;
        savedLog = inserted || payload;
      }

      // Optional +1 watering point
      if (watered === 'Yes' && user?.id) {
        try {
          const { data: profile } = await supabase
            .from('users')
            .select('points')
            .eq('id', user.id)
            .single();

          const newPoints = (profile?.points || 0) + 1;
          const newLevel = getLevelFromPoints(newPoints);

          await supabase
            .from('users')
            .update({ points: newPoints, level: newLevel })
            .eq('id', user.id);
        } catch (e) {
          console.warn('Points update failed:', e);
        }
      }

      setCareLogs((prev) =>
        [savedLog, ...prev].sort((a, b) => {
          const da = new Date(getLogDate(a) || 0).getTime();
          const db = new Date(getLogDate(b) || 0).getTime();
          return db - da;
        })
      );

      showToast(
        `Care log saved for ${selectedPlant?.name || 'plant'}!`,
        'success'
      );
      setShowModal(false);
      setJournal('');
    } catch (err) {
      console.error('Save care log error:', err);
      showToast('Failed to save care log: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg relative font-sans overflow-x-hidden pt-6">
      <header className="flex justify-between items-center px-6 pb-6 relative z-10">
        <h1 className="text-3xl font-bold text-brand-text">Care Log</h1>
      </header>

      <div className="mx-4 md:mx-6 glass-card p-4">
        <div className="custom-calendar">
          <Calendar onChange={handleDateClick} tileContent={tileContent} />
        </div>
      </div>

      {/* 🌟 FUN FACT BOX with Next button */}
      <div className="mx-4 md:mx-6 mt-6 glass-card p-5">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-md font-bold text-brand-dark">Fun Fact !</h3>
          <button
            type="button"
            onClick={nextFunFact}
            className="text-xs font-bold bg-white/60 px-3 py-1 rounded-lg hover:bg-brand-primary hover:text-white transition"
          >
            🔄 Next
          </button>
        </div>
        <p className="text-sm text-brand-text font-medium">{funFact}</p>
      </div>

      <AIScanEntry />

      {/* Needs Care modal */}
      {showDayModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-xl font-bold text-brand-dark">Needs Care</h2>
              <button
                onClick={() => setShowDayModal(false)}
                className="text-gray-500 text-2xl"
              >
                ✕
              </button>
            </div>

            <p className="text-sm text-gray-500 mb-4">
              <span className="font-bold text-black">
                {selectedDate.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })}
              </span>{' '}
              Selected Date
            </p>

            {duePlants.length === 0 ? (
              <p className="text-sm text-gray-500">
                All plants are up to date on this date 🌿
              </p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {duePlants.map(({ plant, status }) => (
                  <div
                    key={plant.id}
                    className="border border-gray-200 rounded-xl p-3 flex flex-col gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => openLogEventForPlant(plant)}
                      className="text-left font-bold text-brand-dark hover:underline"
                    >
                      {plant.name}
                      {plant.species ? (
                        <span className="block text-xs font-normal text-gray-500">
                          {plant.species}
                        </span>
                      ) : null}
                    </button>

                    <div className="flex flex-wrap gap-2">
                      {status.waterDue && (
                        <span className="px-2 py-1 text-xs rounded-md bg-blue-100 text-blue-700 font-semibold pointer-events-none select-none">
                          Not Watered
                        </span>
                      )}
                      {status.fertDue && (
                        <span className="px-2 py-1 text-xs rounded-md bg-amber-100 text-amber-700 font-semibold pointer-events-none select-none">
                          Not Fertilized
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Log Event modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-brand-dark">Log Event</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-500 text-2xl"
              >
                ✕
              </button>
            </div>

            <p className="text-sm text-gray-500 mb-4">
              <span className="font-bold text-black">
                {selectedDate.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })}
              </span>{' '}
              Selected Date
            </p>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <label className="font-semibold text-sm text-gray-700">
                  Watered
                </label>
                <select
                  value={watered}
                  onChange={(e) => setWatered(e.target.value)}
                  className="bg-brand-dark text-white px-4 py-2 rounded-lg outline-none font-medium"
                >
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-semibold text-sm text-gray-700">
                  Plant
                </label>
                <select
                  value={selectedPlantId}
                  onChange={(e) => {
                    setSelectedPlantId(e.target.value);
                    setFertilized('No');
                  }}
                  className="border border-gray-300 rounded-lg p-2 text-sm outline-none font-medium"
                  required
                >
                  <option value="">Select your plant...</option>
                  {plants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.species ? `(${p.species})` : ''}
                    </option>
                  ))}
                </select>

                {plants.length === 0 && !loading && (
                  <p className="text-xs text-red-500 mt-1">
                    No plants in your E-Garden yet. Add one from Dr. Plant first.
                  </p>
                )}
              </div>

              {selectedStatus?.fertDue && (
                <div className="flex justify-between items-center">
                  <label className="font-semibold text-sm text-gray-700">
                    Fertilized
                  </label>
                  <select
                    value={fertilized}
                    onChange={(e) => setFertilized(e.target.value)}
                    className="bg-brand-dark text-white px-4 py-2 rounded-lg outline-none font-medium"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
              )}

              <div className="flex flex-col gap-1">
                <label className="font-semibold text-sm text-gray-700">
                  Journal
                </label>
                <textarea
                  value={journal}
                  onChange={(e) => setJournal(e.target.value)}
                  placeholder="Add any notes about your plant's health today..."
                  className="border border-gray-300 rounded-xl p-3 text-sm h-24 resize-none outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveLog}
              disabled={saving}
              className="w-full mt-6 bg-brand-primary text-white font-bold py-3 rounded-xl shadow-lg hover:opacity-90 transition disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Log'}
            </button>
          </div>
        </div>
      )}

      <style>{`
        .custom-calendar .react-calendar { width: 100%; background: transparent; border: none; font-family: inherit; }
        .custom-calendar .react-calendar__navigation { margin-bottom: 2rem; }
        .custom-calendar .react-calendar__navigation button { color: #2F4F3A; font-weight: 700; font-size: 1.1rem; min-width: 44px; background: none; }
        .custom-calendar .react-calendar__navigation button:enabled:hover,
        .custom-calendar .react-calendar__navigation button:enabled:focus { background-color: rgba(255, 255, 255, 0.3); border-radius: 12px; }
        .custom-calendar .react-calendar__month-view__weekdays__weekday { color: #7A8C7E; text-transform: uppercase; font-size: 0.75rem; font-weight: 700; margin-bottom: 1rem; text-decoration: none; }
        .custom-calendar .react-calendar__month-view__weekdays__weekday abbr { text-decoration: none; }
        .custom-calendar .react-calendar__tile { padding: 1.5rem 0.5rem; color: #2F4F3A; font-weight: 600; background: none; border-radius: 12px; position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; }
        .custom-calendar .react-calendar__tile:enabled:hover,
        .custom-calendar .react-calendar__tile:enabled:focus { background-color: rgba(255, 255, 255, 0.4); }
        .custom-calendar .react-calendar__tile--active { background: #10D98B !important; color: white !important; border-radius: 20px; }
        .custom-calendar .react-calendar__tile--now { background: transparent; border: 2px solid #10D98B !important; border-radius: 20px; }
        .custom-calendar .react-calendar__tile--now.react-calendar__tile--active { background: #10D98B !important; color: white !important; border: 2px solid #10D98B !important; }
      `}</style>
    </div>
  );
}