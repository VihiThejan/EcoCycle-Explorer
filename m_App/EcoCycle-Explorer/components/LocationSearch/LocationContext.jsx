import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const LocationContext = createContext();

export const LocationProvider = ({ children }) => {
  const [destination, setDestination] = useState(null);
  const [locationsData, setLocationsData] = useState([]); // Add locationsData to context

  // Fetch and store locations in AsyncStorage
  useEffect(() => {
    const loadLocations = async () => {
      try {
        // Check if locations are already in AsyncStorage
        const cachedLocations = await AsyncStorage.getItem('locations');
        if (cachedLocations) {
          const parsedLocations = JSON.parse(cachedLocations);
          setLocationsData(parsedLocations);
          console.log("Retrieved from AsyncStorage:", parsedLocations);
          return;
        }

        // Fetch from backend if not in AsyncStorage
        const response = await axios.get('http://178.128.27.126/api/locations');
        const data = response.data;
        console.log("logdata", data);
        const formattedLocations = data.map(loc => ({
          id: loc._id || loc.id,
          latitude: loc.latitude,
          longitude: loc.longitude,
          title: loc.title || 'Unnamed Location',
          description: loc.description || 'No description',
          images: loc.images || [],
        }));

        // Store in AsyncStorage and set state
        await AsyncStorage.setItem('locations', JSON.stringify(formattedLocations));
        setLocationsData(formattedLocations);
      } catch (err) {
        console.error('Error loading locations:', err);
        setLocationsData([]);
      }
    };

    loadLocations();
  }, []); // Runs once on mount

  // Log locationsData when it updates
  useEffect(() => {
    console.log("Updated locationsData in LocationProvider:", locationsData);
  }, [locationsData]);

  return (
    <LocationContext.Provider value={{ destination, setDestination, locationsData }}>
      {children}
    </LocationContext.Provider>
  );
};

export const useLocation = () => useContext(LocationContext);