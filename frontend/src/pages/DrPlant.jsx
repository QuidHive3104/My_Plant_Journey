import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE = "http://localhost:5000";

export default function DrPlant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [plants, setPlants] = useState([]);
  const [selectedPlantId, setSelectedPlantId] = useState("");
  const [savingMsgIndex, setSavingMsgIndex] = useState(null);
  const [saveFeedback, setSaveFeedback] = useState({});
  const navigate = useNavigate();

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

  // Handle image upload (Simulating the AI Chat)
  const handleImageChange = (e, actionType) => {
    const file = e.target.files[0];
    if (!file) return;

    const imageUrl = URL.createObjectURL(file);

    // Add user message
    const userMsg = {
      role: "user",
      type: "image",
      content: imageUrl,
      prompt: actionType === "diagnose" ? "Diagnose this plant" : "Identify this species",
    };
    setMessages((prev) => [...prev, userMsg]);

    // Simulate AI thinking and responding
    setTimeout(() => {
      const isDiagnosis = actionType === "diagnose";
      const aiMsg = {
        role: "ai",
        isDiagnosis,
        content: isDiagnosis
          ? "Based on the image, this looks like **Leaf Blight**. I recommend removing the affected leaves and applying a fungicide."
          : "This appears to be a **Monstera Deliciosa** (Swiss Cheese Plant). It loves bright, indirect light!",
      };
      setMessages((prev) => [...prev, aiMsg]);
    }, 1500);
  };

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
    }, 1500);
  };

  const startNewChat = () => {
    setMessages([]);
    setInput("");
    setSaveFeedback({});
  };

  // KAN-51: Save AI diagnosis result to the selected plant in Supabase
  const handleSaveDiagnosis = async (diagnosisText, msgIndex) => {
    if (!selectedPlantId) {
      setSaveFeedback((prev) => ({
        ...prev,
        [msgIndex]: { type: "error", text: "Please select a plant first." },
      }));
      return;
    }

    setSavingMsgIndex(msgIndex);
    setSaveFeedback((prev) => ({ ...prev, [msgIndex]: null }));

    const lower = diagnosisText.toLowerCase();
    const healthStatus =
      lower.includes("healthy") || lower.includes("no disease")
        ? "Healthy"
        : "Needs Care";

    try {
      const res = await fetch(`${API_BASE}/api/plants/${selectedPlantId}/diagnosis`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          diagnosis_result: diagnosisText,
          health_status: healthStatus,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Could not save diagnosis");
      }

      const savedPlantName = json.data?.name || "selected plant";
      setSaveFeedback((prev) => ({
        ...prev,
        [msgIndex]: {
          type: "success",
          text: `Saved to ${savedPlantName} (${healthStatus})`,
        },
      }));
    } catch (err) {
      setSaveFeedback((prev) => ({
        ...prev,
        [msgIndex]: {
          type: "error",
          text: err.message || "Failed to save diagnosis",
        },
      }));
    } finally {
      setSavingMsgIndex(null);
    }
  };

  return (
    <div className="flex h-[calc(100vh-80px)] bg-brand-bg overflow-hidden">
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

                        {/* KAN-51: Save Diagnosis Button on AI Diagnosis Replies */}
                        {msg.role === "ai" && msg.isDiagnosis && (
                          <div className="mt-3 pt-3 border-t border-brand-dark/10 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveDiagnosis(msg.content, index)}
                              disabled={savingMsgIndex === index || !selectedPlantId}
                              className="bg-brand-primary text-white text-xs font-bold px-3.5 py-1.5 rounded-lg hover:opacity-90 transition disabled:opacity-50"
                            >
                              {savingMsgIndex === index
                                ? "Saving..."
                                : "Save Diagnosis to Plant"}
                            </button>

                            {saveFeedback[index] && (
                              <span
                                className={`text-xs font-semibold ${
                                  saveFeedback[index].type === "success"
                                    ? "text-emerald-700"
                                    : "text-red-600"
                                }`}
                              >
                                {saveFeedback[index].text}
                              </span>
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
                  onChange={(e) => handleImageChange(e, "diagnose")}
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