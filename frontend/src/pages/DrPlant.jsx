import { useState, useEffect } from "react";
import * as tf from "@tensorflow/tfjs";

// 🌟 Helper function to run the model
const predictImage = async (model, classNames, imageFile) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = URL.createObjectURL(imageFile);
    
    img.onload = () => {
      try {
        // 1. Convert image to tensor
        let tensor = tf.browser.fromPixels(img)
          .resizeNearestNeighbor([160, 160]) // Check with Jian if this is the right size!
          .toFloat()
          .expandDims();

        // 2. Normalize (Check with Jian if he divided by 255)
        tensor = tensor.div(255.0);

        // 3. Predict
        const predictions = model.predict(tensor);
        const classIndex = predictions.argMax(-1).dataSync()[0];
        const result = classNames[classIndex];

        // Cleanup memory
        tensor.dispose();
        predictions.dispose();
        
        resolve(result);
      } catch (error) {
        reject(error);
      }
    };
    img.onerror = reject;
  });
};

export default function DrPlant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  // Model states
  const [diseaseModel, setDiseaseModel] = useState(null);
  const [speciesModel, setSpeciesModel] = useState(null);
  const [diseaseClasses, setDiseaseClasses] = useState([]);
  const [speciesClasses, setSpeciesClasses] = useState([]);
  const [isLoadingModels, setIsLoadingModels] = useState(true);

  // 🌟 Load Models on Mount
  useEffect(() => {
    const loadModels = async () => {
      try {
        // Load class names JSON
        const diseaseRes = await fetch("/models/disease/class_names.json");
        const speciesRes = await fetch("/models/species/class_names.json");
        const dClasses = await diseaseRes.json();
        const sClasses = await speciesRes.json();
        
        setDiseaseClasses(dClasses);
        setSpeciesClasses(sClasses);

        // Load TFJS models
        const dModel = await tf.loadLayersModel("/models/disease/model.json");
        const sModel = await tf.loadLayersModel("/models/species/model.json");
        
        setDiseaseModel(dModel);
        setSpeciesModel(sModel);
        setIsLoadingModels(false);
      } catch (error) {
        console.error("Failed to load models:", error);
        setIsLoadingModels(false);
      }
    };
    loadModels();
  }, []);

  // 🌟 Handle Image Upload
  const handleImageChange = async (e, actionType) => {
    const file = e.target.files[0];
    if (!file) return;

    const imageUrl = URL.createObjectURL(file);
    
    // Add user message
    setMessages((prev) => [...prev, { 
      role: 'user', 
      type: 'image', 
      content: imageUrl, 
      prompt: actionType === 'diagnose' ? 'Diagnose this plant' : 'Identify this species' 
    }]);

    // Add "Thinking..." message
    setMessages((prev) => [...prev, { role: 'ai', content: "Analyzing image... ⏳" }]);

    try {
      let result;
      if (actionType === 'diagnose') {
        if (!diseaseModel) throw new Error("Disease model not loaded");
        result = await predictImage(diseaseModel, diseaseClasses, file);
      } else {
        if (!speciesModel) throw new Error("Species model not loaded");
        result = await predictImage(speciesModel, speciesClasses, file);
      }

      // Update the "Thinking" message with the real result
      setMessages((prev) => {
        const newMessages = prev.slice(0, -1); // Remove the last message
        return [...newMessages, { 
          role: 'ai', 
          content: actionType === 'diagnose' 
            ? `🩺 Diagnosis: This looks like **${result}**.`
            : `🔍 Identification: This appears to be a **${result}**.`
        }];
      });

    } catch (error) {
      console.error(error);
      setMessages((prev) => [...prev, { role: 'ai', content: "Sorry, I couldn't analyze the image." }]);
    }
  };

  const handleSendText = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    
    setMessages((prev) => [...prev, { role: 'user', type: 'text', content: input }]);
    setInput("");
    
    setTimeout(() => {
      setMessages((prev) => [...prev, { role: 'ai', content: "I'm a plant doctor, not a mind reader! Try uploading a photo of your plant's leaves so I can help." }]);
    }, 1500);
  };

  const startNewChat = () => {
    setMessages([]);
    setInput("");
  };

  return (
    <div className="flex h-[calc(100vh-80px)] bg-brand-bg overflow-hidden">
      
      {/* 🟢 LEFT SIDEBAR */}
      <div className={`${isSidebarOpen ? 'w-64' : 'w-0'} bg-brand-dark/5 border-r border-brand-dark/10 transition-all duration-300 flex flex-col hidden md:flex`}>
        <div className="p-4">
          <button onClick={startNewChat} className="w-full bg-white border border-brand-dark/20 text-brand-dark font-bold py-2 rounded-xl hover:bg-brand-primary hover:text-white hover:border-brand-primary transition flex items-center justify-center gap-2">
            <span>+</span> New Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <p className="text-xs font-bold text-brand-dark/50 uppercase tracking-wider mb-2">Recent</p>
          <button className="w-full text-left text-sm p-2 rounded-lg hover:bg-white/50 text-brand-text truncate">Monstera Diagnosis</button>
          <button className="w-full text-left text-sm p-2 rounded-lg hover:bg-white/50 text-brand-text truncate">How to water Bonsai</button>
        </div>
      </div>

      {/* 🟢 MAIN CHAT AREA */}
      <div className="flex-1 flex flex-col relative">
        
        {/* Mobile Header */}
        <div className="p-4 flex items-center justify-between md:justify-end border-b border-brand-dark/10">
          <button className="md:hidden text-brand-dark font-bold" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>☰</button>
          <span className="text-sm font-bold text-brand-dark/50">Dr. Plant AI</span>
        </div>

        {/* Chat History / Greeting */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center">
          
          {isLoadingModels && (
            <div className="text-center mt-10">
              <div className="animate-spin text-4xl mb-2">🌱</div>
              <p className="text-brand-dark font-medium">Loading AI models...</p>
            </div>
          )}

          {!isLoadingModels && messages.length === 0 ? (
            <div className="max-w-3xl w-full mt-10 md:mt-20 flex flex-col items-center">
              <h1 className="text-4xl md:text-5xl font-serif text-brand-dark mb-8 text-center flex items-center gap-3">
                <span className="text-brand-primary">✺</span> How can I help your garden today?
              </h1>

              {/* Action Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-8">
                <label className="glass-card p-6 flex flex-col items-center cursor-pointer hover:border-brand-primary transition group">
                  <div className="text-4xl mb-3 group-hover:scale-110 transition">🩺</div>
                  <h3 className="font-bold text-brand-dark text-lg">Diagnose Plant</h3>
                  <p className="text-sm text-center text-brand-text/70 mt-1">Upload a photo to check for diseases.</p>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageChange(e, 'diagnose')} />
                </label>

                <label className="glass-card p-6 flex flex-col items-center cursor-pointer hover:border-brand-primary transition group">
                  <div className="text-4xl mb-3 group-hover:scale-110 transition">🔍</div>
                  <h3 className="font-bold text-brand-dark text-lg">Identify Species</h3>
                  <p className="text-sm text-center text-brand-text/70 mt-1">Upload a photo to find out what plant this is.</p>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageChange(e, 'identify')} />
                </label>
              </div>
            </div>
          ) : !isLoadingModels && (
            <div className="w-full max-w-3xl space-y-6 pb-20">
              {messages.map((msg, index) => (
                <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-4 rounded-2xl ${
                    msg.role === 'user' ? 'bg-brand-primary text-white rounded-tr-sm' : 'glass-card text-brand-text rounded-tl-sm'
                  }`}>
                    {msg.type === 'image' ? (
                      <div>
                        <p className="mb-2 text-sm opacity-90">{msg.prompt}</p>
                        <img src={msg.content} alt="Upload" className="max-w-xs rounded-xl shadow-sm" />
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-brand-bg/80 backdrop-blur-md border-t border-brand-dark/10">
          <div className="max-w-3xl mx-auto relative">
            <form onSubmit={handleSendText} className="flex items-center gap-2">
              <label className="cursor-pointer bg-white p-3 rounded-full shadow-sm border border-brand-dark/10 hover:bg-gray-50 transition text-xl">
                📎
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageChange(e, 'diagnose')} />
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
            <p className="text-center text-xs text-brand-text/50 mt-3">Dr. Plant can make mistakes. Always double-check your plant's health.</p>
          </div>
        </div>

      </div>
    </div>
  );
}