import React, { useState } from 'react';
import axios from 'axios';
import { TextField, Button, Container, Typography } from '@mui/material';

const AddCulturalEvent = () => {
  const [formData, setFormData] = useState({
    eventName: '',
    month: '',
    city: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:5000/api/cultural-events', formData);
      alert('Cultural event added successfully!');
      console.log(response.data);
    } catch (error) {
      console.error('Error adding cultural event:', error);
      alert('Failed to add cultural event.');
    }
  };

  return (
    <Container>
      <Typography variant="h4" gutterBottom>
        Add New Cultural Event
      </Typography>
      <form onSubmit={handleSubmit}>
        <TextField
          label="Event Name"
          name="eventName"
          value={formData.eventName}
          onChange={handleChange}
          fullWidth
          margin="normal"
          required
        />
        <TextField
          label="Month"
          name="month"
          value={formData.month}
          onChange={handleChange}
          fullWidth
          margin="normal"
          required
        />
        <TextField
          label="City"
          name="city"
          value={formData.city}
          onChange={handleChange}
          fullWidth
          margin="normal"
          required
        />
        <Button type="submit" variant="contained" color="primary">
          Add Cultural Event
        </Button>
      </form>
    </Container>
  );
};

export default AddCulturalEvent;