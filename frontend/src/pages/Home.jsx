import { useState } from 'react';
import { Link } from 'react-router-dom';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css'; // Import default styles

export default function Home() {
  const [date, setDate] = useState(new Date());
  const [showModal, setShowModal] = useState(false);

  // This runs when you click a day on the calendar
  const handleDateClick = (selectedDate) => {
    setDate(selectedDate);
    setShowModal(true); // Open the log event modal
  };

  return (
    <div className="min-h-screen bg-[#d4e4d6] relative pb-24 font-sans">
      
      {/* Header */}
      <header className="flex justify-between items-center p-6">
        <h1 className="text-3xl font-bold text-white drop-shadow-md">Care Log</h1>
        <Link to="/menu" className="text-3xl text-white">☰</Link>
      </header>

      {/* Calendar Container */}
      <div className="mx-6 bg-white/20 rounded-3xl p-4 shadow-xl backdrop-blur-md">
        {/* We use a wrapper to override default react-calendar styles with Tailwind */}
        <div className="custom-calendar">
          <Calendar 
            onChange={handleDateClick} 
            value={date} 
            // You can add custom dots for watering days here later using tileContent
          />
        </div>
      </div>

      {/* Fun Fact Box (from your Figma) */}
      <div className="mx-6 mt-6 bg-white/30 rounded-2xl p-4 shadow-md">
        <h3 className="text-sm font-bold text-gray-700 mb-1">Fun Fact !</h3>
        <p className="text-xs text-gray-600">
          Bamboo is the fastest-growing woody plant on Earth, shooting up as much as 35 inches in a single day!
        </p>
      </div>

      {/* 🌟 LOG EVENT MODAL (Matches your Figma) */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Log Event</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-500 text-2xl">✕</button>
            </div>

            <p className="text-sm text-gray-500 mb-4">
              <span className="font-bold text-black">{date.toDateString().split(' ').slice(1,3).join(' ')}</span> Selected Date
            </p>

            {/* Form */}
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <label className="font-semibold text-sm">Watered</label>
                <select className="bg-gray-800 text-white px-4 py-1 rounded-md">
                  <option>Yes</option>
                  <option>No</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-semibold text-sm">Plant</label>
                <select className="border rounded-md p-2 text-sm">
                  <option>Yarrow</option>
                  <option>Monstera</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-semibold text-sm">Journal</label>
                <textarea 
                  placeholder="Add any notes about your plant's health today..."
                  className="border rounded-xl p-3 text-sm h-24 resize-none"
                ></textarea>
              </div>
            </div>

            <button 
              onClick={() => setShowModal(false)}
              className="w-full mt-6 bg-gradient-to-r from-green-400 to-green-500 text-white font-bold py-3 rounded-xl shadow-lg"
            >
              Save Log
            </button>
          </div>
        </div>
      )}

      {/* 🛠️ Custom CSS to make react-calendar look like your Figma */}
      <style jsx>{`
        .custom-calendar .react-calendar {
          width: 100%;
          background: transparent;
          border: none;
          font-family: inherit;
        }
        .custom-calendar .react-calendar__navigation button {
          color: #333;
          font-weight: bold;
          font-size: 1.1rem;
        }
        .custom-calendar .react-calendar__month-view__weekdays__weekday {
          color: #666;
          font-size: 0.8rem;
        }
        .custom-calendar .react-calendar__tile {
          padding: 1rem 0.5rem;
          border-radius: 50%; /* Make days circular like Figma */
          color: #333;
        }
        .custom-calendar .react-calendar__tile--active {
          background: #10D98B !important; /* Your Figma green */
          color: white;
        }
        .custom-calendar .react-calendar__tile:hover {
          background: rgba(16, 217, 139, 0.2);
        }
      `}</style>
    </div>
  );
}