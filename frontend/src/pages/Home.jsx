import { useState } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import AIScanEntry from '../components/AIScanEntry'; // TEMP: new AI scan entry (Seah)

// 🌟 FAKE DATA: In the future, this will come from Supabase!
const MOCK_WATERED_DATES = [
  new Date(2026, 11, 1).toDateString(), 
  new Date(2026, 11, 4).toDateString(),
  new Date(2026, 11, 9).toDateString()
];

const MOCK_REMINDER_DATES = [
  new Date(2026, 11, 2).toDateString(),
  new Date(2026, 11, 12).toDateString()
];

export default function Home() {
  const [date, setDate] = useState(new Date());
  const [showModal, setShowModal] = useState(false);

  // When a date is tapped, open the modal
  const handleDateClick = (selectedDate) => {
    setDate(selectedDate);
    setShowModal(true);
  };

  const tileContent = ({ date, view }) => {
    if (view === 'month') {
      const dateString = date.toDateString();
      
      if (MOCK_WATERED_DATES.includes(dateString)) {
        return <div className="text-blue-600 text-lg absolute bottom-1 left-1/2 transform -translate-x-1/2">💧</div>;
      }
      
      if (MOCK_REMINDER_DATES.includes(dateString)) {
        return <div className="text-blue-300 opacity-60 text-lg absolute bottom-1 left-1/2 transform -translate-x-1/2">💧</div>;
      }
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-brand-bg relative font-sans overflow-x-hidden pt-6">
      
      {/* Header (No more menu button, AppLayout handles it) */}
      <header className="flex justify-between items-center px-6 pb-6 relative z-10">
        <h1 className="text-3xl font-bold text-brand-text">Care Log</h1>
      </header>

      {/* Calendar Container */}
      <div className="mx-4 md:mx-6 glass-card p-4">
        <div className="custom-calendar">
          <Calendar 
            onChange={handleDateClick} 
            value={date} 
            tileContent={tileContent} 
          />
        </div>
      </div>

      {/* Fun Fact Box */}
      <div className="mx-4 md:mx-6 mt-6 glass-card p-5">
        <h3 className="text-md font-bold text-brand-dark mb-1">Fun Fact !</h3>
        <p className="text-sm text-gray-600 font-medium">
          Bamboo is the fastest-growing woody plant on Earth, shooting up as much as 35 inches in a single day!
        </p>
      </div>

      {/* TEMP ENTRY (Seah) — links to /dr-plant-scan. Remove once the team picks the real entry point. */}
      <AIScanEntry />

      {/* 🌟 LOG EVENT MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-brand-dark">Log Event</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-500 text-2xl">✕</button>
            </div>

            <p className="text-sm text-gray-500 mb-4">
              <span className="font-bold text-black">{date.toDateString().split(' ').slice(1,3).join(' ')}</span> Selected Date
            </p>

            {/* Form */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <label className="font-semibold text-sm text-gray-700">Watered</label>
                <select className="bg-brand-dark text-white px-4 py-2 rounded-lg outline-none font-medium">
                  <option>Yes</option>
                  <option>No</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-semibold text-sm text-gray-700">Plant</label>
                <select className="border border-gray-300 rounded-lg p-2 text-sm outline-none font-medium">
                  <option>Yarrow</option>
                  <option>Monstera</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-semibold text-sm text-gray-700">Journal</label>
                <textarea 
                  placeholder="Add any notes about your plant's health today..."
                  className="border border-gray-300 rounded-xl p-3 text-sm h-24 resize-none outline-none"
                ></textarea>
              </div>
            </div>

            <button 
              onClick={() => setShowModal(false)}
              className="w-full mt-6 bg-brand-primary text-white font-bold py-3 rounded-xl shadow-lg hover:opacity-90 transition"
            >
              Save Log
            </button>
          </div>
        </div>
      )}

      {/* CSS OVERRIDES */}
      <style>{`
        .custom-calendar .react-calendar {
          width: 100%;
          background: transparent;
          border: none;
          font-family: inherit;
        }
        .custom-calendar .react-calendar__navigation {
          margin-bottom: 2rem;
        }
        .custom-calendar .react-calendar__navigation button {
          color: #2F4F3A;
          font-weight: 700;
          font-size: 1.1rem;
          min-width: 44px;
          background: none;
        }
        .custom-calendar .react-calendar__navigation button:enabled:hover,
        .custom-calendar .react-calendar__navigation button:enabled:focus {
          background-color: rgba(255, 255, 255, 0.3);
          border-radius: 12px;
        }
        .custom-calendar .react-calendar__month-view__weekdays__weekday {
          color: #7A8C7E;
          text-transform: uppercase;
          font-size: 0.75rem;
          font-weight: 700;
          margin-bottom: 1rem;
          text-decoration: none;
        }
        .custom-calendar .react-calendar__month-view__weekdays__weekday abbr {
          text-decoration: none;
        }
        .custom-calendar .react-calendar__tile {
          padding: 1.5rem 0.5rem;
          color: #2F4F3A;
          font-weight: 600;
          background: none;
          border-radius: 12px;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
        }
        .custom-calendar .react-calendar__tile:enabled:hover,
        .custom-calendar .react-calendar__tile:enabled:focus {
          background-color: rgba(255, 255, 255, 0.4);
        }
        .custom-calendar .react-calendar__tile--active {
          background: #10D98B !important; 
          color: white !important;
          border-radius: 20px;
        }
        .custom-calendar .react-calendar__tile--now {
          background: transparent;
          border: 2px solid #10D98B !important;
          border-radius: 20px;
        }
        .custom-calendar .react-calendar__tile--now.react-calendar__tile--active {
          background: #10D98B !important;
          color: white !important;
          border: 2px solid #10D98B !important;
        }
      `}</style>
    </div>
  );
}