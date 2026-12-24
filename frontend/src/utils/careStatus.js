import careLookup from '../data/care_lookup.json';
import speciesMap from '../data/species_to_care.json';

export function normalizeSpecies(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/spp\.?/g, '')
    .replace(/[^a-z\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findCareForPlant(plant) {
  const candidates = [plant?.species, plant?.name].filter(Boolean);
  const keys = Object.keys(careLookup.species || {});

  for (const raw of candidates) {
    const target = normalizeSpecies(raw);
    if (!target) continue;

    const direct = keys.find((k) => normalizeSpecies(k) === target);
    if (direct) return careLookup.species[direct];

    const mapKey = Object.keys(speciesMap.map || {}).find(
      (k) => normalizeSpecies(k) === target
    );
    if (mapKey) {
      const careKey = speciesMap.map[mapKey];
      if (careLookup.species?.[careKey]) return careLookup.species[careKey];
    }

    const aliasKey = keys.find((k) => {
      const entry = careLookup.species[k];
      const aliases = (entry?.aliases || []).map(normalizeSpecies);
      return (
        normalizeSpecies(entry?.display_name) === target ||
        aliases.includes(target) ||
        aliases.some((a) => a && (a.includes(target) || target.includes(a)))
      );
    });
    if (aliasKey) return careLookup.species[aliasKey];

    const partialKey = keys.find((k) => {
      const n = normalizeSpecies(k);
      return n && (n.includes(target) || target.includes(n));
    });
    if (partialKey) return careLookup.species[partialKey];
  }

  return null;
}

export function parseIntervalDays(text) {
  const t = String(text || '').toLowerCase();

  if (
    t.includes('consistently moist') ||
    t.includes('keep lightly moist') ||
    t.includes('keep slightly moist')
  )
    return 2;
  if (t.includes('weekly')) return 7;
  if (t.includes('monthly')) return 30;
  if (t.includes('twice a year')) return 180;
  if (t.includes('in spring')) return 90;
  if (t.includes('4-6 weeks')) return 35;
  if (t.includes('2-4 weeks')) return 21;
  if (t.includes('2 weeks')) return 14;
  if (t.includes('6 weeks')) return 42;
  if (t.includes('10 days')) return 10;
  if (t.includes('7-10 days')) return 9;
  if (t.includes('every 2 months')) return 60;
  if (t.includes('6-8 weeks')) return 49;

  const weekRange = t.match(/(\d+)\s*-\s*(\d+)\s*weeks?/);
  if (weekRange) {
    const avg = (Number(weekRange[1]) + Number(weekRange[2])) / 2;
    return Math.round(avg * 7);
  }

  const weekSingle = t.match(/every\s+(\d+)\s*weeks?/);
  if (weekSingle) return Number(weekSingle[1]) * 7;

  const daySingle = t.match(/every\s+(\d+)\s*days?/);
  if (daySingle) return Number(daySingle[1]);

  return 7;
}

export function getLogDate(log) {
  return log?.timestamp || log?.created_at || null;
}

export function getPlantNeedStatus(plant, logs = [], selectedDate = new Date()) {
  const care = findCareForPlant(plant);

  const waterInterval = parseIntervalDays(
    care?.water || plant?.watering_frequency || 'weekly'
  );
  const fertInterval = parseIntervalDays(care?.fertilizer || 'monthly');

  const logsWithDate = logs
    .map((l) => ({ ...l, _date: getLogDate(l) }))
    .filter((l) => l._date)
    .sort((a, b) => new Date(b._date) - new Date(a._date));

  const lastWater = logsWithDate.find((l) =>
    String(l.action || '').toLowerCase().includes('water')
  );
  const lastFert = logsWithDate.find((l) =>
    String(l.action || '').toLowerCase().includes('fertil')
  );

  // earliest log date = proxy for when the plant started being tracked
  const earliestLog = logsWithDate[logsWithDate.length - 1];

  const daysSince = (dateStr) => {
    const d = new Date(dateStr);
    const diff = Math.floor((selectedDate - d) / (1000 * 60 * 60 * 24));
    return Math.max(diff, 0);
  };

  const waterDue = lastWater
    ? daysSince(lastWater._date) >= waterInterval
    : true;

  const fertDue = lastFert
    ? daysSince(lastFert._date) >= fertInterval
    : earliestLog
    ? daysSince(earliestLog._date) >= fertInterval
    : false;

  const nextWaterDueDate = lastWater
    ? (() => {
        const d = new Date(lastWater._date);
        d.setDate(d.getDate() + waterInterval);
        return d;
      })()
    : new Date();

  return {
    care,
    waterDue,
    fertDue,
    waterLabel: care?.water || 'Water when top soil is dry',
    fertLabel: care?.fertilizer || 'Fertilize monthly',
    waterInterval,
    fertInterval,
    lastWater,
    lastFert,
    nextWaterDueDate,
  };
}