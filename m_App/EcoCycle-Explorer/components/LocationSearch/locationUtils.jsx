import { getDistance } from 'geolib';
import * as Location from 'expo-location';

export const requestLocationPermission = async () => {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
};

export const getCurrentLocation = async () => {
  return await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
};

export const startWatchingLocation = async (callback) => {
  return await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, timeInterval: 10000, distanceInterval: 50 },
    (location) => callback(location.coords.latitude, location.coords.longitude)
  );
};

export const checkLocationMatch = (latitude, longitude, locationsData, visitedLocations) => {
  return locationsData.find((location) => {
    const distance = getDistance(
      { latitude, longitude },
      { latitude: location.latitude, longitude: location.longitude }
    );
    return distance < 50 && !visitedLocations.has(location.id); // 50 meters
  });
};