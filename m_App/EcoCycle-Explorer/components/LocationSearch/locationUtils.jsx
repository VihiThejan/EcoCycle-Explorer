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

export const findNearbyLocations = (curLoc, destination, locations, maxDistance = 2000) => {
  return locations.filter((location) => {
    const fromCurrent = getDistance(
      { latitude: curLoc.latitude, longitude: curLoc.longitude },
      { latitude: location.latitude, longitude: location.longitude }
    );
    const fromDestination = getDistance(
      { latitude: destination.latitude, longitude: destination.longitude },
      { latitude: location.latitude, longitude: location.longitude }
    );
    return fromCurrent <= maxDistance || fromDestination <= maxDistance;
  });
};

export const findLocationWithinRange = (
  latitude,
  longitude,
  visitedLocations,
  currentActiveLocationId,
  locations
) => {
  return locations.find((location) => {
    const distance = getDistance(
      { latitude, longitude },
      { latitude: location.latitude, longitude: location.longitude }
    );
    const isNewLocation =
      !visitedLocations.has(location._id) && location._id !== currentActiveLocationId;
    return distance < 0.05 && isNewLocation; // 0.05 km = 50 meters
  });
};

export const checkLocationMatch = (latitude, longitude, visitedLocations, locations) => {
  return locations.find((location) => {
    const distance = getDistance(
      { latitude, longitude },
      { latitude: location.latitude, longitude: location.longitude }
    );
    return distance < 1 && !visitedLocations.has(location._id);
  });
};