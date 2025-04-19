import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Platform,
  Text,
  ActivityIndicator,
  Image, // Added for resizing the bicycle icon
} from 'react-native';
import MapView, { AnimatedRegion, Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { GOOGLE_MAP_KEY } from '../../components/api/GOOGLE_MAP_KEY';
import { useLocation } from '@/components/LocationSearch/LocationContext';
import { Ionicons } from '@expo/vector-icons';
import { Modalize } from 'react-native-modalize';
import LocationModal from '@/components/LocationSearch/LocationModal';
import {
  requestLocationPermission,
  getCurrentLocation,
  startWatchingLocation,
  checkLocationMatch,
} from '@/components/LocationSearch/locationUtils';
import { showError } from '@/components/LocationSearch/HelperFunction';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import polyline from '@mapbox/polyline';

const OPEN_WEATHER_API_KEY = '2a6a6470635eba7b2b7c94cb528ee610';
const BASE_URL = 'http://192.168.142.227:4000';

const screen = Dimensions.get('window');
const ASPECT_RATIO = screen.width / screen.height;
const LATITUDE_DELTA = 0.04;
const LONGITUDE_DELTA = LATITUDE_DELTA * ASPECT_RATIO;

const VoiceNavigation = () => {
  const { setDestination, destination, locationsData, routeCoordinates, isLoading, error, refreshLocations } = useLocation();
  const params = useLocalSearchParams();
  const router = useRouter();
  const mapRef = useRef();
  const markerRef = useRef();
  const modalizeRef = useRef(null);

  const [state, setState] = useState({
    curLoc: { latitude: 6.906109046691409, longitude: 79.96826488246904 },
    destinationCodes: { latitude: 0, longitude: 0 },
    routeStart: null,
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
  const [currentActiveLocationId, setCurrentActiveLocationId] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [isTrackingLoading, setIsTrackingLoading] = useState(false);
  const watchSubscription = useRef(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [liveToStartRoute, setLiveToStartRoute] = useState([]);
  const [nearbyLiveToStart, setNearbyLiveToStart] = useState([]);
  const [nearbyStartToEnd, setNearbyStartToEnd] = useState([]);

  const { curLoc, destinationCodes, routeStart, coordinate } = state;

  useEffect(() => {
    console.log("locationsData in VoiceNavigation:", locationsData.map(loc => loc.id));
  }, [locationsData]);

  useEffect(() => {
    if (!isInitialized) {
      const initializeApp = async () => {
        console.log('Initializing app: Clearing storage...');
        await AsyncStorage.removeItem('locations');
        await AsyncStorage.removeItem('route_coordinates');
        setIsInitialized(true);
      };
      initializeApp();
    }
  }, [isInitialized]);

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

  const getDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const isLocationNearRoute = (location, routeCoords) => {
    return routeCoords.some(coord => {
      const distance = getDistance(
        location.latitude,
        location.longitude,
        coord.latitude,
        coord.longitude
      );
      return distance <= 2;
    });
  };

  useEffect(() => {
    if (routeCoordinates.length > 0) {
      const nearby = locationsData.filter(loc =>
        isLocationNearRoute(loc, routeCoordinates)
      );
      setNearbyStartToEnd(nearby);
      console.log('Nearby start-to-end locations:', nearby.length);
    } else {
      setNearbyStartToEnd([]);
    }
  }, [routeCoordinates, locationsData]);

  const fetchLiveToStartRoute = async (liveCoords, startCoords) => {
    try {
      const origin = `${liveCoords.latitude},${liveCoords.longitude}`;
      const destination = `${startCoords.latitude},${startCoords.longitude}`;
      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin}&destination=${destination}&mode=driving&key=${GOOGLE_MAP_KEY}`;

      console.log('Fetching live-to-start route from Google Maps Directions API:', url);
      const response = await axios.get(url, {
        timeout: 30000,
      });

      const data = response.data;
      console.log('Google Maps Directions API response:', data);

      if (data.status !== 'OK') {
        throw new Error(`Directions API error: ${data.status}`);
      }

      if (!data.routes || data.routes.length === 0) {
        throw new Error('No routes found');
      }

      const encodedPolyline = data.routes[0].overview_polyline.points;
      const decodedCoords = polyline.decode(encodedPolyline);
      const routeCoords = decodedCoords.map(point => ({
        latitude: point[0],
        longitude: point[1],
      }));

      return routeCoords;
    } catch (error) {
      console.error('Error fetching live-to-start route:', error.message, error);
      throw error;
    }
  };

  useEffect(() => {
    const fetchRouteCoordinates = async () => {
      if (params.routeData) {
        try {
          const route = JSON.parse(params.routeData);
          if (route.mainCitiesCovered) {
            const cities = route.mainCitiesCovered
              .split(',')
              .map((city) => city.trim());
            const startCity = cities[0];
            const endCity = cities[cities.length - 1];

            const startCoords = await geocodeLocation(startCity);
            const endCoords = await geocodeLocation(endCity);

            if (startCoords && endCoords) {
              setState((prevState) => ({
                ...prevState,
                curLoc: startCoords,
                destinationCodes: endCoords,
                routeStart: startCoords,
              }));
              setDestination(endCoords);
              fetchWeatherData(startCoords.latitude, startCoords.longitude);
              await refreshLocations(startCoords, endCoords);
              mapRef.current?.fitToCoordinates([startCoords, endCoords], {
                edgePadding: { top: 100, right: 30, bottom: 300, left: 30 },
                animated: true,
              });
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

  useEffect(() => {
    if (destination && !params.routeData) {
      setState((prevState) => ({
        ...prevState,
        destinationCodes: destination,
        routeStart: prevState.curLoc,
      }));
      refreshLocations(state.curLoc, destination);
      mapRef.current?.fitToCoordinates([state.curLoc, destination], {
        edgePadding: { top: 100, right: 30, bottom: 300, left: 30 },
        animated: true,
      });
      fetchWeatherData(state.curLoc.latitude, state.curLoc.longitude);
    }
  }, [destination]);

  const startLiveTracking = async () => {
    if (!(await requestLocationPermission())) {
      showError('Location permission denied');
      return;
    }

    setIsTracking(true);
    setIsTrackingLoading(true);

    try {
      const location = await getCurrentLocation();
      const liveCoords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      updateLocation(liveCoords.latitude, liveCoords.longitude, destinationCodes);

      if (routeStart && routeStart.latitude !== 0) {
        try {
          const liveToStart = await fetchLiveToStartRoute(liveCoords, routeStart);
          setLiveToStartRoute(liveToStart);

          const nearby = locationsData.filter(loc =>
            isLocationNearRoute(loc, liveToStart)
          );
          setNearbyLiveToStart(nearby);

          const coordsToFit = [
            liveCoords,
            routeStart,
            ...(nearby.map(loc => ({
              latitude: loc.latitude,
              longitude: loc.longitude,
            }))),
          ].filter(coord => coord.latitude !== 0 && coord.longitude !== 0);
          mapRef.current?.fitToCoordinates(coordsToFit, {
            edgePadding: { top: 100, right: 30, bottom: 300, left: 30 },
            animated: true,
          });
        } catch (error) {
          showError('Failed to fetch route to starting point');
          setLiveToStartRoute([]);
          setNearbyLiveToStart([]);
          mapRef.current?.fitToCoordinates([liveCoords, routeStart], {
            edgePadding: { top: 100, right: 30, bottom: 300, left: 30 },
            animated: true,
          });
        }
      } else {
        showError('No starting point set');
        mapRef.current?.animateToRegion({
          latitude: liveCoords.latitude,
          longitude: liveCoords.longitude,
          latitudeDelta: LATITUDE_DELTA,
          longitudeDelta: LONGITUDE_DELTA,
        });
      }

      watchSubscription.current = await startWatchingLocation((lat, lon) => {
        updateLocation(lat, lon, destinationCodes);
        fetchWeatherData(lat, lon);
      });
    } finally {
      setIsTrackingLoading(false);
    }
  };

  const stopLiveTracking = () => {
    setIsTracking(false);
    setLiveToStartRoute([]);
    setNearbyLiveToStart([]);
    if (watchSubscription.current) {
      watchSubscription.current.remove();
      watchSubscription.current = null;
    }
    if (routeStart && destinationCodes.latitude !== 0) {
      mapRef.current?.fitToCoordinates([routeStart, destinationCodes], {
        edgePadding: { top: 100, right: 30, bottom: 300, left: 30 },
        animated: true,
      });
    }
  };

  const toggleTracking = () => {
    if (isTracking) {
      stopLiveTracking();
    } else {
      startLiveTracking();
    }
  };

  const updateLocation = (latitude, longitude, dest) => {
    setState((prevState) => ({
      ...prevState,
      curLoc: { latitude, longitude },
    }));
    animate(latitude, longitude);

    if (!dest) return;

    if (currentActiveLocationId) {
      const activeLocation = nearbyStartToEnd.find(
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

    const matchedLocation = checkLocationMatch(
      latitude,
      longitude,
      nearbyStartToEnd,
      visitedLocations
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
    event.persist();
    router.push({
      pathname: '/VoiceNavigation/ChooseLocation',
      params: { getCordinates: fetchValues },
    });
  };

  const fetchValues = async (data) => {
    setDestination(data.destinationCodes);
  };

  const focusCurrentLocation = () => {
    if (mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: curLoc.latitude,
        longitude: curLoc.longitude,
        latitudeDelta: LATITUDE_DELTA,
        longitudeDelta: LONGITUDE_DELTA,
      });
    }
  };

  const clearDestination = (event) => {
    event.persist();
    stopLiveTracking();
    setDestination(null);
    setState((prevState) => ({
      ...prevState,
      destinationCodes: { latitude: 0, longitude: 0 },
      routeStart: null,
    }));
    setVisitedLocations(new Set());
    setCurrentActiveLocationId(null);
    setLiveToStartRoute([]);
    setNearbyLiveToStart([]);
    setNearbyStartToEnd([]);
  };

  const openModal = (event) => {
    event.persist();
    if (destination) {
      modalizeRef.current?.open();
    } else {
      showError('Please select a destination first.');
    }
  };

  if (error) return <Text>Error: {error}</Text>;

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          ...curLoc,
          latitudeDelta: LATITUDE_DELTA,
          longitudeDelta: LONGITUDE_DELTA,
        }}
        showsUserLocation={isTracking} // Enable default blue dot for real-time tracking
      >
        {/* Current Location Marker (Bicycle Icon) - Show only when not tracking */}
        {!isTracking && (
          <Marker.Animated
            ref={markerRef}
            coordinate={curLoc}
            title="Current Location"
          >
            <Image
              source={{ uri: 'https://img.icons8.com/color/48/000000/bicycle.png' }}
              style={{ width: 64, height: 64 }} // Increased size to 64x64
            />
          </Marker.Animated>
        )}

        {/* Start Location Marker (Flag Icon) */}
        {routeStart && routeStart.latitude !== 0 && (
          <Marker
            coordinate={routeStart}
            title="Start Location"
            image={{ uri: 'https://img.icons8.com/fluency/48/000000/flag.png' }}
          />
        )}

        {/* End Location Marker (Checkered Flag Icon) */}
        {destinationCodes.latitude !== 0 && (
          <Marker
            coordinate={destinationCodes}
            title="Destination"
            image={{ uri: 'https://img.icons8.com/fluency/48/000000/finish-flag.png' }}
          />
        )}

        {/* Live-to-Start Route (Black, Solid Line) */}
        {liveToStartRoute.length > 0 && (
          <Polyline
            coordinates={liveToStartRoute}
            strokeColor="#04b533" // Changed to black
            strokeWidth={4}
            // Removed lineDashPattern to make it a solid line
          />
        )}

        {/* Start-to-End Route (Blue, Solid, Uber-inspired) */}
        {routeCoordinates.length > 0 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#1A73E8"
            strokeWidth={4}
          />
        )}

        {/* Nearby Locations (Modern Pin Icon) */}
        {nearbyStartToEnd.map((location) => (
          <Marker
            key={location.id}
            coordinate={{ latitude: location.latitude, longitude: location.longitude }}
            title={location.title}
            description={location.description}
            onPress={(event) => {
              event.persist();
              setCurrentLocationInfo(location);
              modalizeRef.current?.open();
            }}
            image={{ uri: 'https://img.icons8.com/fluency/48/000000/marker.png' }}
          />
        ))}
      </MapView>

      {(isLoading || isTrackingLoading) && (
        <View style={styles.preloaderContainer}>
          <ActivityIndicator size="large" color="#00FF00" />
          <Text style={styles.preloaderText}>Finding your perfect route...</Text>
        </View>
      )}

      {weatherData && (
        <View style={styles.weatherContainer}>
          <Text style={styles.weatherText}>
            {Math.round(weatherData.temperature)}°C - {weatherData.description}
          </Text>
          <Text style={styles.weatherCoordinates}>
            Lat: {curLoc.latitude.toFixed(4)}, Lon: {curLoc.longitude.toFixed(4)}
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

      {destination && (
        <TouchableOpacity
          style={[
            styles.toggleTrackingButton,
            { backgroundColor: isTracking ? '#FF4444' : '#4CAF50' },
          ]}
          onPress={toggleTracking}
        >
          <Ionicons
            name={isTracking ? 'stop' : 'play'}
            size={24}
            color="#fff"
          />
          <Text style={styles.toggleTrackingText}>
            {isTracking ? 'Stop Tracking' : 'Start Tracking'}
          </Text>
        </TouchableOpacity>
      )}

      <LocationModal ref={modalizeRef} location={currentLocationInfo} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  preloaderContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  preloaderText: {
    color: '#fff',
    fontSize: 18,
    marginTop: 10,
  },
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
  toggleTrackingButton: {
    position: 'absolute',
    bottom: 50,
    left: '50%',
    transform: [{ translateX: -75 }],
    width: 175,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    flexDirection: 'row',
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  toggleTrackingText: {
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