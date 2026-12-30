import { useState } from 'react';
import myBackground from '../assets/bg1.png';

const FAQ_DATA = [
  {
    category: 'General',
    question: 'How do I add a new plant to My E-Garden?',
    answer:
      'Go to Dr. Plant, upload a clear photo of your plant leaf, let the AI identify it, and click "Yes, add" when prompted. The plant will appear in your E-Garden.',
  },
  {
    category: 'General',
    question: 'How do gardening levels work?',
    answer:
      'Everyone starts as BEGINNER. You earn 1 point every time you log plant care. Once you reach the points threshold, your level automatically upgrades to MODERATE or PRO.',
  },
  {
    category: 'Dr. Plant',
    question: 'Why is the AI confidence low?',
    answer:
      'Low confidence usually happens with blurry photos, dark lighting, or multiple plants in one image. Use one leaf filling the frame on a plain background and try again.',
  },
  {
    category: 'Dr. Plant',
    question: 'Can I save a diagnosis to an existing plant?',
    answer:
      'Yes. After Dr. Plant diagnoses a disease, choose which of your E-Garden plants it belongs to. The health status updates to "Needs Care" and the diagnosis is added to the care history.',
  },
  {
    category: 'Plant Care',
    question: 'How often should I water my indoor plant?',
    answer:
      'Watering depends on species, light, and pot size. Check the care card in your plant details for specific watering guidance. Avoid overwatering—check that the top soil is dry first.',
  },
  {
    category: 'Plant Care',
    question: 'What does "Healthy / Needs Care / Critical" mean?',
    answer:
      'Healthy means the plant has no recent issues. Needs Care means it has a recent disease diagnosis or missed care. Critical indicates urgent care is needed based on recent care logs.',
  },
  {
    category: 'Community',
    question: 'How do I post or comment in the Community Forum?',
    answer:
      'Open Community from the bottom menu, click "Create a Post", add text and an optional image, then publish. You can like posts and comment on other gardeners’ posts.',
  },
  {
    category: 'Account',
    question: 'How do I change my profile picture or password?',
    answer:
      'Open Settings from the menu. Tap Profile to update your username, phone number, or avatar. Tap Change Password to set a new password.',
  },
  {
    category: 'Account',
    question: 'Why can’t I log in with Google?',
    answer:
      'Make sure you choose a valid Google account and allow permissions. If it fails, try email/password login or sign up again.',
  },
];

const CATEGORIES = ['All', 'General', 'Dr. Plant', 'Plant Care', 'Community', 'Account'];

export default function QnA() {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [openIndex, setOpenIndex] = useState(null);

  const filteredFaqs = FAQ_DATA.filter((item) => {
    const matchesCategory =
      activeCategory === 'All' || item.category === activeCategory;
    const matchesSearch =
      item.question.toLowerCase().includes(search.toLowerCase()) ||
      item.answer.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const toggleItem = (index) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <div
      className="min-h-screen p-4 pb-28 bg-cover bg-center"
      style={{ backgroundImage: `url(${myBackground})` }}
    >
      <div className="max-w-3xl mx-auto">
        <div className="bg-white/40 backdrop-blur-md rounded-3xl p-6 shadow-xl border border-white/50 mb-6">
          <h1 className="text-3xl font-extrabold text-[#0d3b2e] mb-2">
            Help & QnA
          </h1>
          <p className="text-[#0d3b2e]/80 mb-4">
            Find answers about plant care, Dr. Plant AI, community, and your account.
          </p>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions..."
            className="w-full p-3 rounded-xl border-2 border-[#0d3b2e] bg-white/70 text-[#0d3b2e] outline-none focus:ring-2 focus:ring-green-500"
          />

          <div className="flex flex-wrap gap-2 mt-4">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`px-3 py-1.5 rounded-full text-sm font-bold transition ${
                  activeCategory === category
                    ? 'bg-[#0d3b2e] text-white'
                    : 'bg-white/70 text-[#0d3b2e] hover:bg-white'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredFaqs.length === 0 ? (
            <div className="bg-white/50 rounded-2xl p-6 text-center text-[#0d3b2e] font-semibold">
              No matching questions found. Try another keyword.
            </div>
          ) : (
            filteredFaqs.map((item, index) => {
              const isOpen = openIndex === index;
              return (
                <div
                  key={`${item.category}-${item.question}`}
                  className="bg-white/50 backdrop-blur-md rounded-2xl border border-white/60 shadow-sm overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(index)}
                    className="w-full p-4 text-left flex items-center justify-between gap-4 hover:bg-white/60 transition"
                  >
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wide text-green-700">
                        {item.category}
                      </span>
                      <p className="font-bold text-[#0d3b2e]">{item.question}</p>
                    </div>
                    <span className="text-xl text-[#0d3b2e] font-bold">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 text-[#0d3b2e]/90 border-t border-[#0d3b2e]/10 pt-3">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="mt-6 bg-white/40 backdrop-blur-md rounded-2xl p-5 border border-white/50 text-center">
          <p className="font-bold text-[#0d3b2e] mb-1">Still need help?</p>
          <p className="text-sm text-[#0d3b2e]/80">
            Ask the community in the Community Forum, or visit the Care Guide for plant-specific tips.
          </p>
        </div>
      </div>
    </div>
  );
}