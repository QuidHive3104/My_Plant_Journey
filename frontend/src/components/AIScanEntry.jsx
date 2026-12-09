
// TEMPORARY ENTRY CARD  (owner: Seah Zhang Jian, KAN-48)
// -----------------------------------------------------------------------------
// Shows a button to the new AI scan page (/dr-plant-scan) on the Care Log screen
// so the leader / team can try it. It does NOT touch the existing camera icon or
// the teammates' DrPlant chat page. Delete this card (and its 2 lines in Home.jsx)
// once the team decides where the real entry point should live.
// -----------------------------------------------------------------------------
import { Link } from 'react-router-dom';

export default function AIScanEntry() {
  return (
    <Link
      to="/dr-plant-scan"
      className="mx-4 md:mx-6 mt-4 glass-card p-5 flex items-center justify-between hover:opacity-90 transition block"
    >
      <div>
        <h3 className="text-md font-bold text-brand-dark mb-1">
          Try the new AI scan <span className="text-xs font-normal text-brand-primary">(beta)</span>
        </h3>
        <p className="text-sm text-gray-600 font-medium">
          Photograph a leaf → get the species, watering &amp; fertiliser advice.
        </p>
      </div>
      <span className="text-2xl ml-4">📷</span>
    </Link>
  );
}
