import { showMessage } from "react-native-flash-message";
import { PermissionsAndroid, Platform } from "react-native";
import Geolocation from 'react-native-geolocation-service';
import { GOOGLE_MAP_KEY } from "../api/GOOGLE_MAP_KEY";

export async function fetchLocationDetails(latitude, longitude) {
  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=50&key=${GOOGLE_MAP_KEY}`
    );
    const result = await response.json();
    const place = result.results[0] || {};
    
    return {
      name: place.name || 'Unknown',
      vicinity: place.vicinity || 'No address available',
      photoUrl: place.photos
        ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${place.photos[0].photo_reference}&key=${GOOGLE_MAP_KEY}`
        : null,
    };
  } catch (error) {
    console.error('Error fetching location details:', error);
    return null;
  }
}

export async function fetchPlaceDetails(placeId) {
  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=geometry,name&key=${GOOGLE_MAP_KEY}`
    );
    const result = await response.json();
    if (result.status === 'OK') {
      const { lat, lng } = result.result.geometry.location;
      return {
        latitude: lat,
        longitude: lng,
        name: result.result.name,
      };
    } else {
      throw new Error('Place details not found');
    }
  } catch (error) {
    console.error('Error fetching place details:', error);
    return null;
  }
}

export const getCurrentLocation = () =>
  new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      position => {
        const cords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          heading: position?.coords?.heading,
        };
        resolve(cords);
      },
      error => {
        reject(error.message);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    )
  });

export const locationPermission = () => new Promise(async (resolve, reject) => {
  if (Platform.OS === 'ios') {
    try {
      const permissionStatus = await Geolocation.requestAuthorization('whenInUse');
      if (permissionStatus === 'granted') {
        return resolve("granted");
      }
      reject('Permission not granted');
    } catch (error) {
      return reject(error);
    }
  }
  return PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  ).then((granted) => {
    if (granted === PermissionsAndroid.RESULTS.GRANTED) {
      resolve("granted");
    }
    return reject('Location Permission denied');
  }).catch((error) => {
    console.log('Ask Location permission error: ', error);
    return reject(error);
  });
});

const showError = (message) => {
  showMessage({
    message,
    type: 'danger',
    icon: 'danger'
  });
};

const showSuccess = (message) => {
  showMessage({
    message,
    type: 'success',
    icon: 'success'
  });
};

export {
  showError,
  showSuccess
};