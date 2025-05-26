import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Platform,
  Text,
  ActivityIndicator,
  Image,
} from 'react-native';
import MapView, { AnimatedRegion, Marker, Polyline } from 'react-native-maps';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { GOOGLE_MAP_KEY } from '../../components/api/GOOGLE_MAP_KEY';
import { useLocation } from '@/components/LocationSearch/LocationContext';
import { Ionicons } from '@expo/vector-icons';
import { Modalize } from 'react-native-modalize';
import LocationModal from '@/components/LocationSearch/LocationModal';
import LocationSearchModal from '@/components/LocationSearch/LocationSearchModal';
import {
  requestLocationPermission,
  getCurrentLocation,
} from '@/components/LocationSearch/locationUtils';
import { showError } from '@/components/LocationSearch/HelperFunction';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import polyline from '@mapbox/polyline';
import { LogBox } from 'react-native';
import EnhancedWeatherComponent from './EnhancedWeatherComponent';
import CarbonFootprintComponent from '../../components/CarbonFootprint/CarbonFootprintComponent';
import CarbonFloatingButton from '../../components/CarbonFootprint/CarbonFloatingButton';
import LocalCarbonFootprintComponent from '../../components/CarbonFootprint/LocalCarbonFootprintComponent';
import LocalCarbonFloatingButton from '../../components/CarbonFootprint/LocalCarbonFloatingButton';

// Suppress specific warnings in development mode
if (__DEV__) {
  LogBox.ignoreLogs([
    'Warning: Invariant Violation "react-native-modalize": You can\'t use both \'modalHeight\' and \'adjustToContentHeight\' props at the same time. Only choose one of the two.',
    'Warning: This synthetic event is reused for performance reasons',
    'No locations found around this route',
  ]);
}

