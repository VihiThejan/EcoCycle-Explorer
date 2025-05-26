import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { showError } from '@/components/LocationSearch/HelperFunction';

// server url
const BASE_URL = 'http://178.128.27.126:8003';

// local url
// const BASE_URL = 'http://192.168.8.187:8000';

const LocationContext = createContext();

export const LocationProvider = ({ children }) => {
  const [destination, setDestination] = useState(null);
  const [locationsData, setLocationsData] = useState([]);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadLocations = async (forceRefresh = false, startCoords = null, endCoords = null) => {
    try {
      setIsLoading(true);
      setError(null);

      if (forceRefresh) {
        console.log('Forcing refresh, clearing AsyncStorage...');
        await AsyncStorage.removeItem('locations');
        await AsyncStorage.removeItem('route_coordinates');
      }

      const cachedLocations = await AsyncStorage.getItem('locations');
      const cachedRoute = await AsyncStorage.getItem('route_coordinates');
      if (cachedLocations && cachedRoute && !forceRefresh) {
        try {
          const parsedLocations = JSON.parse(cachedLocations);
          const parsedRoute = JSON.parse(cachedRoute);
          if (Array.isArray(parsedLocations) && Array.isArray(parsedRoute)) {
            setLocationsData(parsedLocations);
            setRouteCoordinates(parsedRoute);
            console.log("Retrieved from AsyncStorage:", parsedLocations.length, "locations,", parsedRoute.length, "route points");
            return;
          } else {
            console.warn('Cached data is invalid:', parsedLocations, parsedRoute);
            await AsyncStorage.removeItem('locations');
            await AsyncStorage.removeItem('route_coordinates');
          }
        } catch (parseError) {
          console.error('Error parsing cached data:', parseError);
          await AsyncStorage.removeItem('locations');
          await AsyncStorage.removeItem('route_coordinates');
        }
      }

      if (!startCoords || !endCoords) {
        console.log('No start/end coordinates provided, skipping API call');
        setLocationsData([]);
        setRouteCoordinates([]);
        setError('No locations found around this route');
        return;
      }

      const payload = {
        start_lat: startCoords.latitude,
        start_lon: startCoords.longitude,
        end_lat: endCoords.latitude,
        end_lon: endCoords.longitude,
      };

      console.log('Sending POST request to:', `${BASE_URL}/predict`, 'Payload:', payload);
      const response = await axios.post(`${BASE_URL}/predict`, payload, {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
        },
        timeout: 30000,
      });
      console.log('Response headers:', response.headers);
      console.log('Raw API data:', response.data);

      const data = response.data;

      if (!data.attractions || !Array.isArray(data.attractions) || !data.route_coordinates || !Array.isArray(data.route_coordinates)) {
        throw new Error('Invalid API response structure');
      }

      const formattedLocations = data.attractions.map((loc, index) => {
        if (!loc.latitude || !loc.longitude) {
          console.warn('Invalid location data:', loc);
          return null;
        }
        console.log(`Location ${loc.name} image_urls:`, loc.image_urls);
        return {
          id: loc.name + '-' + index,
          latitude: parseFloat(loc.latitude),
          longitude: parseFloat(loc.longitude),
          title: loc.name || 'Unnamed Location',
          description: loc.description || 'No description available',
          images: Array.isArray(loc.image_urls) && loc.image_urls.length > 0 ? loc.image_urls : ['https://via.placeholder.com/400'],
          rating: loc.rating || 0.0,
          distance_km: loc.distance_km || 0.0,
          predicted_relevant: loc.predicted_relevant || 0,
          category: loc.category || 'N/A',
          source: loc.source || 'N/A',
        };
      }).filter(loc => loc !== null);

      const formattedRoute = data.route_coordinates.map(coord => ({
        latitude: parseFloat(coord.lat),
        longitude: parseFloat(coord.lon),
      }));

      console.log("Formatted locations:", formattedLocations);
      console.log("Formatted route coordinates:", formattedRoute);

      if (formattedLocations.length === 0) {
        setError('No locations found around this route');
        setLocationsData([]);
        setRouteCoordinates(formattedRoute);
        await AsyncStorage.setItem('locations', JSON.stringify([]));
        await AsyncStorage.setItem('route_coordinates', JSON.stringify(formattedRoute));
        return;
      }

      await AsyncStorage.setItem('locations', JSON.stringify(formattedLocations));
      await AsyncStorage.setItem('route_coordinates', JSON.stringify(formattedRoute));
      setLocationsData(formattedLocations);
      setRouteCoordinates(formattedRoute);
    } catch (err) {
      console.error('Error loading locations:', err.message, err);
      let errorMessage;
      if (err.response) {
        console.error('API Response Error:', err.response.status, err.response.data);
        errorMessage = err.response.data.detail || err.response.data.error || 'Server error';
        if (errorMessage.includes('Server error') || errorMessage.includes('No tourist attractions')) {
          errorMessage = 'No locations found around this route';
        }
      } else if (err.request) {
        console.error('No response received from API. Likely CORS or network issue.');
        errorMessage = 'Network error: Cannot connect to server';
      } else {
        errorMessage = `Request error: ${err.message}`;
      }
      setError(errorMessage);
      setLocationsData([]);
      setRouteCoordinates([]);
      if (errorMessage !== 'No locations found around this route') {
        showError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const refreshLocations = async (startCoords, endCoords) => {
    await loadLocations(true, startCoords, endCoords);
  };

  return (
    <LocationContext.Provider value={{
      destination,
      setDestination,
      locationsData,
      routeCoordinates,
      isLoading,
      error,
      refreshLocations,
    }}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => useContext(LocationContext);