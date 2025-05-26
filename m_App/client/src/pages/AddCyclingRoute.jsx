// src/pages/AddCyclingRoute.jsx
import React, { useState } from 'react';
import './AddCyclingRoute.css'; // Optional: Add CSS for styling

const AddCyclingRoute = () => {
  const [formData, setFormData] = useState({
    routeName: '',
    terrainType: '',
    mainCitiesCovered: '',
    totalDistance: '',
    routeDescription: '',
  });

  const terrainOptions = [
    'Coastal, Flat',
    'Mountainous, Hilly',
    'Mountainous, Rugged',
    'Flat, Cultural',
    'Mountainous, Challenging',
    'Coastal, Urban',
    'Flat, Grassland',
    'Flat, Dry',
    'Mixed Terrain',
    'Flat, Forested',
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://192.168.142.1:4000/api/cycling-routes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          totalDistance: Number(formData.totalDistance), // Ensure totalDistance is a number
        }),
      });

      if (response.ok) {
        alert('Cycling route added successfully!');
        setFormData({
          routeName: '',
          terrainType: '',
          mainCitiesCovered: '',
          totalDistance: '',
          routeDescription: '',
        });
      } else {
        alert('Failed to add cycling route.');
      }
    } catch (error) {
      console.error('Error:', error);
      alert('An error occurred while adding the route.');
    }
  };

  return (
    <div className="add-cycling-route">
      <h2>Add New Cycling Route</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>Route Name:</label>
          <input
            type="text"
            name="routeName"
            value={formData.routeName}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label>Terrain Type:</label>
          <select
            name="terrainType"
            value={formData.terrainType}
            onChange={handleChange}
            required
          >
            <option value="">Select Terrain Type</option>
            {terrainOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>Main Cities Covered:</label>
          <input
            type="text"
            name="mainCitiesCovered"
            value={formData.mainCitiesCovered}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label>Total Distance (km):</label>
          <input
            type="number"
            name="totalDistance"
            value={formData.totalDistance}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label>Route Description:</label>
          <textarea
            name="routeDescription"
            value={formData.routeDescription}
            onChange={handleChange}
            required
          />
        </div>
        <button type="submit">Add Route</button>
      </form>
    </div>
  );
};

export default AddCyclingRoute;