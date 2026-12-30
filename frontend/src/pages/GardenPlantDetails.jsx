import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { plants } from '../data/plants';
import { useToast } from '../components/Toast';
import careLookup from '../data/care_lookup.json';
import speciesMap from '../data/species_to_care.json';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function normalizeSpecies(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .trim();
}

function findCare(speciesLabel) {
  const want = normalizeSpecies(speciesLabel);
  if (!want) return null;
  const key = Object.keys(speciesMap.map).find(
    (k) => normalizeSpecies(k) === want
  );
  const careKey = key ? speciesMap.map[key] : null;
  return careKey ? careLookup.species[careKey] : null;
}

function getLogDate(log) {
  return log?.timestamp || log?.created_at || null;
}

export default function GardenPlantDetails() {
  const { plantId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const staticPlant = plants.find(
    (item) => String(item.id) === String(plantId)
  );

  const [dbPlant, setDbPlant] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(!staticPlant);
  const [deleting, setDeleting] = useState(false);

  // Load care history (care_logs) for this plant
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/care-logs?plant_id=${encodeURIComponent(plantId)}`
        );
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) setLogs(json.data);
      } catch (err) {
        console.error('Failed to load care history:', err);
      }
    })();
  }, [plantId]);

  // If not a static demo plant, look it up in the database
  useEffect(() => {
    if (staticPlant) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/plants`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setDbPlant(
            json.data.find((p) => String(p.id) === String(plantId)) || null
          );
        }
      } catch (err) {
        console.error('Failed to load plant from database:', err);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plantId]);

  // Care details for a DB plant
  let dbCare = null;
  if (dbPlant) {
    const c = findCare(dbPlant.species) || findCare(dbPlant.name);
    if (c) {
      dbCare = [
        `Light: ${c.light}.`,
        `Watering: ${c.water}.`,
        `Soil: ${c.soil}.`,
        `Fertiliser: ${c.fertilizer}.`,
      ];
    } else {
      dbCare = [
        ...(dbPlant.watering_frequency
          ? [`Watering: ${dbPlant.watering_frequency}.`]
          : []),
        ...(dbPlant.diagnosis_result
          ? [`Last diagnosis: ${dbPlant.diagnosis_result}`]
          : []),
      ];
    }
  }

  const plant = staticPlant
    ? staticPlant
    : dbPlant
    ? {
        id: dbPlant.id,
        name: dbPlant.name,
        species: dbPlant.species,
        image: dbPlant.photo_url || null,
        health: dbPlant.health_status || 'Healthy',
        care: dbCare,
      }
    : null;

  // Build history summary from logs + plant created date
  const validLogs = logs.filter((l) => getLogDate(l));
  const sortedLogsDesc = [...validLogs].sort(
    (a, b) => new Date(getLogDate(b)) - new Date(getLogDate(a))
  );
  const sortedLogsAsc = [...validLogs].sort(
    (a, b) => new Date(getLogDate(a)) - new Date(getLogDate(b))
  );

  const lastWater = sortedLogsDesc.find((l) =>
    String(l.action || '').toLowerCase().includes('water')
  );
  const lastFert = sortedLogsDesc.find((l) =>
    String(l.action || '').toLowerCase().includes('fertil')
  );
  const earliestLog = sortedLogsAsc[0] || null;

  const adoptedAt =
    dbPlant?.created_at ||
    dbPlant?.adopted_at ||
    dbPlant?.added_at ||
    dbPlant?.inserted_at ||
    dbPlant?.diagnosed_at ||
    (earliestLog ? getLogDate(earliestLog) : null);

  // Remove a plant added from Dr. Plant (database rows only)
  const handleDelete = async () => {
    if (!dbPlant) return;
    const ok = window.confirm(
      `Remove ${plant.name} from your garden? This cannot be undone.`
    );
    if (!ok) return;

    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE}/api/plants/${dbPlant.id}`, {
        method: 'DELETE',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Could not remove this plant');
      }
      showToast('Plant removed from garden', 'success');
      navigate('/E-Garden');
    } catch (err) {
      showToast(
        'Could not remove this plant: ' + (err.message || err),
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-center mt-20 text-brand-text">
        Loading plant…
      </div>
    );
  }

  if (!plant) {
    return (
      <div className="p-6 text-center mt-20">
        <h2 className="text-2xl font-bold text-brand-dark mb-4">
          Plant not found
        </h2>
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
          <h1 className="text-4xl font-bold text-brand-dark font-serif">
            My E-Garden
          </h1>
          <p className="text-brand-text italic mt-2 font-handwritten text-xl">
            "It thrives on what I leave behind in the dark."
          </p>
        </header>

        <section className="glass-card p-6 md:p-8 flex flex-col md:flex-row gap-8 mb-8">
          <div className="flex flex-col items-center">
            {plant.image ? (
              <img
                src={plant.image}
                alt={plant.name}
                className="w-48 h-48 object-cover rounded-2xl shadow-md mb-4"
              />
            ) : (
              <div className="w-48 h-48 rounded-2xl shadow-md mb-4 flex items-center justify-center text-6xl bg-white/60">
                🪴
              </div>
            )}
            <h2 className="text-2xl font-bold text-brand-dark font-serif">
              {plant.name}
            </h2>
          </div>

          <div className="flex-1">
            <h3 className="text-lg font-bold text-brand-dark mb-1">
              Species Field:
            </h3>
            <p className="text-brand-text mb-6">{plant.species}</p>

            <h3 className="text-lg font-bold text-brand-dark mb-2">
              Specific Needs:
            </h3>
            <ul className="list-disc list-inside text-brand-text space-y-1">
              {plant.care &&
                plant.care.map((item, index) => (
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
              <li>
                Adopted:{" "}
                {adoptedAt ? new Date(adoptedAt).toLocaleString() : "Not recorded"}
              </li>
              <li>
                Last Watered:{" "}
                {lastWater
                  ? new Date(getLogDate(lastWater)).toLocaleString()
                  : "Not recorded"}
              </li>
              <li>
                Last Fertilized:{" "}
                {lastFert
                  ? new Date(getLogDate(lastFert)).toLocaleString()
                  : "Not recorded"}
              </li>
              <li className="font-bold text-brand-primary">
                Health Status: {plant.health || "Healthy"}
              </li>
            </ul>

            {sortedLogsDesc.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-bold text-brand-dark mb-2">
                  Care Log History
                </h3>
                <ul className="space-y-2 text-brand-text">
                  {sortedLogsDesc.map((log) => (
                    <li key={log.id}>
                      <span className="font-semibold">{log.action}</span>
                      <span className="text-brand-text/60">
                        {" "}
                        · {new Date(getLogDate(log)).toLocaleString()}
                      </span>
                      {log.notes && (
                        <div className="text-sm text-brand-text/70">
                          {log.notes}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {dbPlant && (
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="w-full mt-3 border border-red-300 text-red-600 font-bold py-2.5 rounded-xl hover:bg-red-50 transition disabled:opacity-50"
              >
                {deleting ? "Removing..." : "🗑 Remove from garden"}
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}