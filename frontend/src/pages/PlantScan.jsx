
// PlantScan.jsx — houseplant species + care card, and crop disease mode.
// Drop into: frontend/src/pages/PlantScan.jsx
//
// Needs in frontend/public/models/  (copied from mpj-train/out/tfjs_species and the disease model):
//   public/models/species/model.json + group1-shard*.bin + class_names.json
//   public/models/disease/  (the existing 38-class model: model.json + shards + class_names.json)
// Needs in frontend/src/data/:
//   care_lookup.json       (20 houseplants with water/light/soil/fertilizer)
//   species_to_care.json   (47 dataset labels -> care key, null when unknown)
//
// requires @tensorflow/tfjs in package.json
import { useEffect, useRef, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import careLookup from '../data/care_lookup.json';
import speciesMap from '../data/species_to_care.json';

const IMG = 160;
const CONFIDENCE_MIN = 0.6;

// same maths as training: mobilenet_v2.preprocess_input  ->  x/127.5 - 1
function toTensor(imgEl) {
  return tf.browser
    .fromPixels(imgEl)
    .resizeNearestNeighbor([IMG, IMG])
    .toFloat()
    .div(127.5)
    .sub(1)
    .expandDims();
}

async function loadModel(path) {
  const model = await tf.loadLayersModel(`${path}/model.json`);
  const names = await (await fetch(`${path}/class_names.json`)).json();
  return { model, names };
}

function topK(probs, names, k = 3) {
  return Array.from(probs)
    .map((p, i) => ({ label: names[i], p }))
    .sort((a, b) => b.p - a.p)
    .slice(0, k);
}

// "Corn_(maize)___Common_rust_"  ->  "Common rust"
// "Tomato___Late_blight"          ->  "Late blight"
function diseaseLabel(label) {
  const raw = label.includes('___') ? label.split('___')[1] : label;
  const txt = raw.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  return txt ? txt.charAt(0).toUpperCase() + txt.slice(1) : label;
}

function CareCard({ label }) {
  const key = speciesMap.map[label];
  const care = key ? careLookup.species[key] : null;

  if (!care) {
    return (
      <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
        Care info not available for this species yet.
      </div>
    );
  }
  return (
    <div className="mt-4 rounded-xl border border-green-200 bg-white p-4 shadow-sm">
      <h3 className="font-bold text-green-800 mb-2">{care.display_name}</h3>
      <ul className="text-sm text-gray-700 space-y-1">
        <li>💧 <strong>Water:</strong> {care.water}</li>
        <li>☀️ <strong>Light:</strong> {care.light}</li>
        <li>🪴 <strong>Soil:</strong> {care.soil}</li>
        <li>🌱 <strong>Fertiliser:</strong> {care.fertilizer}</li>
      </ul>
    </div>
  );
}

export default function PlantScan() {
  const [mode, setMode] = useState('species');        // 'species' | 'disease'
  const [status, setStatus] = useState('loading');    // loading | ready | error
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);         // { top: [...], ms }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const models = useRef({ species: null, disease: null });
  const imgRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        models.current.species = await loadModel('/models/species');
        try { models.current.disease = await loadModel('/models/disease'); } catch { /* optional */ }
        // warm-up: the first predict() compiles WebGL shaders and can take 1-12 s.
        // Run a throwaway prediction now so the user's first real photo stays fast.
        for (const m of Object.values(models.current)) {
          if (!m) continue;
          const dummy = tf.zeros([1, IMG, IMG, 3]);
          const p = m.model.predict(dummy);
          await p.data();
          dummy.dispose(); p.dispose();
        }
        setStatus('ready');
      } catch (e) {
        setErr(`Model failed to load: ${e.message}`);
        setStatus('error');
      }
    })();
  }, []);

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResult(null); setErr('');
    setPreview(URL.createObjectURL(file));

    const img = new Image();
    img.src = URL.createObjectURL(file);
    await new Promise((res) => { img.onload = res; img.onerror = res; });
    imgRef.current = img;
  };

  const analyze = async () => {
    const img = imgRef.current;
    const m = models.current[mode];
    if (!img || !m) return;
    setBusy(true); setErr('');
    try {
      const t0 = performance.now();
      const x = toTensor(img);
      const probs = Array.from(await m.model.predict(x).data());
      x.dispose();
      setResult({ top: topK(probs, m.names), ms: Math.round(performance.now() - t0) });
    } catch (e) {
      setErr(`Prediction failed: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const best = result?.top?.[0];
  const lowConfidence = best && best.p < CONFIDENCE_MIN;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-green-800 mb-1">Dr. Plant</h1>
      <p className="text-gray-600 mb-4">
        Photograph a single leaf on a plain background for the best result.
      </p>

      <div className="flex gap-2 mb-4">
        {[['species', 'Identify plant + care'], ['disease', 'Check disease (crops)']].map(([k, txt]) => (
          <button
            key={k}
            onClick={() => { setMode(k); setResult(null); }}
            className={`px-4 py-2 rounded-lg text-sm font-semibold border ${
              mode === k ? 'bg-green-600 text-white border-green-600' : 'bg-white text-green-700 border-green-300'
            }`}
          >
            {txt}
          </button>
        ))}
      </div>

      {status === 'error' && (
        <div className="p-4 mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{err}</div>
      )}

      <label className="block border-2 border-dashed border-green-300 rounded-xl p-6 text-center bg-green-50 cursor-pointer">
        <input type="file" accept="image/*" capture="environment" onChange={onPick} className="hidden" />
        {preview
          ? <img src={preview} alt="preview" className="max-h-64 mx-auto rounded-lg" />
          : <span className="text-gray-500">Tap to take or choose a photo</span>}
      </label>

      <button
        onClick={analyze}
        disabled={!preview || busy || status !== 'ready'}
        className="w-full mt-4 bg-green-600 text-white py-3 rounded-lg font-bold disabled:bg-gray-400"
      >
        {status === 'loading' ? 'Loading AI model…' : busy ? 'Analysing…' : 'Analyse'}
      </button>

      {err && <p className="text-red-600 text-sm mt-2">{err}</p>}

      {result && (
        <div className="mt-6">
          <h2 className="text-xl font-bold text-gray-800">
            {mode === 'disease' ? diseaseLabel(best.label) : best.label}
            <span className="ml-2 text-green-600">{(best.p * 100).toFixed(1)}%</span>
          </h2>

          {lowConfidence && (
            <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              Confidence is under 60%. Try again with one leaf filling the frame on a plain background.
            </div>
          )}

          {mode === 'species' && <CareCard label={best.label} />}
        </div>
      )}
    </div>
  );
}
