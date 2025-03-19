import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const LocationContext = createContext();

export const LocationProvider = ({ children }) => {
  const [destination, setDestination] = useState(null);
  const [locationsData, setLocationsData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadLocations = async (forceRefresh = false) => {
    try {
      setIsLoading(true);
      setError(null);

      if (forceRefresh) {
        console.log('Forcing refresh, clearing AsyncStorage...');
        await AsyncStorage.removeItem('locations'); // Clear old data
      }

      // Check if locations are already in AsyncStorage
      const cachedLocations = await AsyncStorage.getItem('locations');
      if (cachedLocations && !forceRefresh) {
        try {
          const parsedLocations = JSON.parse(cachedLocations);
          if (Array.isArray(parsedLocations)) {
            setLocationsData(parsedLocations);
            console.log("Retrieved from AsyncStorage:", parsedLocations);
            return;
          } else {
            console.warn('Cached locations is not an array:', parsedLocations);
            await AsyncStorage.removeItem('locations');
          }
        } catch (parseError) {
          console.error('Error parsing cached locations:', parseError);
          await AsyncStorage.removeItem('locations');
        }
      }

      // Fetch from backend
      console.log('Fetching from API...');
      const response = await axios.get('http://178.128.27.126/api/locations', {
        headers: { 'Cache-Control': 'no-cache' } // Prevent browser/server caching
      });
      const data = response.data;
      console.log("Raw API data:", data);

      if (!Array.isArray(data)) {
        throw new Error('API response is not an array');
      }

      const formattedLocations = data.map(loc => {
        if (!loc.latitude || !loc.longitude) {
          console.warn('Invalid location data:', loc);
          return null;
        }
        return {
          id: loc._id || loc.id || `temp-id-${Math.random()}`,
          latitude: parseFloat(loc.latitude),
          longitude: parseFloat(loc.longitude),
          title: loc.title || 'Unnamed Location',
          description: loc.description || 'No description',
          images: loc.images || [],
        };
      }).filter(loc => loc !== null);

      console.log("Formatted locations:", formattedLocations);

      if (formattedLocations.length === 0) {
        throw new Error('No valid locations after formatting');
      }

      await AsyncStorage.setItem('locations', JSON.stringify(formattedLocations));
      setLocationsData(formattedLocations);
    } catch (err) {
      console.error('Error loading locations:', err.message);
      if (err.response) {
        console.error('API Response Error:', err.response.status, err.response.data);
      } else if (err.request) {
        console.error('No response received from API. Possible CORS or network issue.');
      }
      setError('Failed to load locations. Please try again later.');
      setLocationsData([]); // Reset to empty array on error
    } finally {
      setIsLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadLocations();
  }, []);

  // Log locationsData when it updates
  useEffect(() => {
    console.log("Updated locationsData in LocationProvider:", locationsData);
  }, [locationsData]);

  // Refresh function to force a new fetch
  const refreshLocations = () => loadLocations(true);

  return (
    <LocationContext.Provider value={{ destination, setDestination, locationsData, isLoading, error, refreshLocations }}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => useContext(LocationContext);