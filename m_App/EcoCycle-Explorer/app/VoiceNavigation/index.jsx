import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Platform,
  Text,
} from 'react-native';
import MapView, { AnimatedRegion, Marker } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
import * as Location from 'expo-location';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { GOOGLE_MAP_KEY } from '../../components/api/GOOGLE_MAP_KEY';
import { useLocation } from '@/components/LocationSearch/LocationContext';
import { Ionicons } from '@expo/vector-icons';
import { Modalize } from 'react-native-modalize';
import locationsData from '@/assets/locations.json';
import LocationModal from '@/components/LocationSearch/LocationModal';
import {
  requestLocationPermission,
  getCurrentLocation,
  startWatchingLocation,
  findNearbyLocations,
} from '@/components/LocationSearch/locationUtils';
import { showError } from '@/components/LocationSearch/HelperFunction';

const OPEN_WEATHER_API_KEY = '2a6a6470635eba7b2b7c94cb528ee610';

const screen = Dimensions.get('window');
const ASPECT_RATIO = screen.width / screen.height;
const LATITUDE_DELTA = 0.04;
const LONGITUDE_DELTA = LATITUDE_DELTA * ASPECT_RATIO;

// Haversine formula for distance calculation
const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in kilometers
};

// Find nearby locations along the route
const findNearbyAlongRoute = (routeCoordinates, allLocations, radius = 2) => {
  const nearby = new Set();
  routeCoordinates.forEach((routePoint) => {
    allLocations.forEach((location) => {
      const distance = getDistance(
        routePoint.latitude,
        routePoint.longitude,
        location.latitude,
        location.longitude
      );
      if (distance <= radius) {
        nearby.add(location);
      }
    });
  });
  return Array.from(nearby);
};

// Find a location within 50 meters of current position
const findLocationWithinRange = (
  latitude,
  longitude,
  visitedLocations,
  currentActiveLocationId
) => {
  return locationsData.find((location) => {
    const distance = getDistance(
      latitude,
      longitude,
      location.latitude,
      location.longitude
    );
    const isNewLocation =
      !visitedLocations.has(location.id) &&
      location.id !== currentActiveLocationId;
    return distance < 0.05 && isNewLocation; // 0.05 km = 50 meters
  });
};

