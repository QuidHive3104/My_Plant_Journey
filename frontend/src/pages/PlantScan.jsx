
// PlantScan.jsx — houseplant species + care card, and crop disease mode.
// Needs in frontend/public/models/  : species/ (47-class) and disease/ (38-class)
// Needs in frontend/src/data/       : care_lookup.json + species_to_care.json
//
// KAN-68: when the top prediction is under 70% (probably a blurry photo, or a plant we
// do not know), a popup asks the user to retake the photo or to request the species.
// "No thanks" closes the popup and shows a general (not species-specific) care card.
//
// requires @tensorflow/tfjs in package.json
import { useEffect, useRef, useState } from 'react';
import * as tf from '@tensorflow/tfjs';
import { supabase } from '../lib/supabaseClient';
import careLookup from '../data/care_lookup.json';
import speciesMap from '../data/species_to_care.json';

const IMG = 160;
const CONFIDENCE_MIN = 0.7;

// KAN-68: shown when the user dismisses the low-confidence popup (not species-specific).
const GENERIC_CARE = {
  water: 'Water when the top soil feels dry',
  light: 'Bright indirect light',
  soil: 'Well-draining potting mix',
  fertilizer: 'Balanced liquid fertiliser monthly in the growing season',
};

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

// KAN-68: general care card (no species data) — shown after "No thanks"
function GenericCareCard() {
  return (
    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
      <h3 className="font-bold text-amber-800 mb-2">General care (not species-specific)</h3>
      <ul className="text-sm text-amber-900 space-y-1">
        <li>💧 <strong>Water:</strong> {GENERIC_CARE.water}</li>
        <li>☀️ <strong>Light:</strong> {GENERIC_CARE.light}</li>
        <li>🪴 <strong>Soil:</strong> {GENERIC_CARE.soil}</li>
        <li>🌱 <strong>Fertiliser:</strong> {GENERIC_CARE.fertilizer}</li>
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

  // KAN-68 state
  const [lowOpen, setLowOpen] = useState(false);
  const [dismissedLow, setDismissedLow] = useState(false);
  const [requested, setRequested] = useState(false);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState('');

  const models = useRef({ species: null, disease: null });
  const imgRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        models.current.species = await loadModel('/models/species');
        try { models.current.disease = await loadModel('/models/disease'); } catch { /* optional */ }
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
    setDismissedLow(false); setRequested(false); setToast('');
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
    setBusy(true); setErr(''); setToast('');
    setDismissedLow(false); setRequested(false);
    try {
      const t0 = performance.now();
      const x = toTensor(img);
      const probs = Array.from(await m.model.predict(x).data());
      x.dispose();
      const top = topK(probs, m.names);
      setResult({ top, ms: Math.round(performance.now() - t0) });
      // KAN-68: low confidence in species mode -> ask retake or request the species
      if (mode === 'species' && top[0].p < CONFIDENCE_MIN) {
        setLowOpen(true);
      }
    } catch (e) {
      setErr(`Prediction failed: ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  // KAN-68: "Upload another photo" -> clear the result and open the file picker again
  const retake = () => {
    setLowOpen(false);
    setResult(null);
    setPreview(null);
    setDismissedLow(false);
    setRequested(false);
    setToast('');
    if (fileRef.current) {
      fileRef.current.value = '';
      fileRef.current.click();
    }
  };

  // KAN-68: "Request this species" -> one row in species_requests (staff reviews it in Supabase)
  const sendRequest = async () => {
    const bestNow = result?.top?.[0];
    if (!bestNow) return;
    setSending(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Please log in again and retry.');
      const { error } = await supabase.from('species_requests').insert({
        user_id: user.id,
        predicted_label: bestNow.label,
        confidence: Number(bestNow.p.toFixed(4)),
      });
      if (error) throw error;
      setLowOpen(false);
      setRequested(true);
      setToast('Request sent — our team will add it soon.');
    } catch (e) {
      setToast(`Could not send request: ${e.message}`);
    } finally {
      setSending(false);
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
            onClick={() => { setMode(k); setResult(null); setDismissedLow(false); setRequested(false); }}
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
        <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={onPick} className="hidden" />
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

      {toast && (
        <div className={`mt-4 p-3 rounded-lg text-sm ${
          toast.startsWith('Could not')
            ? 'bg-red-50 border border-red-200 text-red-700'
            : 'bg-green-50 border border-green-200 text-green-800'
        }`}>
          {toast}
        </div>
      )}

      {result && (
        <div className="mt-6">
          <h2 className="text-xl font-bold text-gray-800">
            {mode === 'disease' ? diseaseLabel(best.label) : best.label}
            <span className="ml-2 text-green-600">{(best.p * 100).toFixed(1)}%</span>
          </h2>

          {lowConfidence && mode === 'disease' && (
            <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              Confidence is under 70%. Try again with one leaf filling the frame on a plain background.
            </div>
          )}

          {/* KAN-68: species mode low confidence -> no species card; popup or generic card instead */}
          {mode === 'species' && !lowConfidence && <CareCard label={best.label} />}
          {mode === 'species' && lowConfidence && dismissedLow && !requested && <GenericCareCard />}
          {mode === 'species' && requested && (
            <div className="mt-4 p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm">
              ✅ Request sent — our team will add this species soon.
            </div>
          )}
        </div>
      )}

      {/* KAN-68: low-confidence popup */}
      {lowOpen && best && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-bold text-gray-800 mb-1">We're not sure about this one</h3>
            <p className="text-sm text-gray-600 mb-4">
              Confidence is only <strong>{(best.p * 100).toFixed(1)}%</strong>. This may be a blurry photo, or a plant
              we don't have yet. What would you like to do?
            </p>
            <div className="space-y-2">
              <button
                onClick={retake}
                className="w-full bg-green-600 text-white py-2.5 rounded-lg font-semibold"
              >
                📷 Upload another photo
              </button>
              <button
                onClick={sendRequest}
                disabled={sending}
                className="w-full bg-white text-green-700 border border-green-300 py-2.5 rounded-lg font-semibold disabled:opacity-60"
              >
                {sending ? 'Sending…' : '➕ Add as a new plant (request it)'}
              </button>
              <button
                onClick={() => { setLowOpen(false); setDismissedLow(true); }}
                className="w-full text-gray-500 text-sm py-1.5"
              >
                No thanks
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
