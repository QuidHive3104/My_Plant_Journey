
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AddPlant.css';

export default function AddPlant() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [species, setSpecies] = useState('');
  const [health, setHealth] = useState('Healthy');
  const [notes, setNotes] = useState('');
  const [image, setImage] = useState('');

  const handleImageChange = (event) => {
    const file = event.target.files[0];

    if (file) {
      const reader = new FileReader();

      reader.onloadend = () => {
        setImage(reader.result);
      };

      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const newPlant = {
      id: Date.now(),
      name,
      image,
      health,
      species,
      notes,
      care: []
    };

    const savedPlants = JSON.parse(
      localStorage.getItem('myAddedPlants') || '[]'
    );

    savedPlants.push(newPlant);

    localStorage.setItem(
      'myAddedPlants',
      JSON.stringify(savedPlants)
    );

    navigate('/e-garden');
  };

  return (
    <div className="add-plant-page">
      <div className="add-plant-container">

        <button
          type="button"
          className="back-button"
          onClick={() => navigate('/e-garden')}
        >
          ← Back to My E-Garden
        </button>

        <h1>Add New Plant</h1>
        <p>Give your new plant a place in your garden.</p>

        <form onSubmit={handleSubmit}>

          <label>Plant Name *</label>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Aloe Vera"
            required
          />

          <label>Species</label>
          <input
            type="text"
            value={species}
            onChange={(event) => setSpecies(event.target.value)}
            placeholder="e.g. Aloe barbadensis"
          />

          <label>Plant Health</label>
          <select
            value={health}
            onChange={(event) => setHealth(event.target.value)}
          >
            <option value="Healthy">Healthy</option>
            <option value="Needs Care">Needs Care</option>
          </select>

          <label>Plant Image</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
          />

          {image && (
            <img
              src={image}
              alt="Plant preview"
              className="plant-preview"
            />
          )}

          <label>Notes</label>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Write something about your plant..."
          />

          <button type="submit" className="save-plant-button">
            Save Plant
          </button>

        </form>
      </div>
    </div>
  );
}