const VoiceNavigation = () => {
  const { setDestination, destination } = useLocation();
  const params = useLocalSearchParams();
  const router = useRouter();
  const mapRef = useRef();
  const markerRef = useRef();
  const modalizeRef = useRef(null);

  const [state, setState] = useState({
    curLoc: { latitude: 6.906109046691409, longitude: 79.96826488246904 },
    destinationCodes: { latitude: 0, longitude: 0 },
    coordinate: new AnimatedRegion({
      latitude: 6.906109046691409,
      longitude: 79.96826488246904,
      latitudeDelta: LATITUDE_DELTA,
      longitudeDelta: LONGITUDE_DELTA,
    }),
  });

  const [weatherData, setWeatherData] = useState(null);
  const [visitedLocations, setVisitedLocations] = useState(new Set());
  const [currentLocationInfo, setCurrentLocationInfo] = useState(null);
  const [nearbyLocations, setNearbyLocations] = useState([]);
  const [currentActiveLocationId, setCurrentActiveLocationId] = useState(null);
  const [routeMode, setRouteMode] = useState('BICYCLING'); // Default to bicycle mode
  const watchSubscription = useRef(null);

  const { curLoc, destinationCodes, coordinate } = state;


  const fetchWeatherData = async (latitude, longitude) => {
    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&appid=${OPEN_WEATHER_API_KEY}&units=metric`
      );
      const data = await response.json();
      setWeatherData({
        temperature: data.main.temp,
        description: data.weather[0].description,
        icon: data.weather[0].icon,
      });
    } catch (error) {
      console.error('Weather fetch error:', error);
      showError('Could not fetch weather data');
    }
  };

  // Geocoding function to convert place names to coordinates

  const geocodeLocation = async (locationName) => {
    try {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
          locationName + ', Sri Lanka'
        )}&key=${GOOGLE_MAP_KEY}`
      );
      const data = await response.json();
      if (data.results.length > 0) {
        const { lat, lng } = data.results[0].geometry.location;
        return { latitude: lat, longitude: lng };
      } else {
        throw new Error('Location not found');
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      showError('Could not find location');
      return null;
    }
  };

  // Handle route data from params
  useEffect(() => {
    const fetchRouteCoordinates = async () => {
      if (params.routeData) {
        try {
          const route = JSON.parse(params.routeData);
          if (route.mainCitiesCovered) {
            const cities = route.mainCitiesCovered.split(',').map((city) => city.trim());
            const startCity = cities[0];
            const endCity = cities[cities.length - 1];

            const startCoords = await geocodeLocation(startCity);
            const endCoords = await geocodeLocation(endCity);

            if (startCoords && endCoords) {
              setState((prevState) => ({
                ...prevState,
                curLoc: startCoords,
                destinationCodes: endCoords,
              }));
              setDestination(endCoords);
              // Fetch weather for starting location
              fetchWeatherData(startCoords.latitude, startCoords.longitude);
            }
          }
        } catch (error) {
          console.error('Error parsing route data:', error);
          showError('Failed to load route');
        }
      }
    };

    fetchRouteCoordinates();
  }, [params.routeData]);

  // Initialize location tracking
  useEffect(() => {
    const initLocation = async () => {
      if (await requestLocationPermission()) {
        const location = await getCurrentLocation();
        if (!params.routeData) {
          updateLocation(location.coords.latitude, location.coords.longitude, destination);
          setNearbyLocations(findNearbyLocations(location.coords, destination));
          // Fetch initial weather
          fetchWeatherData(location.coords.latitude, location.coords.longitude);
        }
        watchSubscription.current = await startWatchingLocation((lat, lon) => {
          updateLocation(lat, lon, destination);
          // Fetch weather on location update
          fetchWeatherData(lat, lon);
        });
      }
    };

    initLocation();

    return () => {
      if (watchSubscription.current) {
        watchSubscription.current.remove();
      }
    };
  }, [destination]);

  const updateLocation = (latitude, longitude, dest) => {
    setState((prevState) => ({
      ...prevState,
      curLoc: { latitude, longitude },
    }));
    animate(latitude, longitude);

    if (!dest) return;

    if (currentActiveLocationId) {
      const activeLocation = locationsData.find(
        (loc) => loc.id === currentActiveLocationId
      );
      if (activeLocation) {
        const distanceFromActive = getDistance(
          latitude,
          longitude,
          activeLocation.latitude,
          activeLocation.longitude
        );
        if (distanceFromActive > 0.05) {
          setCurrentActiveLocationId(null);
        }
      }
    }

    const matchedLocation = findLocationWithinRange(
      latitude,
      longitude,
      visitedLocations,
      currentActiveLocationId
    );
    if (matchedLocation) {
      setCurrentLocationInfo(matchedLocation);
      modalizeRef.current?.open();
      setVisitedLocations((prev) => new Set(prev).add(matchedLocation.id));
      setCurrentActiveLocationId(matchedLocation.id);
    }
  };

  const animate = (latitude, longitude) => {
    const newCoordinate = { latitude, longitude };
    if (Platform.OS === 'android' && markerRef.current) {
      markerRef.current.animateMarkerToCoordinate(newCoordinate, 7000);
    } else {
      coordinate.timing(newCoordinate).start();
    }
  };

  const onPressLocation = (event) => {
    event.persist(); // Persist the event to prevent pooling issues
    router.push({
      pathname: '/VoiceNavigation/ChooseLocation',
      params: { getCordinates: fetchValues },
    });
  };

  const fetchValues = async (data) => {
    setDestination(data.destinationCodes);
  };

  useEffect(() => {
    if (destination && !params.routeData) {
      setState((prevState) => ({
        ...prevState,
        destinationCodes: destination,
      }));
      setNearbyLocations(findNearbyLocations(state.curLoc, destination));
    }
  }, [destination]);

  const focusCurrentLocation = () => {
    if (mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: state.curLoc.latitude,
        longitude: state.curLoc.longitude,
        latitudeDelta: LATITUDE_DELTA,
        longitudeDelta: LONGITUDE_DELTA,
      });
    }
  };

  const clearDestination = (event) => {
    event.persist(); // Persist the event
    setDestination(null);
    setState((prevState) => ({
      ...prevState,
      destinationCodes: { latitude: 0, longitude: 0 },
    }));
    setNearbyLocations([]);
    setVisitedLocations(new Set());
    setCurrentActiveLocationId(null);
    setRouteMode('BICYCLING'); // Reset to default
  };

  const openModal = (event) => {
    event.persist(); // Persist the event
    if (destination) {
      modalizeRef.current?.open();
    } else {
      showError('Please select a destination first.');
    }
  };

  const handleRouteError = (errorMessage) => {
    console.error('MapViewDirections Error:', errorMessage);
    if (routeMode === 'BICYCLING') {
      console.log('Falling back to DRIVING mode');
      setRouteMode('DRIVING'); // Fallback to driving if bicycling fails
    } else {
      showError('Unable to load route. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          ...state.curLoc,
          latitudeDelta: LATITUDE_DELTA,
          longitudeDelta: LONGITUDE_DELTA,
        }}
        showsUserLocation={true}
      >
        <Marker.Animated ref={markerRef} coordinate={state.curLoc} />
        {state.destinationCodes.latitude !== 0 && (
          <>
            <Marker coordinate={state.destinationCodes} pinColor="green" />
            <MapViewDirections
              origin={state.curLoc}
              destination={state.destinationCodes}
              apikey={GOOGLE_MAP_KEY}
              strokeWidth={5}
              strokeColor={routeMode === 'BICYCLING' ? '#00CC00' : '#3498db'} // Green for bike, blue for driving
              mode={routeMode}
              optimizeWaypoints={true}
              onReady={(result) => {
                const routeCoordinates = result.coordinates;
                const nearby = findNearbyAlongRoute(routeCoordinates, locationsData);
                setNearbyLocations(nearby);
                mapRef.current.fitToCoordinates(routeCoordinates, {
                  edgePadding: { right: 30, bottom: 300, left: 30, top: 100 },
                });
                console.log('Route loaded successfully:', {
                  mode: routeMode,
                  distance: result.distance,
                  duration: result.duration,
                });
              }}
              onError={handleRouteError}
            />
          </>
        )}
        {nearbyLocations.map((location) => (
          <Marker
            key={location.id}
            coordinate={{ latitude: location.latitude, longitude: location.longitude }}
            title={location.title}
            description={location.description}
            onPress={(event) => {
              event.persist(); // Persist the event
              setCurrentLocationInfo(location);
              modalizeRef.current?.open();
            }}
            pinColor="blue"
          />
        ))}
      </MapView>
      {/* Add weather display */}
      {weatherData && (
        <View style={styles.weatherContainer}>
          <Text style={styles.weatherText}>
            {Math.round(weatherData.temperature)}°C - {weatherData.description}
          </Text>
          <Text style={styles.weatherCoordinates}>
            Lat: {state.curLoc.latitude.toFixed(4)}, Lon: {state.curLoc.longitude.toFixed(4)}
          </Text>
        </View>
      )}

      <TouchableOpacity style={styles.centerButton} onPress={focusCurrentLocation}>
        <Ionicons name="locate" size={24} color="#fff" />
      </TouchableOpacity>

      <TouchableOpacity style={styles.destinationButton} onPress={onPressLocation}>
        <Ionicons name="navigate" size={24} color="#fff" />
      </TouchableOpacity>

      {destination && (
        <TouchableOpacity style={styles.openModalButton} onPress={openModal}>
          <Ionicons name="information-circle" size={24} color="#fff" />
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.clearButton} onPress={clearDestination}>
        <Ionicons name="close-circle" size={24} color="#fff" />
        <Text style={styles.clearButtonText}>Clear</Text>
      </TouchableOpacity>

      <LocationModal ref={modalizeRef} location={currentLocationInfo} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  centerButton: {
    position: 'absolute',
    bottom: 50,
    right: 20,
    backgroundColor: '#4CAF50',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  destinationButton: {
    position: 'absolute',
    bottom: 50,
    left: 20,
    backgroundColor: '#4CAF50',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  openModalButton: {
    position: 'absolute',
    bottom: 125,
    right: 20,
    backgroundColor: '#4CAF50',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  clearButton: {
    position: 'absolute',
    bottom: 125,
    left: 20,
    backgroundColor: '#4CAF50',
    width: 100,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    flexDirection: 'row',
  },
  clearButtonText: {
    color: '#fff',
    marginLeft: 5,
    fontSize: 16,
  },
  weatherContainer: {
    position: 'absolute',
    top: 40,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 10,
    borderRadius: 8,
    elevation: 5,
  },
  weatherText: {
    fontSize: 16,
    color: '#333',
    fontWeight: 'bold',
  },
  weatherCoordinates: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
});

export default VoiceNavigation;