const OPEN_WEATHER_API_KEY = '2a6a6470635eba7b2b7c94cb528ee610';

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
  const [isSearchModalVisible, setIsSearchModalVisible] = useState(false);
  const [isRouteLoading, setIsRouteLoading] = useState(false);
  const [isWeatherExpanded, setIsWeatherExpanded] = useState(false);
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
  const [tripCarbonData, setTripCarbonData] = useState(null);
  const [weatherData, setWeatherData] = useState(null);
  const [visitedLocations, setVisitedLocations] = useState(new Set());
  const [currentLocationInfo, setCurrentLocationInfo] = useState(null);
  const [currentActiveLocationId, setCurrentActiveLocationId] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [isTrackingLoading, setIsTrackingLoading] = useState(false);
  const [isShowingRouteToStart, setIsShowingRouteToStart] = useState(false);
  const watchSubscription = useRef(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [liveToStartRoute, setLiveToStartRoute] = useState([]);
  const [subRoutes, setSubRoutes] = useState({});
  const [startLocationName, setStartLocationName] = useState('');
  const [endLocationName, setEndLocationName] = useState('');
  const [zoomLevel, setZoomLevel] = useState(LATITUDE_DELTA);
  const [isCarbonModalVisible, setIsCarbonModalVisible] = useState(false);
  const [carbonInitialTab, setCarbonInitialTab] = useState('calculator');

  const { curLoc, destinationCodes, routeStart, coordinate } = state;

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

  const handleCarbonButtonPress = (initialTab = 'calculator') => {
    setCarbonInitialTab(initialTab);
    setIsCarbonModalVisible(true);
  };

  const handleTripCalculated = (carbonData) => {
    setTripCarbonData(carbonData);
    console.log('Trip carbon footprint calculated:', carbonData);
  };

  const getCurrentRouteData = () => {
    if (!routeStart || !destinationCodes || destinationCodes.latitude === 0) {
      return null;
    }

    const distance = getRouteDistance();
    const duration = getRouteDuration();
    
    console.log('Route data being passed:', {
      distance: distance,
      duration: duration,
      startLocation: routeStart,
      endLocation: destinationCodes
    });

    return {
      startLocation: routeStart,
      endLocation: destinationCodes,
      startAddress: startLocationName,
      endAddress: endLocationName,
      distance: distance,
      duration: duration, // Duration in minutes
      weather: weatherData,
      coordinates: routeCoordinates
    };
  };

  const getRouteDistance = () => {
    if (routeCoordinates.length < 2) return 0;
    
    let totalDistance = 0;
    for (let i = 0; i < routeCoordinates.length - 1; i++) {
      totalDistance += getDistance(
        routeCoordinates[i].latitude,
        routeCoordinates[i].longitude,
        routeCoordinates[i + 1].latitude,
        routeCoordinates[i + 1].longitude
      );
    }
    return totalDistance;
  };


   const getRouteDuration = () => {
    // Estimate duration based on distance and average cycling speed (15 km/h)
  const getRouteDuration = () => {
    const distance = getRouteDistance();
    const durationInMinutes = (distance / 15) * 60; // Convert to minutes
    
    // Return duration in minutes (make sure it's a valid number)
    return Math.round(durationInMinutes) || 0;
  };

  const reverseGeocodeLocation = async (latitude, longitude) => {
    try {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_MAP_KEY}`
      );
      const data = await response.json();
      if (data.results.length > 0) {
        return data.results[0].formatted_address;
      } else {
        return 'Unknown Location';
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return 'Unknown Location';
    }
  };

  const updateLocationNames = async () => {
    if (routeStart && routeStart.latitude !== 0) {
      const startName = await reverseGeocodeLocation(routeStart.latitude, routeStart.longitude);
      setStartLocationName(startName);
    } else {
      setStartLocationName('');
    }
    if (destinationCodes.latitude !== 0) {
      const endName = await reverseGeocodeLocation(destinationCodes.latitude, destinationCodes.longitude);
      setEndLocationName(endName);
    } else {
      setEndLocationName('');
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

  const fetchRoute = async (startCoords, endCoords) => {
    try {
      const origin = `${startCoords.latitude},${startCoords.longitude}`;
      const destination = `${endCoords.latitude},${endCoords.longitude}`;
      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin}&destination=${destination}&mode=driving&key=${GOOGLE_MAP_KEY}`;
      
      const response = await axios.get(url, { timeout: 30000 });
      const data = response.data;
      if (data.status !== 'OK' || !data.routes || data.routes.length === 0) {
        throw new Error(`Directions API error: ${data.status}`);
      }

      const encodedPolyline = data.routes[0].overview_polyline.points;
      const decodedCoords = polyline.decode(encodedPolyline);
      return decodedCoords.map(point => ({
        latitude: point[0],
        longitude: point[1],
      }));
    } catch (error) {
      console.error('Error fetching route:', error.message);
      showError('Failed to fetch route');
      return [];
    }
  };

  const fetchLiveToStartRoute = async (liveCoords, startCoords) => {
    try {
      const origin = `${liveCoords.latitude},${liveCoords.longitude}`;
      const destination = `${startCoords.latitude},${startCoords.longitude}`;
      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin}&destination=${destination}&mode=driving&key=${GOOGLE_MAP_KEY}`;

      console.log('Fetching live-to-start route:', url);
      const response = await axios.get(url, { timeout: 30000 });

      const data = response.data;
      if (data.status !== 'OK' || !data.routes || data.routes.length === 0) {
        throw new Error(`Directions API error: ${data.status}`);
      }

      const encodedPolyline = data.routes[0].overview_polyline.points;
      const decodedCoords = polyline.decode(encodedPolyline);
      return decodedCoords.map(point => ({
        latitude: point[0],
        longitude: point[1],
      }));
    } catch (error) {
      console.error('Error fetching live-to-start route:', error.message);
      showError('Failed to fetch route to starting point');
      return [];
    }
  };

  const sendLocationToBackend = async (liveCoords, endCoords) => {
    try {
      const routeData = {
        startLocation: {
          latitude: liveCoords.latitude,
          longitude: liveCoords.longitude,
          address: await reverseGeocodeLocation(liveCoords.latitude, liveCoords.longitude),
        },
        endLocation: {
          latitude: endCoords.latitude,
          longitude: endCoords.longitude,
          address: await reverseGeocodeLocation(endCoords.latitude, endCoords.longitude),
        },
        timestamp: new Date().toISOString(),
      };

      // Replace with your actual backend endpoint
      await axios.post('https://your-backend-api.com/update-route', routeData);
      console.log('Location sent to backend:', routeData);
    } catch (error) {
      console.error('Error sending location to backend:', error.message);
      showError('Failed to update backend with live location');
    }
  };

  const fetchAllSubRoutes = async (locations, routeCoords) => {
    const newSubRoutes = {};
    for (const location of locations) {
      try {
        let closestPoint = routeCoords[0];
        let minDistance = Infinity;
        routeCoords.forEach(coord => {
          const dist = getDistance(
            location.latitude, location.longitude,
            coord.latitude, coord.longitude
          );
          if (dist < minDistance) {
            minDistance = dist;
            closestPoint = coord;
          }
        });
        const origin = `${closestPoint.latitude},${closestPoint.longitude}`;
        const destination = `${location.latitude},${location.longitude}`;

        const toDestUrl = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin}&destination=${destination}&mode=walking&key=${GOOGLE_MAP_KEY}`;
        const toDestResponse = await axios.get(toDestUrl, { timeout: 30000 });
        const toDestData = toDestResponse.data;
        if (toDestData.status !== 'OK' || !toDestData.routes || toDestData.routes.length === 0) {
          throw new Error(`To destination API error: ${toDestData.status}`);
        }
        const toDestPolyline = toDestData.routes[0].overview_polyline.points;
        const toDestCoords = polyline.decode(toDestPolyline).map(point => ({
          latitude: point[0],
          longitude: point[1],
        }));

        const fromDestUrl = `https://maps.googleapis.com/maps/api/directions/json?origin=${destination}&destination=${origin}&mode=walking&key=${GOOGLE_MAP_KEY}`;
        const fromDestResponse = await axios.get(fromDestUrl, { timeout: 30000 });
        const fromDestData = fromDestResponse.data;
        if (fromDestData.status !== 'OK' || !fromDestData.routes || toDestData.routes.length === 0) {
          throw new Error(`From destination API error: ${toDestData.status}`);
        }
        const fromDestPolyline = fromDestData.routes[0].overview_polyline.points;
        const fromDestCoords = polyline.decode(fromDestPolyline).map(point => ({
          latitude: point[0],
          longitude: point[1],
        }));

        newSubRoutes[location.id] = {
          toDestination: toDestCoords,
          fromDestination: fromDestCoords,
        };
      } catch (error) {
        console.error(`Error fetching sub-route for ${location.title}:`, error.message);
        showError(`Failed to fetch sub-route for ${location.title}`);
      }
    }
    setSubRoutes(newSubRoutes);
  };

  useEffect(() => {
    if (params.routeData) {
      const fetchRouteCoordinates = async () => {
        try {
          const route = JSON.parse(params.routeData);
          let startCity, endCity;
          if (route['Route Name']) {
            const cities = route['Route Name'].split(' to ').map(city => city.trim());
            startCity = cities[0];
            endCity = cities[cities.length - 1];
          } else if (route.routeName) {
            const cities = route.routeName.split(' to ').map(city => city.trim());
            startCity = cities[0];
            endCity = cities[cities.length - 1];
          }

          const startCoords = await geocodeLocation(startCity);
          const endCoords = await geocodeLocation(endCity);

          if (startCoords && endCoords) {
            setState(prevState => ({
              ...prevState,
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
        } catch (error) {
          console.error('Error parsing route data:', error);
          showError('Failed to load route');
        }
      };
      fetchRouteCoordinates();
    }
  }, [params.routeData]);

  useEffect(() => {
    if (destination && !params.routeData) {
      setState(prevState => ({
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

  useEffect(() => {
    if (locationsData.length > 0 && routeCoordinates.length > 0) {
      fetchAllSubRoutes(locationsData, routeCoordinates);
    }
  }, [locationsData, routeCoordinates]);

  useEffect(() => {
    updateLocationNames();
  }, [routeStart, destinationCodes]);

  const startLiveTracking = async () => {
    if (isShowingRouteToStart) {
      showError('Cannot start live tracking while showing route to start');
      return;
    }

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

      setState(prevState => ({
        ...prevState,
        curLoc: liveCoords,
        routeStart: liveCoords,
      }));

      if (destinationCodes && destinationCodes.latitude !== 0) {
        const newRoute = await fetchRoute(liveCoords, destinationCodes);
        await refreshLocations(liveCoords, destinationCodes);
        await sendLocationToBackend(liveCoords, destinationCodes);

        mapRef.current?.fitToCoordinates([liveCoords, destinationCodes], {
          edgePadding: { top: 100, right: 30, bottom: 300, left: 30 },
          animated: true,
        });
      } else {
        showError('No destination set');
        mapRef.current?.animateToRegion({
          latitude: liveCoords.latitude,
          longitude: liveCoords.longitude,
          latitudeDelta: LATITUDE_DELTA,
          longitudeDelta: LONGITUDE_DELTA,
        });
      }

      watchSubscription.current = await startWatchingLocation((lat, lon) => {
        updateLocation(lat, lon, destinationCodes);
      });
    } catch (error) {
      showError('Failed to start tracking');
    } finally {
      setIsTrackingLoading(false);
    }
  };

  const stopLiveTracking = () => {
    setIsTracking(false);
    setLiveToStartRoute([]);
    setSubRoutes({});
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

  const showRouteToStart = async () => {
    if (isTracking) {
      showError('Cannot show route to start while live tracking is active');
      return;
    }

    if (!routeStart || routeStart.latitude === 0) {
      showError('No start location set');
      return;
    }

    setIsShowingRouteToStart(!isShowingRouteToStart);

    if (!isShowingRouteToStart) {
      setIsTrackingLoading(true);
      try {
        const location = await getCurrentLocation();
        const liveCoords = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };

        setState(prevState => ({
          ...prevState,
          curLoc: liveCoords,
        }));

        const routeToStart = await fetchLiveToStartRoute(liveCoords, routeStart);
        setLiveToStartRoute(routeToStart);
        await sendLocationToBackend(liveCoords, routeStart);

        const coordsToFit = [
          liveCoords,
          routeStart,
          destinationCodes,
          ...(locationsData.map(loc => ({
            latitude: loc.latitude,
            longitude: loc.longitude,
          }))),
        ].filter(coord => coord.latitude !== 0 && coord.longitude !== 0);

        mapRef.current?.fitToCoordinates(coordsToFit, {
          edgePadding: { top: 100, right: 30, bottom: 300, left: 30 },
          animated: true,
        });
      } catch (error) {
        showError('Failed to show route to start');
      } finally {
        setIsTrackingLoading(false);
      }
    } else {
      setLiveToStartRoute([]);
      if (routeStart && destinationCodes.latitude !== 0) {
        mapRef.current?.fitToCoordinates([routeStart, destinationCodes], {
          edgePadding: { top: 100, right: 30, bottom: 300, left: 30 },
          animated: true,
        });
      }
    }
  };

  const updateLocation = async (latitude, longitude, dest) => {
    const liveCoords = { latitude, longitude };
    setState(prevState => ({
      ...prevState,
      curLoc: liveCoords,
      routeStart: isTracking ? liveCoords : prevState.routeStart,
    }));
    animate(latitude, longitude);

    if (isTracking && dest && dest.latitude !== 0) {
      const newRoute = await fetchRoute(liveCoords, dest);
      await refreshLocations(liveCoords, dest);
      await sendLocationToBackend(liveCoords, dest);

      mapRef.current?.fitToCoordinates([liveCoords, dest], {
        edgePadding: { top: 100, right: 30, bottom: 300, left: 30 },
        animated: true,
      });
    }

    if (!dest || !isTracking) return;

    const matchedLocation = checkLocationMatch(latitude, longitude, locationsData, visitedLocations);
    if (matchedLocation && !visitedLocations.has(matchedLocation.id)) {
      setCurrentLocationInfo(matchedLocation);
      modalizeRef.current?.open();
      setVisitedLocations(prev => new Set(prev).add(matchedLocation.id));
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

  const onPressLocation = () => {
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

  const clearDestination = () => {
    stopLiveTracking();
    setIsShowingRouteToStart(false);
    setDestination(null);
    setState(prevState => ({
      ...prevState,
      destinationCodes: { latitude: 0, longitude: 0 },
      routeStart: null,
    }));
    setVisitedLocations(new Set());
    setCurrentActiveLocationId(null);
    setLiveToStartRoute([]);
    setSubRoutes({});
    setStartLocationName('');
    setEndLocationName('');
  };

  const handleRegionChange = (region) => {
    setZoomLevel(region.latitudeDelta);
  };

  const handleSearchSubmit = async (startCoords, endCoords) => {
    if (!startCoords || !endCoords) {
      showError('Please select both start and end locations');
      return;
    }
    setIsRouteLoading(true);
    try {
      setState(prevState => ({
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
    } catch (error) {
      console.error('Error setting route:', error);
      showError('Failed to set route');
    } finally {
      setIsRouteLoading(false);
      setIsSearchModalVisible(false);
    }
  };

  if (error || (!isLoading && locationsData.length === 0)) {
    const isNoLocationsError = error === 'No locations Found Around This Route' || locationsData.length === 0;
    if (!isNoLocationsError && !error?.includes("Server error: 'name'")) {
      console.error('Error:', error);
      showError(error);
    } else {
      console.error('Error:', error);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <MapView
        ref={mapRef}
        style={{ ...StyleSheet.absoluteFill }}
        initialRegion={{
          ...curLoc,
          latitudeDelta: LATITUDE_DELTA,
          longitudeDelta: LONGITUDE_DELTA,
        }}
        showsUserLocation={isTracking || isShowingRouteToStart}
        onRegionChangeComplete={handleRegionChange}
      >
        {!isTracking && !isShowingRouteToStart && (
          <Marker.Animated
            ref={markerRef}
            coordinate={curLoc}
            title="Current Location"
          />
        )}

        {routeStart && routeStart.latitude !== 0 && (
          <Marker
            coordinate={routeStart}
            title="Start Location"
            pinColor="#02b337"
          />
        )}

        {destinationCodes.latitude !== 0 && (
          <Marker
            coordinate={destinationCodes}
            title="Destination"
            pinColor="#c21502"
          />
        )}

        {liveToStartRoute.length > 0 && isShowingRouteToStart && (
          <Polyline
            coordinates={liveToStartRoute}
            strokeColor="#04b533"
            strokeWidth={4}
          />
        )}

        {routeCoordinates.length > 0 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#1A73E8"
            strokeWidth={4}
          />
        )}

        {locationsData.map((location, index) => (
          <Marker
            key={location.id}
            coordinate={{ latitude: location.latitude, longitude: location.longitude }}
            onPress={() => {
              setCurrentLocationInfo(location);
              modalizeRef.current?.open();
              setCurrentActiveLocationId(location.id);
            }}
            anchor={{ x: 0.5, y: 1 }}
          >
            <View style={styles.markerContainer}>
              <Image
                source={{ uri: 'https://img.icons8.com/fluency/48/000000/marker.png' }}
                style={styles.markerImage}
              />
              {zoomLevel < 0.02 && (
                <View style={styles.labelContainer}>
                  <Text style={styles.labelText}>{location.title}</Text>
                </View>
              )}
            </View>
          </Marker>
        ))}

        {Object.entries(subRoutes).map(([locationId, routes]) => (
          <React.Fragment key={locationId}>
            {routes.toDestination.length > 0 && (
              <Polyline
                coordinates={routes.toDestination}
                strokeColor="#FF4444"
                strokeWidth={5}
                lineDashPattern={[10, 10]}
              />
            )}
            {routes.fromDestination.length > 0 && (
              <Polyline
                coordinates={routes.fromDestination}
                strokeColor="#9932CC"
                strokeWidth={5}
                lineDashPattern={[10, 10]}
              />
            )}
          </React.Fragment>
        ))}
      </MapView>

      {(isLoading || isTrackingLoading) && (
        <View style={styles.preloaderContainer}>
          <ActivityIndicator size="large" color="#00FF00" />
          <Text style={styles.preloaderText}>
            Finding your perfect route...
          </Text>
        </View>
      )}

      {isRouteLoading && (
        <View style={styles.routeLoadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.routeLoadingText}>
            Searching for your route...
          </Text>
        </View>
      )}

      {(error === 'No locations found around this route' || (!isLoading && locationsData.length === 0)) && (
        <View style={styles.mapErrorOverlay}>
          <Text style={styles.mapErrorText}>No locations found around this route</Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      )}

      <EnhancedWeatherComponent
        latitude={curLoc.latitude}
        longitude={curLoc.longitude}
        isExpanded={isWeatherExpanded}
        onToggle={() => setIsWeatherExpanded(!isWeatherExpanded)}
      />

      <TouchableOpacity
        style={styles.centerButton}
        onPress={focusCurrentLocation}
      >
        <Ionicons name="locate" size={24} color="#000" />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.destinationButton}
        onPress={() => setIsSearchModalVisible(true)}
      >
        <Ionicons name="search" size={24} color="#000" />
      </TouchableOpacity>

      <LocalCarbonFloatingButton
        onPress={handleCarbonButtonPress}
        routeData={getCurrentRouteData()}
        isVisible={true}
        position="bottom-right"
      />

      <LocalCarbonFootprintComponent
        isVisible={isCarbonModalVisible}
        onClose={() => setIsCarbonModalVisible(false)}
        routeData={getCurrentRouteData()}
        onCalculateTrip={(carbonData) => {
          console.log('Trip calculated:', carbonData);
        }}
        initialTab={carbonInitialTab}
      />

      {destination && (
        <TouchableOpacity
          style={styles.openModalButton}
          onPress={() => modalizeRef.current?.open()}
        >
          <Ionicons name="information-circle" size={24} color="#000" />
        </TouchableOpacity>
      )}

      {destination && (
        <TouchableOpacity
          style={[styles.toggleTrackingButton, { backgroundColor: isTracking ? '#FF0000' : '#fff' }]}
          onPress={toggleTracking}
        >
          <Ionicons
            name={isTracking ? 'stop' : 'play'}
            size={24}
            color={isTracking ? '#fff' : '#000'}
          />
          <Text style={[styles.toggleTrackingText, { color: isTracking ? '#fff' : '#000' }]}>
            {isTracking ? 'Stop Tracking' : 'Start Tracking'}
          </Text>
        </TouchableOpacity>
      )}

      {destination && (
        <TouchableOpacity
          style={[styles.routeToStartButton, { backgroundColor: isShowingRouteToStart ? '#FF0000' : '#fff' }]}
          onPress={showRouteToStart}
        >
          <Ionicons
            name={isShowingRouteToStart ? 'eye-off' : 'eye'}
            size={24}
            color={isShowingRouteToStart ? '#fff' : '#000'}
          />
        </TouchableOpacity>
      )}

      <LocationModal
        ref={modalizeRef}
        location={currentLocationInfo}
        onClose={() => {
          setCurrentActiveLocationId(null);
        }}
      />

      <LocationSearchModal
        visible={isSearchModalVisible}
        onClose={() => setIsSearchModalVisible(false)}
        onSubmit={handleSearchSubmit}
      />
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
  routeLoadingContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  routeLoadingText: {
    color: '#fff',
    fontSize: 18,
    marginTop: 10,
  },
  centerButton: {
    position: 'absolute',
    bottom: 50,
    right: 20,
    backgroundColor: '#fff',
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
    backgroundColor: '#fff',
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
    backgroundColor: '#fff',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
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
    marginLeft: 5,
    fontSize: 16,
  },
  routeToStartButton: {
    position: 'absolute',
    bottom: 125,
    left: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5
  },
  routeToStartText: {
    marginLeft: 5,
    fontSize: 16,
  },
  mapErrorOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -150 }, { translateY: -100 }],
    width: 300,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    zIndex: 1000,
  },
  mapErrorText: {
    fontSize: 18,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 15,
  },
  backButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 25,
    elevation: 5,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  markerContainer: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  markerImage: {
    width: 20,
    height: 20,
  },
  labelContainer: {
    position: 'absolute',
    bottom: 45,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  labelText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default VoiceNavigation;