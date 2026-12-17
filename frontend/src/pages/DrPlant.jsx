import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import careLookup from "../data/care_lookup.json";
import speciesMap from "../data/species_to_care.json";
import {
  CONFIDENCE_MIN,
  toTensor,
  loadModel,
  topK,
  diseaseLabel,
  warmUp,
  fileToImage,
} from "../lib/plantAi";

const API_BASE = "http://localhost:5000";

// "Monstera Deliciosa (Monstera deliciosa)" -> "monstera deliciosa"
function normalizeName(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .trim();
}

export default function DrPlant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [plants, setPlants] = useState([]);
  const [selectedPlantId, setSelectedPlantId] = useState("");
  const [aiStatus, setAiStatus] = useState("loading"); // loading | ready | error
  const [aiError, setAiError] = useState("");
  const navigate = useNavigate();

  const models = useRef({ species: null, disease: null });
  const retryRef = useRef(null);       // hidden input used by "Upload another photo"
  const retryModeRef = useRef("identify");

  // Fetch user's plants so they can select which plant receives the diagnosis
  useEffect(() => {
    const fetchPlants = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/plants`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setPlants(json.data);
          if (json.data.length > 0) {
            setSelectedPlantId(json.data[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to load plants for Dr. Plant:", err);
      }
    };

    fetchPlants();
  }, []);

  // Load the real TensorFlow.js models (species 47 classes + disease 38 classes)
  useEffect(() => {
    (async () => {
      try {
        models.current.species = await loadModel("/models/species");
        try {
          models.current.disease = await loadModel("/models/disease");
        } catch {
          /* disease model is optional */
        }
        for (const m of Object.values(models.current)) {
          if (m) await warmUp(m.model);
        }
        setAiStatus("ready");
      } catch (e) {
        setAiError(e.message);
        setAiStatus("error");
      }
    })();
  }, []);

  const addAi = (msg) => setMessages((prev) => [...prev, msg]);

  const patchMsg = (index, fields) =>
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, ...fields } : m)));

  // "Upload another photo" -> open the file picker again with the same action type
  const handleRetry = (mode) => {
    retryModeRef.current = mode || "identify";
    if (retryRef.current) {
      retryRef.current.value = "";
      retryRef.current.click();
    }
  };

  // Image upload -> run the real model -> build the AI reply
  const handleImageChange = async (e, actionType) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = ""; // allow choosing the same file again

    const imageUrl = URL.createObjectURL(file);

    // Add user message
    const userMsg = {
      role: "user",
      type: "image",
      content: imageUrl,
      prompt: actionType === "diagnose" ? "Diagnose this plant" : "Identify this species",
    };
    setMessages((prev) => [...prev, userMsg]);

    const m = models.current[actionType === "diagnose" ? "disease" : "species"];
    if (aiStatus !== "ready" || !m) {
      addAi({
        role: "ai",
        kind: "info",
        content:
          aiStatus === "error"
            ? `AI model failed to load: ${aiError}`
            : "The AI model is still loading… please try again in a second.",
      });
      return;
    }

    try {
      const { img } = await fileToImage(file);
      const x = toTensor(img);
      const probs = Array.from(await m.model.predict(x).data());
      x.dispose();

      const top = topK(probs, m.names);
      const best = top[0];
      const pct = (best.p * 100).toFixed(1);
      const low = best.p < CONFIDENCE_MIN;

      if (actionType === "diagnose") {
        if (low) {
          addAi({
            role: "ai",
            kind: "low",
            mode: "diagnose",
            p: best.p,
            content: `Confidence is under ${Math.round(CONFIDENCE_MIN * 100)}%. Try again with one leaf filling the frame on a plain background.`,
          });
        } else {
          // also run the houseplant species model on the same photo -> "Plant: <species> (xx%)"
          let speciesGuess = null;
          const spModel = models.current.species;
          if (spModel) {
            try {
              const sx = toTensor(img);
              const spProbs = Array.from(await spModel.model.predict(sx).data());
              sx.dispose();
              const spTop = topK(spProbs, spModel.names)[0];
              speciesGuess = { label: spTop.label, p: spTop.p };
            } catch {
              /* ignore */
            }
          }

          // crop name from the label:  "Tomato___Late_blight" -> "Tomato"
          const crop = best.label.includes("___")
            ? best.label.split("___")[0].replace(/_/g, " ").replace(/\s+/g, " ").trim()
            : "";

          // refresh the garden so the chips show the user's own plants
          let garden = plants;
          try {
            const res = await fetch(`${API_BASE}/api/plants`);
            const json = await res.json();
            if (json.success && Array.isArray(json.data)) {
              garden = json.data;
              setPlants(json.data);
            }
          } catch {
            /* keep the plants we already had */
          }

          let myId = null;
          try {
            const { data: { user } } = await supabase.auth.getUser();
            myId = user?.id || null;
          } catch {
            /* ignore */
          }
          const mine = (garden || []).filter((pl) => !myId || pl.user_id === myId);

          // KAN-68: does the user's E-Garden already have this species?
          // (use the species model name — NOT the crop name from the disease label)
          const spName = speciesGuess?.label || "";
          const dupPlants = spName
            ? mine.filter((pl) => normalizeName(pl.species || pl.name) === normalizeName(spName))
            : [];

          addAi({
            role: "ai",
            kind: "disease",
            isDiagnosis: true,
            label: best.label,
            crop,
            p: best.p,
            file,
            saveState: "ask", // ask | saving | saved | error
            addState: "idle", // idle | saving | added | error
            speciesLabel: speciesGuess?.label || null,
            speciesP: speciesGuess?.p ?? null,
            dupPlants,
            content: `This looks like **${diseaseLabel(best.label)}** (${pct}%).`,
          });
        }
        return;
      }

      // ---- Identify species ----
      if (low) {
        addAi({
          role: "ai",
          kind: "low",
          mode: "identify",
          p: best.p,
          content: `I'm not sure about this one (${pct}%). This may be a blurry photo, or a plant I don't know yet. Please upload a clearer photo.`,
        });
        return;
      }

      const careKey = speciesMap.map[best.label] || null;
      const care = careKey ? careLookup.species[careKey] : null;

      // Refresh the garden to check whether this species is already there
      let garden = plants;
      try {
        const res = await fetch(`${API_BASE}/api/plants`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          garden = json.data;
          setPlants(json.data);
          setSelectedPlantId((prev) => prev || json.data[0]?.id || "");
        }
      } catch {
        /* keep the plants we already had */
      }

      // only the logged-in user's own plants count as "already in your garden"
      let myId = null;
      try {
        const { data: { user } } = await supabase.auth.getUser();
        myId = user?.id || null;
      } catch {
        /* ignore */
      }
      const mine = (garden || []).filter((pl) => !myId || pl.user_id === myId);
      const dup = mine.find(
        (pl) => normalizeName(pl.species || pl.name) === normalizeName(best.label)
      );

      addAi({
        role: "ai",
        kind: "species",
        label: best.label,
        p: best.p,
        care,
        duplicateName: dup ? dup.name || dup.species : null,
        addState: dup ? "duplicate" : "asking",
        file,
        content: `This looks like **${best.label}** (${pct}%).`,
      });
    } catch (err) {
      addAi({ role: "ai", kind: "info", content: `Something went wrong: ${err.message}` });
    }
  };

  // "Yes, add" -> upload the photo to Supabase Storage -> POST /api/plants
  const handleAddToGarden = async (index) => {
    const msg = messages[index];
    if (!msg || msg.addState === "saving" || msg.addState === "added") return;

    patchMsg(index, { addState: "saving", addError: "" });

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please log in again and retry.");

      let photoUrl = null;
      if (msg.file) {
        try {
          const ext = (msg.file.name.split(".").pop() || "jpg").toLowerCase();
          const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
          const { error: upErr } = await supabase.storage.from("plant-photos").upload(path, msg.file);
          if (!upErr) {
            const { data } = supabase.storage.from("plant-photos").getPublicUrl(path);
            photoUrl = data?.publicUrl || null;
          }
        } catch {
          /* photo upload failed -> still add the plant without a photo */
        }
      }

      const res = await fetch(`${API_BASE}/api/plants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: user.id,
          name: msg.care?.display_name || msg.label,
          species: msg.label,
          photo_url: photoUrl,
          health_status: "Healthy",
          watering_frequency: msg.care?.water || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Could not add this plant");
      }

      patchMsg(index, { addState: "added", photoUrl });

      // refresh the Target Plant dropdown
      try {
        const r = await fetch(`${API_BASE}/api/plants`);
        const j = await r.json();
        if (j.success && Array.isArray(j.data)) setPlants(j.data);
      } catch {
        /* ignore */
      }
    } catch (err) {
      patchMsg(index, { addState: "error", addError: err.message || "Could not add this plant" });
    }
  };

  const handleDismiss = (index) => patchMsg(index, { addState: "dismissed" });

  const handleSendText = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    setMessages((prev) => [...prev, { role: "user", type: "text", content: input }]);
    setInput("");

    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          content:
            "I'm a plant doctor, not a mind reader! Try uploading a photo of your plant's leaves so I can help.",
        },
      ]);
    }, 800);
  };

  const startNewChat = () => {
    setMessages([]);
    setInput("");
  };

  // KAN-68: Diagnose -> user picked a plant chip -> PATCH diagnosis + POST care-log (cure history)
  const handleSaveDiagnosisTo = async (index, plant) => {
    const msg = messages[index];
    if (!msg || msg.saveState === "saving") return;
    patchMsg(index, { saveState: "saving", saveError: "" });

    const diagnosisText = `${diseaseLabel(msg.label)} (${(msg.p * 100).toFixed(1)}%)`;

    try {
      const res = await fetch(`${API_BASE}/api/plants/${plant.id}/diagnosis`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          diagnosis_result: diagnosisText,
          health_status: "Needs Care",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || "Could not save diagnosis");

      // KAN-68: log the cure history
      try {
        await fetch(`${API_BASE}/api/care-log`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            plant_id: plant.id,
            action: `Diagnosed: ${diseaseLabel(msg.label)}`,
            notes: `AI diagnosis - ${diagnosisText}`,
          }),
        });
      } catch {
        /* history log is optional */
      }

      patchMsg(index, { saveState: "saved", savedName: plant.name || plant.species });
    } catch (err) {
      patchMsg(index, { saveState: "error", saveError: err.message || "Could not save diagnosis" });
    }
  };

  // KAN-68: Diagnose -> plant not in the garden -> add it (with the uploaded photo) + log history
  const handleAddDiagnosedPlant = async (index) => {
    const msg = messages[index];
    if (!msg || msg.addState === "saving" || msg.addState === "added") return;
    patchMsg(index, { addState: "saving", addError: "" });

    const diagnosisText = `${diseaseLabel(msg.label)} (${(msg.p * 100).toFixed(1)}%)`;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please log in again and retry.");

      let photoUrl = null;
      if (msg.file) {
        try {
          const ext = (msg.file.name.split(".").pop() || "jpg").toLowerCase();
          const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
          const { error: upErr } = await supabase.storage.from("plant-photos").upload(path, msg.file);
          if (!upErr) {
            const { data } = supabase.storage.from("plant-photos").getPublicUrl(path);
            photoUrl = data?.publicUrl || null;
          }
        } catch {
          /* keep photoUrl null */
        }
      }

      const res = await fetch(`${API_BASE}/api/plants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: user.id,
          name: msg.speciesLabel || msg.crop || "My plant",
          species: msg.speciesLabel || msg.crop || null,
          photo_url: photoUrl,
          health_status: "Needs Care",
          diagnosis_result: diagnosisText,
          diagnosed_at: new Date().toISOString(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || "Could not add this plant");

      // log the cure history for the newly added plant
      const newPlant = Array.isArray(json.data) ? json.data[0] : json.data;
      if (newPlant?.id) {
        try {
          await fetch(`${API_BASE}/api/care-log`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              plant_id: newPlant.id,
              action: `Diagnosed: ${diseaseLabel(msg.label)}`,
              notes: `AI diagnosis - ${diagnosisText}`,
            }),
          });
        } catch {
          /* optional */
        }
      }

      patchMsg(index, { addState: "added" });

      // refresh my plants for the chips
      try {
        const r = await fetch(`${API_BASE}/api/plants`);
        const j = await r.json();
        if (j.success && Array.isArray(j.data)) {
          setPlants(j.data);
        }
      } catch {
        /* ignore */
      }
    } catch (err) {
      patchMsg(index, { addState: "error", addError: err.message || "Could not add this plant" });
    }
  };

  return (
    <div className="flex h-[calc(100vh-80px)] bg-brand-bg overflow-hidden">
      {/* hidden input used by the "Upload another photo" button */}
      <input
        ref={retryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleImageChange(e, retryModeRef.current)}
      />

      {/* 🟢 LEFT SIDEBAR (Chat History) */}
      <div
        className={`${
          isSidebarOpen ? "w-64" : "w-0"
        } bg-brand-dark/5 border-r border-brand-dark/10 transition-all duration-300 flex flex-col hidden md:flex`}
      >
        <div className="p-4">
          <button
            onClick={startNewChat}
            className="w-full bg-white border border-brand-dark/20 text-brand-dark font-bold py-2 rounded-xl hover:bg-brand-primary hover:text-white hover:border-brand-primary transition flex items-center justify-center gap-2"
          >
            <span>+</span> New Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <p className="text-xs font-bold text-brand-dark/50 uppercase tracking-wider mb-2">
            Recent
          </p>
          <button className="w-full text-left text-sm p-2 rounded-lg hover:bg-white/50 text-brand-text truncate">
            Monstera Diagnosis
          </button>
          <button className="w-full text-left text-sm p-2 rounded-lg hover:bg-white/50 text-brand-text truncate">
            How to water Bonsai
          </button>
        </div>
      </div>

      {/* 🟢 MAIN CHAT AREA */}
      <div className="flex-1 flex flex-col relative">
        {/* Header with Target Plant Selector */}
        <div className="p-4 flex flex-wrap items-center justify-between gap-2 border-b border-brand-dark/10">
          <button
            className="md:hidden text-brand-dark font-bold"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          >
            ☰
          </button>
          <div className="flex items-center gap-2 ml-auto">
            <label
              htmlFor="target-plant-select"
              className="text-xs font-bold text-brand-dark/70"
            >
              Target Plant:
            </label>
            <select
              id="target-plant-select"
              value={selectedPlantId}
              onChange={(e) => setSelectedPlantId(e.target.value)}
              className="bg-white border border-brand-dark/20 rounded-lg px-3 py-1.5 text-sm text-brand-dark outline-none"
            >
              {plants.length === 0 ? (
                <option value="">No plants found</option>
              ) : (
                plants.map((plant) => (
                  <option key={plant.id} value={plant.id}>
                    {plant.name} {plant.species ? `(${plant.species})` : ""}
                  </option>
                ))
              )}
            </select>
            <span className="text-sm font-bold text-brand-dark/50 hidden sm:inline">
              Dr. Plant AI
            </span>
          </div>
        </div>

        {/* Chat History / Greeting */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center">
          {messages.length === 0 ? (
            // 🌟 EMPTY STATE
            <div className="max-w-3xl w-full mt-10 md:mt-20 flex flex-col items-center">
              <h1 className="text-4xl md:text-5xl font-serif text-brand-dark mb-8 text-center flex items-center gap-3">
                <span className="text-brand-primary">✺</span> How can I help your garden today?
              </h1>

              {aiStatus !== "ready" && (
                <p className="text-xs text-brand-text/60 mb-4">
                  {aiStatus === "error" ? `AI model failed to load: ${aiError}` : "Loading AI model…"}
                </p>
              )}

              {/* Action Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-8">
                {/* Diagnose Card */}
                <label className="glass-card p-6 flex flex-col items-center cursor-pointer hover:border-brand-primary transition group">
                  <div className="text-4xl mb-3 group-hover:scale-110 transition">🩺</div>
                  <h3 className="font-bold text-brand-dark text-lg">Diagnose Plant</h3>
                  <p className="text-sm text-center text-brand-text/70 mt-1">
                    Upload a photo to check for diseases.
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageChange(e, "diagnose")}
                  />
                </label>

                {/* Identify Card */}
                <label className="glass-card p-6 flex flex-col items-center cursor-pointer hover:border-brand-primary transition group">
                  <div className="text-4xl mb-3 group-hover:scale-110 transition">🔍</div>
                  <h3 className="font-bold text-brand-dark text-lg">Identify Species</h3>
                  <p className="text-sm text-center text-brand-text/70 mt-1">
                    Upload a photo to find out what plant this is.
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageChange(e, "identify")}
                  />
                </label>
              </div>
            </div>
          ) : (
            // 🌟 CHAT BUBBLES
            <div className="w-full max-w-3xl space-y-6 pb-20">
              {messages.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] p-4 rounded-2xl ${
                      msg.role === "user"
                        ? "bg-brand-primary text-white rounded-tr-sm"
                        : "glass-card text-brand-text rounded-tl-sm"
                    }`}
                  >
                    {msg.type === "image" ? (
                      <div>
                        <p className="mb-2 text-sm opacity-90">{msg.prompt}</p>
                        <img
                          src={msg.content}
                          alt="Upload"
                          className="max-w-xs rounded-xl shadow-sm"
                        />
                      </div>
                    ) : (
                      <div>
                        <p className="whitespace-pre-wrap">{msg.content}</p>

                        {/* KAN-48: care card for a confident species result */}
                        {msg.kind === "species" && msg.care && (
                          <div className="mt-3 p-3 rounded-xl bg-white/70 border border-brand-dark/10 text-sm space-y-1">
                            <p className="font-bold text-brand-dark">{msg.care.display_name}</p>
                            <p>💧 <strong>Water:</strong> {msg.care.water}</p>
                            <p>☀️ <strong>Light:</strong> {msg.care.light}</p>
                            <p>🪴 <strong>Soil:</strong> {msg.care.soil}</p>
                            <p>🌱 <strong>Fertiliser:</strong> {msg.care.fertilizer}</p>
                          </div>
                        )}
                        {msg.kind === "species" && !msg.care && (
                          <p className="mt-2 text-sm text-amber-700">
                            Care info not available for this species yet.
                          </p>
                        )}

                        {/* Low confidence -> retake */}
                        {msg.kind === "low" && (
                          <div className="mt-3">
                            <button
                              type="button"
                              onClick={() => handleRetry(msg.mode || "identify")}
                              className="bg-brand-primary text-white text-xs font-bold px-3.5 py-1.5 rounded-lg hover:opacity-90 transition"
                            >
                              📷 Upload another photo
                            </button>
                          </div>
                        )}

                        {/* Already in the garden */}
                        {msg.kind === "species" && msg.addState === "duplicate" && (
                          <div className="mt-3 pt-3 border-t border-brand-dark/10">
                            <p className="text-sm">
                              You already have a <strong>{msg.duplicateName}</strong> in your garden 🌿
                            </p>
                            <button
                              type="button"
                              onClick={() => navigate("/e-garden")}
                              className="mt-2 bg-brand-primary text-white text-xs font-bold px-3.5 py-1.5 rounded-lg hover:opacity-90 transition"
                            >
                              View in E-Garden
                            </button>
                          </div>
                        )}

                        {/* Ask to add */}
                        {msg.kind === "species" && (msg.addState === "asking" || msg.addState === "saving" || msg.addState === "error") && (
                          <div className="mt-3 pt-3 border-t border-brand-dark/10">
                            <p className="text-sm font-semibold mb-2">Add to your E-Garden?</p>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleAddToGarden(index)}
                                disabled={msg.addState === "saving"}
                                className="bg-brand-primary text-white text-xs font-bold px-3.5 py-1.5 rounded-lg hover:opacity-90 transition disabled:opacity-50"
                              >
                                {msg.addState === "saving" ? "Adding..." : "✅ Yes, add"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDismiss(index)}
                                disabled={msg.addState === "saving"}
                                className="bg-white border border-brand-dark/20 text-brand-dark text-xs font-bold px-3.5 py-1.5 rounded-lg hover:bg-gray-50 transition"
                              >
                                No thanks
                              </button>
                            </div>
                            {msg.addState === "error" && (
                              <p className="mt-2 text-xs text-red-600">
                                Could not add this plant: {msg.addError}
                              </p>
                            )}
                          </div>
                        )}

                        {/* Added */}
                        {msg.kind === "species" && msg.addState === "added" && (
                          <div className="mt-3 pt-3 border-t border-brand-dark/10">
                            <p className="text-sm text-emerald-700 font-semibold">
                              Added to your E-Garden! 🌱
                            </p>
                            <button
                              type="button"
                              onClick={() => navigate("/e-garden")}
                              className="mt-2 bg-brand-primary text-white text-xs font-bold px-3.5 py-1.5 rounded-lg hover:opacity-90 transition"
                            >
                              View in E-Garden
                            </button>
                          </div>
                        )}

                        {/* Dismissed */}
                        {msg.kind === "species" && msg.addState === "dismissed" && (
                          <p className="mt-3 pt-3 border-t border-brand-dark/10 text-sm text-brand-text/70">
                            Okay — the care card above is yours to keep.
                          </p>
                        )}

                        {/* KAN-68: Diagnose Plant -> which plant? -> save + log cure history */}
                        {msg.kind === "disease" && (
                          <div className="mt-3 pt-3 border-t border-brand-dark/10">
                            {msg.saveState === "saved" ? (
                              <div>
                                <p className="text-sm font-semibold text-emerald-700">
                                  ✅ Saved to {msg.savedName} — health status is now Needs Care.
                                </p>
                                <p className="text-xs text-brand-text/70 mt-1">Care history logged.</p>
                                <button
                                  type="button"
                                  onClick={() => navigate("/e-garden")}
                                  className="mt-2 bg-brand-primary text-white text-xs font-bold px-3.5 py-1.5 rounded-lg hover:opacity-90 transition"
                                >
                                  View in E-Garden
                                </button>
                              </div>
                            ) : (
                              <div>
                                {msg.speciesLabel && (
                                  <p className="text-sm mb-2">
                                    Plant: <strong>{msg.speciesLabel}</strong> (
                                    {((msg.speciesP || 0) * 100).toFixed(1)}%)
                                  </p>
                                )}

                                {(msg.dupPlants || []).length > 0 ? (
                                  <>
                                    <p className="text-sm font-semibold mb-2">Which of your plants is this?</p>
                                    <div className="flex flex-wrap gap-2">
                                      {msg.dupPlants.map((pl) => (
                                        <button
                                          key={pl.id}
                                          type="button"
                                          disabled={msg.saveState === "saving"}
                                          onClick={() => handleSaveDiagnosisTo(index, pl)}
                                          className="bg-white border border-brand-dark/20 text-brand-dark text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-brand-primary hover:text-white transition disabled:opacity-50"
                                        >
                                          🪴 {pl.name}
                                        </button>
                                      ))}
                                    </div>
                                  </>
                                ) : (
                                  <p className="text-sm text-brand-text/80">
                                    This plant is not in your E-Garden yet.
                                  </p>
                                )}

                                {msg.saveState === "error" && (
                                  <p className="mt-2 text-xs text-red-600">
                                    Could not save: {msg.saveError}
                                  </p>
                                )}

                                {/* not in the garden yet -> ask to add it */}
                                {(msg.dupPlants || []).length === 0 && (
                                  msg.addState === "added" ? (
                                    <div className="mt-3">
                                      <p className="text-sm font-semibold text-emerald-700">
                                        Added to your E-Garden! 🌱
                                      </p>
                                      <button
                                        type="button"
                                        onClick={() => navigate("/e-garden")}
                                        className="mt-2 bg-brand-primary text-white text-xs font-bold px-3.5 py-1.5 rounded-lg hover:opacity-90 transition"
                                      >
                                        View in E-Garden
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="mt-2">
                                      <p className="text-sm font-semibold mb-2">
                                        Add this plant to your E-Garden?
                                      </p>
                                      <div className="flex flex-wrap items-center gap-2">
                                        <button
                                          type="button"
                                          disabled={msg.addState === "saving"}
                                          onClick={() => handleAddDiagnosedPlant(index)}
                                          className="bg-brand-primary text-white text-xs font-bold px-3.5 py-1.5 rounded-lg hover:opacity-90 transition disabled:opacity-50"
                                        >
                                          {msg.addState === "saving"
                                            ? "Adding..."
                                            : `✅ Yes, add ${msg.speciesLabel || "it"}`}
                                        </button>
                                        <button
                                          type="button"
                                          disabled={msg.addState === "saving"}
                                          onClick={() => patchMsg(index, { addState: "dismissed" })}
                                          className="bg-white border border-brand-dark/20 text-brand-dark text-xs font-bold px-3.5 py-1.5 rounded-lg hover:bg-gray-50 transition"
                                        >
                                          No thanks
                                        </button>
                                      </div>
                                    </div>
                                  )
                                )}

                                {msg.addState === "dismissed" && (
                                  <p className="mt-3 pt-3 border-t border-brand-dark/10 text-sm text-brand-text/70">
                                    Okay.
                                  </p>
                                )}

                                {msg.addState === "error" && (
                                  <p className="mt-2 text-xs text-red-600">
                                    Could not add: {msg.addError}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Input Bar (Fixed at bottom) */}
        <div className="p-4 bg-brand-bg/80 backdrop-blur-md border-t border-brand-dark/10">
          <div className="max-w-3xl mx-auto relative">
            <form onSubmit={handleSendText} className="flex items-center gap-2">
              <label className="cursor-pointer bg-white p-3 rounded-full shadow-sm border border-brand-dark/10 hover:bg-gray-50 transition text-xl">
                📎
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageChange(e, "identify")}
                />
              </label>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Dr. Plant anything..."
                className="flex-1 bg-white border border-brand-dark/10 rounded-full px-6 py-3 outline-none text-brand-text shadow-sm"
              />

              <button
                type="submit"
                disabled={!input.trim()}
                className="bg-brand-dark text-white p-3 rounded-full shadow-md hover:bg-brand-primary transition disabled:opacity-50 flex items-center justify-center w-12 h-12"
              >
                ↑
              </button>
            </form>
            <p className="text-center text-xs text-brand-text/50 mt-3">
              Dr. Plant can make mistakes. Always double-check your plant's health.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
