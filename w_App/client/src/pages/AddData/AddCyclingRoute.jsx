import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  TextField,
  Button,
  Container,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from '@mui/material';
import RouteMap from './RouteMap'; // Import the map component

const AddCyclingRoute = () => {
  const [formData, setFormData] = useState({
    routeName: '',
    terrainType: '',
    mainCitiesCovered: '',
    totalDistance: '',
    routeDescription: '',
    routeCoordinates: [], // Store the drawn route coordinates
  });

  const [routes, setRoutes] = useState([]);

  useEffect(() => {
    fetchRoutes();
  }, []);

  const fetchRoutes = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/cycling-routes');
      setRoutes(response.data);
    } catch (error) {
      console.error('Error fetching cycling routes:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleRouteDraw = (coordinates) => {
    setFormData({ ...formData, routeCoordinates: coordinates });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:5000/api/cycling-routes', formData);
      alert('Cycling route added successfully!');
      console.log(response.data);
      fetchRoutes();
    } catch (error) {
      console.error('Error adding cycling route:', error);
      alert('Failed to add cycling route.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/cycling-routes/${id}`);
      alert('Cycling route deleted successfully!');
      fetchRoutes();
    } catch (error) {
      console.error('Error deleting cycling route:', error);
      alert('Failed to delete cycling route.');
    }
  };

  return (
    <Container>
      <Typography variant="h4" gutterBottom>
        Add New Cycling Route
      </Typography>
      <form onSubmit={handleSubmit}>
        <TextField
          label="Route Name"
          name="routeName"
          value={formData.routeName}
          onChange={handleChange}
          fullWidth
          margin="normal"
          required
        />
        <TextField
          label="Terrain Type"
          name="terrainType"
          value={formData.terrainType}
          onChange={handleChange}
          fullWidth
          margin="normal"
          required
        />
        <TextField
          label="Main Cities Covered"
          name="mainCitiesCovered"
          value={formData.mainCitiesCovered}
          onChange={handleChange}
          fullWidth
          margin="normal"
          required
        />
        <TextField
          label="Total Distance (km)"
          name="totalDistance"
          type="number"
          value={formData.totalDistance}
          onChange={handleChange}
          fullWidth
          margin="normal"
          required
        />
        <TextField
          label="Route Description"
          name="routeDescription"
          value={formData.routeDescription}
          onChange={handleChange}
          fullWidth
          margin="normal"
          multiline
          rows={4}
          required
        />
        <Typography variant="h6" gutterBottom>
          Draw Route on Map
        </Typography>
        <RouteMap onRouteDraw={handleRouteDraw} />
        <Button type="submit" variant="contained" color="primary" style={{ marginTop: '1rem' }}>
          Add Cycling Route
        </Button>
      </form>

      <Typography variant="h5" gutterBottom style={{ marginTop: '2rem' }}>
        Cycling Routes
      </Typography>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Route Name</TableCell>
              <TableCell>Terrain Type</TableCell>
              <TableCell>Main Cities</TableCell>
              <TableCell>Distance (km)</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {routes.map((route) => (
              <TableRow key={route._id}>
                <TableCell>{route.routeName}</TableCell>
                <TableCell>{route.terrainType}</TableCell>
                <TableCell>{route.mainCitiesCovered}</TableCell>
                <TableCell>{route.totalDistance}</TableCell>
                <TableCell>
                  <Button
                    variant="contained"
                    color="secondary"
                    onClick={() => handleDelete(route._id)}
                  >
                    Delete
                  </Button>
                  <Button
                    variant="contained"
                    color="primary"
                    style={{ marginLeft: '1rem' }}
                    onClick={() => {
                      // Open the map to view the route
                      // Implement this functionality in the next step
                    }}
                  >
                    View Map
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Container>
  );
};

export default AddCyclingRoute;