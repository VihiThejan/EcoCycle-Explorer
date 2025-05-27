import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Alert,
  Text,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { GOOGLE_MAP_KEY } from '@/components/api/GOOGLE_MAP_KEY';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Colors } from '@/constants/Colors';
import { styles } from '@/styles/trackLocationStyles';
import sensorDataCollector from '@/utils/sensorDataCollector';
import sensorDiagnosticsService from '@/services/sensorDiagnosticsService';
import rideTrackingService from '@/services/rideTrackingService';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/contexts/AuthContext';

const TrackLocation = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { destinationName, destinationLat, destinationLng } = params;
  const { user } = useAuth();

  const [upcomingHazard, setUpcomingHazard] = useState(null);
  const [routeDanger, setRouteDanger] = useState(null);
  const [lastWarningTime, setLastWarningTime] = useState(0);
  const [roadSeverity, setRoadSeverity] = useState({
    low: 0,
    medium: 0,
    high: 0,
  });
  const [warningLevel, setWarningLevel] = useState('none');
  const [dominantCondition, setDominantCondition] = useState('Unknown');

  const onPressLocation = () => {
    router.push({
      pathname: '/VoiceNavigation',
    });
  };

  const [loading, setLoading] = useState(true);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [directions, setDirections] = useState(null);
  const [distance, setDistance] = useState('');
  const [duration, setDuration] = useState('');
  const [error, setError] = useState(null);
  const mapRef = useRef(null);

  // Enhanced tracking state variables
  const [isTracking, setIsTracking] = useState(false);
  const [trackingPath, setTrackingPath] = useState([]);
  const locationSubscription = useRef(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [startTime, setStartTime] = useState(null);
  const timerRef = useRef(null);

  // New state for ride tracking and segmentation
  const [currentRide, setCurrentRide] = useState(null);
  const [segmentCount, setSegmentCount] = useState(0);
  const [totalDistance, setTotalDistance] = useState(0);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [sensorDataCount, setSensorDataCount] = useState(0);
  const [lastRoadCondition, setLastRoadCondition] = useState('Unknown');

  // 🆕 Add sensor diagnostics state
  const [sensorStatus, setSensorStatus] = useState({
    accelerometer: { status: 'Unknown', available: false },
    gyroscope: { status: 'Unknown', available: false },
    overall: { healthy: false }
  });
  const [showSensorDebug, setShowSensorDebug] = useState(false);

  // 🆕 Add ref to track if cleanup has been called
  const hasCleanedUp = useRef(false);

  // Get device ID
  const getDeviceId = async () => {
    try {
      let deviceId = await AsyncStorage.getItem('deviceId');
      if (!deviceId) {
        deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await AsyncStorage.setItem('deviceId', deviceId);
      }
      return deviceId;
    } catch (error) {
      console.error('Error getting device ID:', error);
      return `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
  };

  // Debug params
  useEffect(() => {
    console.log('Received params:', params);
    console.log('Destination:', destinationName);
    console.log('Lat:', destinationLat);
    console.log('Lng:', destinationLng);

    // Setup sensor data callback
    sensorDataCollector.setOnDataCollectedCallback((data) => {
      setSensorDataCount((prev) => prev + 1);

      // Simple road condition detection (placeholder)
      const accelMagnitude = Math.sqrt(
        Math.pow(data.accelerometer.x, 2) +
          Math.pow(data.accelerometer.y, 2) +
          Math.pow(data.accelerometer.z, 2)
      );

      if (accelMagnitude > 1.5) {
        setLastRoadCondition('Bumpy');
      } else if (accelMagnitude > 1.2) {
        setLastRoadCondition('Rough');
      } else {
        setLastRoadCondition('Smooth');
      }
    });

    // Setup segment creation callback
    sensorDataCollector.setOnSegmentCreatedCallback((segmentData) => {
      setSegmentCount((prev) => prev + 1);
      setTotalDistance((prev) => prev + segmentData.distance_meters);
      console.log('New segment created:', segmentData.distance_meters.toFixed(2), 'meters');
    });

    // Set user and device info
    if (user) {
      sensorDataCollector.setUserId(user.id);
      getDeviceId().then(deviceId => {
        sensorDataCollector.setDeviceId(deviceId);
      });
    }

    // Cleanup function
    return () => {
      if (hasCleanedUp.current) {
        console.log('⚠️ Cleanup already performed, skipping...');
        return;
      }
      
      hasCleanedUp.current = true;
      console.log('🧹 Component cleanup triggered');
      
      if (locationSubscription.current) {
        locationSubscription.current.remove();
        locationSubscription.current = null;
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      
      // Only stop if currently collecting
      if (sensorDataCollector.getIsCollecting()) {
        console.log('🛑 Stopping sensor collection from cleanup');
        sensorDataCollector.stopCollection();
      }
      
      sensorDiagnosticsService.stopDiagnostics();
    };
  }, [params, user]);

  // Add centerMapOnDestination function
  const centerMapOnDestination = () => {
    if (mapRef.current && destinationLat && destinationLng) {
      const destLat = parseFloat(destinationLat);
      const destLng = parseFloat(destinationLng);
      
      console.log('Centering map on destination:', destLat, destLng);
      
      mapRef.current.animateToRegion({
        latitude: destLat,
        longitude: destLng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 1000);
    }
  };

  // Update the useEffect for location and directions
  useEffect(() => {
    (async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setError('Permission to access location was denied');
          setLoading(false);
          if (destinationLat && destinationLng) {
            setTimeout(() => {
              centerMapOnDestination();
            }, 1000);
          }
          return;
        }

        let location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Highest,
        });

        setCurrentLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          speed: location.coords.speed,
          altitude: location.coords.altitude,
          accuracy: location.coords.accuracy,
        });

        // If we have a destination, fetch directions
        if (destinationLat && destinationLng) {
          fetchDirections(
            location.coords.latitude,
            location.coords.longitude,
            parseFloat(destinationLat),
            parseFloat(destinationLng)
          );
        } else {
          setLoading(false);
        }
      } catch (err) {
        setError('Failed to get location: ' + err.message);
        setLoading(false);
        if (destinationLat && destinationLng) {
          setTimeout(() => {
            centerMapOnDestination();
          }, 1000);
        }
      }
    })();
  }, [destinationLat, destinationLng]);

  // Enhanced start tracking function with ride creation
  const startTracking = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!user) {
        Alert.alert('Error', 'User not authenticated');
        return;
      }

      console.log('🚀 Starting enhanced ride tracking with sensor diagnostics...');

      // Run sensor test before starting
      try {
        const sensorTestResults = await sensorDiagnosticsService.runSensorTest();
        console.log('🧪 Sensor test results:', sensorTestResults);
        
        // Show warnings if any issues detected
        const errorRecommendations = sensorTestResults.recommendations.filter(r => r.level === 'error');
        const warningRecommendations = sensorTestResults.recommendations.filter(r => r.level === 'warning');
        
        if (errorRecommendations.length > 0) {
          Alert.alert(
            'Sensor Error',
            errorRecommendations.map(r => r.message).join('\n'),
            [
              { text: 'Cancel', style: 'cancel', onPress: () => setLoading(false) },
              { text: 'Continue Anyway', onPress: () => continueWithTracking() }
            ]
          );
          return;
        }
        
        if (warningRecommendations.length > 0) {
          Alert.alert(
            'Sensor Warning',
            warningRecommendations.map(r => r.message).join('\n') + '\n\nDo you want to continue?',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => setLoading(false) },
              { text: 'Continue', onPress: () => continueWithTracking() }
            ]
          );
          return;
        }
        
        // If no issues, continue with tracking
        await continueWithTracking();
        
      } catch (sensorError) {
        console.error('❌ Sensor test failed:', sensorError);
        Alert.alert(
          'Sensor Test Failed',
          'Unable to verify sensor status. Continue anyway?',
          [
            { text: 'Cancel', style: 'cancel', onPress: () => setLoading(false) },
            { text: 'Continue', onPress: () => continueWithTracking() }
          ]
        );
        return;
      }

    } catch (err) {
      console.error('Error starting tracking:', err);
      Alert.alert('Error', 'Failed to start tracking: ' + err.message);
      setLoading(false);
    }
  };

  // 🆕 Continue with tracking after sensor verification
  const continueWithTracking = async () => {
    try {
      // Get device ID
      const deviceId = await getDeviceId();

      // Create ride in backend
      const startLocation = {
        name: 'Current Location',
        lat: currentLocation.latitude,
        lon: currentLocation.longitude
      };

      const destination = destinationLat && destinationLng ? {
        name: destinationName || 'Destination',
        lat: parseFloat(destinationLat),
        lon: parseFloat(destinationLng)
      } : null;

      const ride = await rideTrackingService.startRide(
        user.id,
        deviceId,
        startLocation,
        destination
      );

      setCurrentRide(ride);
      sensorDataCollector.setCurrentRideId(ride._id);

      // Start sensor collection with enhanced error handling
      await sensorDataCollector.startCollection();
      console.log('✅ Sensor data collection started successfully');

      // Start sensor diagnostics monitoring
      sensorDiagnosticsService.startDiagnostics((diagnostics) => {
        setSensorStatus(sensorDiagnosticsService.getFormattedStatus());
      });

      // Request background location permissions for better tracking
      const { status: backgroundStatus } =
        await Location.requestBackgroundPermissionsAsync();
      if (backgroundStatus !== 'granted') {
        Alert.alert(
          'Limited Tracking',
          'Background location permission not granted. Tracking will only work when the app is open.'
        );
      }

      // Initialize tracking path with current location
      if (currentLocation) {
        setTrackingPath([currentLocation]);
      }

      // Start timer
      setStartTime(new Date());
      timerRef.current = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);

      // Subscribe to location updates
      locationSubscription.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 5, // Update every 5 meters
          timeInterval: 2000, // Or at least every 2 seconds
        },
        (location) => {
          const newCoordinate = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            speed: location.coords.speed,
            altitude: location.coords.altitude,
            accuracy: location.coords.accuracy,
          };

          // Update current speed (convert from m/s to km/h)
          if (location.coords.speed) {
            setCurrentSpeed((location.coords.speed * 3.6).toFixed(1));
          }

          setCurrentLocation(newCoordinate);
          setTrackingPath((prevPath) => [...prevPath, newCoordinate]);

          // Add GPS data to sensor collector for segmentation
          sensorDataCollector.addGpsPoint(newCoordinate);

          // Center map on user's current location
          if (mapRef.current) {
            mapRef.current.animateToRegion({
              ...newCoordinate,
              latitudeDelta: 0.005,
              longitudeDelta: 0.005,
            });
          }
        }
      );

      setIsTracking(true);
      console.log('🎉 Ride tracking started successfully');

    } catch (err) {
      console.error('Error in continueWithTracking:', err);
      Alert.alert('Error', 'Failed to start tracking: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Enhanced stop tracking function with ride completion
  const stopTracking = () => {
    Alert.alert(
      'Stop Tracking',
      'Are you sure you want to stop tracking your journey?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Stop',
          onPress: async () => {
            try {
              // Prevent cleanup from running
              hasCleanedUp.current = true;
              
              if (locationSubscription.current) {
                locationSubscription.current.remove();
                locationSubscription.current = null;
              }

              if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
              }

              // Stop sensor diagnostics
              sensorDiagnosticsService.stopDiagnostics();

              // Stop sensor data collection only if currently collecting
              let collectionSummary = null;
              if (sensorDataCollector.getIsCollecting()) {
                console.log('🛑 Stopping sensor collection from user action');
                collectionSummary = sensorDataCollector.stopCollection();
                console.log('📊 Collection summary:', collectionSummary);
              } else {
                console.log('⚠️ Sensor collection not active, getting last summary');
                collectionSummary = sensorDataCollector.getLastStopSummary();
              }

              // Complete the ride in backend
              if (currentRide) {
                try {
                  await rideTrackingService.completeRide();
                  console.log('✅ Ride completed in backend');
                } catch (rideError) {
                  console.error('❌ Failed to complete ride:', rideError);
                }
              }

              setIsTracking(false);

              // Enhanced journey summary with sensor status - with null check
              const sensorStatusText = collectionSummary?.sensorStatus ? 
                `\nSensors: Accelerometer ${collectionSummary.sensorStatus.accelerometer ? '✅' : '❌'}, Gyroscope ${collectionSummary.sensorStatus.gyroscope ? '✅' : '❌'}` : 
                '\nSensor status: Unknown';

              Alert.alert(
                'Journey Complete! 🎉',
                `Distance: ${(totalDistance / 1000).toFixed(2)} km\n` +
                `Time: ${formatTime(elapsedTime)}\n` +
                `Segments: ${segmentCount}\n` +
                `Sensor readings: ${sensorDataCount}${sensorStatusText}`,
                [{ text: 'OK' }]
              );

              // Reset tracking state
              setElapsedTime(0);
              setSegmentCount(0);
              setTotalDistance(0);
              setSensorDataCount(0);
              setCurrentRide(null);
              setSensorStatus({
                accelerometer: { status: 'Unknown', available: false },
                gyroscope: { status: 'Unknown', available: false },
                overall: { healthy: false }
              });
            } catch (error) {
              console.error('Error stopping tracking:', error);
              Alert.alert('Error', 'Failed to complete ride properly');
            }
          },
          style: 'destructive',
        },
      ]
    );
  };

  // Helper function to calculate distance from path
  const calculateDistance = (path) => {
    if (!path || path.length < 2) return '0.0';

    let totalDistance = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const lat1 = path[i].latitude;
      const lon1 = path[i].longitude;
      const lat2 = path[i + 1].latitude;
      const lon2 = path[i + 1].longitude;

      // Haversine formula to calculate distance between two points
      const R = 6371; // Radius of the earth in km
      const dLat = deg2rad(lat2 - lat1);
      const dLon = deg2rad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) *
          Math.cos(deg2rad(lat2)) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c; // Distance in km

      totalDistance += distance;
    }

    return totalDistance.toFixed(2);
  };

  const deg2rad = (deg) => {
    return deg * (Math.PI / 180);
  };

  // Format seconds to MM:SS
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds
      .toString()
      .padStart(2, '0')}`;
  };

  // Update the fetchDirections function
  const fetchDirections = async (startLat, startLng, destLat, destLng) => {
    try {
      console.log('Fetching directions from:', startLat, startLng);
      console.log('To:', destLat, destLng);

      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${startLat},${startLng}&destination=${destLat},${destLng}&mode=walking&key=${GOOGLE_MAP_KEY}`;
      console.log('Request URL:', url);

      const response = await fetch(url);
      const data = await response.json();

      console.log('API Response status:', data.status);

      if (data.status === 'OK') {
        const points = decodePolyline(data.routes[0].overview_polyline.points);
        setDirections(points);

        const route = data.routes[0].legs[0];
        setDistance(route.distance.text);
        setDuration(route.duration.text);

        fitMapToCoordinates([
          { latitude: startLat, longitude: startLng },
          { latitude: destLat, longitude: destLng },
          ...points,
        ]);
      } else {
        console.error('Directions API error:', data);
        centerMapOnDestination();
        
        if (data.status === 'ZERO_RESULTS') {
          setError('No route found between these locations. Try a closer destination.');
        } else if (data.status === 'INVALID_REQUEST') {
          setError('Invalid request. Please check the destination coordinates.');
        } else {
          setError('Directions request failed: ' + data.status + (data.error_message ? ' - ' + data.error_message : ''));
        }
      }
    } catch (err) {
      console.error('Fetch error:', err);
      centerMapOnDestination();
      setError('Error fetching directions: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Decode Google Maps polyline
  const decodePolyline = (encoded) => {
    if (!encoded) return [];

    const points = [];
    let index = 0,
      lat = 0,
      lng = 0;

    while (index < encoded.length) {
      let b,
        shift = 0,
        result = 0;

      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);

      const dlat = result & 1 ? ~(result >> 1) : result >> 1;
      lat += dlat;

      shift = 0;
      result = 0;

      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);

      const dlng = result & 1 ? ~(result >> 1) : result >> 1;
      lng += dlng;

      points.push({
        latitude: lat / 1e5,
        longitude: lng / 1e5,
      });
    }

    return points;
  };

  // Render enhanced tracking stats
  const renderTrackingStats = () => {
    if (!isTracking) return null;

    return (
      <View style={styles.trackingStatsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{currentSpeed}</Text>
          <Text style={styles.statLabel}>km/h</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{segmentCount}</Text>
          <Text style={styles.statLabel}>Segments</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{(totalDistance / 1000).toFixed(1)}</Text>
          <Text style={styles.statLabel}>km</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{formatTime(elapsedTime)}</Text>
          <Text style={styles.statLabel}>Time</Text>
        </View>
      </View>
    );
  };

  const renderHazardWarning = () => {
    if (!upcomingHazard) return null;

    const getWarningColors = () => {
      switch (upcomingHazard.warningLevel) {
        case 'severe':
          return ['#FF0000', '#CC0000'];
        case 'high':
          return ['#FF9500', '#FF6A00'];
        case 'medium':
          return ['#FFCC00', '#FFB100'];
        case 'low':
          return ['#4CAF50', '#2E7D32'];
        default:
          return ['#FF9500', '#FF6A00'];
      }
    };

    const getWarningIcon = () => {
      switch (upcomingHazard.warningLevel) {
        case 'severe':
          return 'alert-circle';
        case 'high':
          return 'warning';
        case 'medium':
          return 'information-circle';
        case 'low':
          return 'information';
        default:
          return 'warning';
      }
    };

    return (
      <LinearGradient
        colors={getWarningColors()}
        style={styles.hazardWarning}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <Ionicons name={getWarningIcon()} size={24} color="#FFFFFF" />
        <ThemedText style={styles.hazardText}>
          {upcomingHazard.distance > 0
            ? `${upcomingHazard.type} ahead in ${upcomingHazard.distance}m`
            : `${upcomingHazard.type} detected`}
        </ThemedText>
      </LinearGradient>
    );
  };

  // Fit map to show all coordinates
  const fitMapToCoordinates = (coordinates) => {
    if (mapRef.current && coordinates.length > 0) {
      mapRef.current.fitToCoordinates(coordinates, {
        edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
        animated: true,
      });
    }
  };

  // 🆕 Render sensor status indicator
  const renderSensorStatus = () => {
    if (!isTracking) return null;

    const getStatusColor = (sensor) => {
      if (!sensor.available) return '#F44336'; // Red
      if (sensor.status.includes('Not Active')) return '#FF9800'; // Orange
      if (sensor.status.includes('No Movement')) return '#FFC107'; // Yellow
      return '#4CAF50'; // Green
    };

    return (
      <TouchableOpacity 
        style={styles.sensorStatusContainer}
        onPress={() => setShowSensorDebug(!showSensorDebug)}
      >
        <View style={styles.sensorStatusRow}>
          <View style={styles.sensorIndicator}>
            <View style={[styles.sensorDot, { backgroundColor: getStatusColor(sensorStatus.accelerometer) }]} />
            <Text style={styles.sensorLabel}>ACC</Text>
          </View>
          
          <View style={styles.sensorIndicator}>
            <View style={[styles.sensorDot, { backgroundColor: getStatusColor(sensorStatus.gyroscope) }]} />
            <Text style={styles.sensorLabel}>GYRO</Text>
          </View>
          
          <Ionicons 
            name={showSensorDebug ? "chevron-up" : "chevron-down"} 
            size={16} 
            color="#666" 
          />
        </View>
        
        {showSensorDebug && (
          <View style={styles.sensorDebugInfo}>
            <Text style={styles.debugText}>
              Accelerometer: {sensorStatus.accelerometer.status}
            </Text>
            <Text style={styles.debugText}>
              Gyroscope: {sensorStatus.gyroscope.status}
            </Text>
            <Text style={styles.debugText}>
              System: {sensorStatus.overall.healthy ? 'Healthy' : 'Issues Detected'}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  // If no destination is provided, show a default map
  if (!destinationLat || !destinationLng) {
    return (
      <ThemedView style={styles.container}>
        {currentLocation ? (
          <MapView
            ref={mapRef}
            style={styles.map}
            provider={PROVIDER_GOOGLE}
            initialRegion={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }}
            showsUserLocation
          >
            <Marker
              coordinate={currentLocation}
              title="Your Location"
              pinColor="blue"
            />

            {isTracking && trackingPath.length > 1 && (
              <Polyline
                coordinates={trackingPath}
                strokeWidth={5}
                strokeColor="#FF9500"
              />
            )}
          </MapView>
        ) : (
          <ActivityIndicator size="large" color={Colors.light.tint} />
        )}

        {renderTrackingStats()}

        {isTracking && (
          <View style={styles.sensorDataContainer}>
            <View style={styles.roadConditionIndicator}>
              <Ionicons
                name={
                  lastRoadCondition === 'Bumpy'
                    ? 'warning'
                    : lastRoadCondition === 'Rough'
                    ? 'alert-circle'
                    : 'checkmark-circle'
                }
                size={24}
                color={
                  lastRoadCondition === 'Bumpy'
                    ? '#FFA500'
                    : lastRoadCondition === 'Rough'
                    ? '#FF4500'
                    : '#4CAF50'
                }
              />
              <ThemedText style={styles.roadConditionText}>
                {lastRoadCondition} Road
              </ThemedText>
            </View>

            <View style={styles.dataStats}>
              <ThemedText style={styles.dataStatsText}>
                Sensor readings: {sensorDataCount}
              </ThemedText>
            </View>
          </View>
        )}

        {isTracking && (
          <View style={styles.trackingIndicator}>
            <Ionicons name="navigate-circle" size={18} color="#FF9500" />
            <ThemedText style={styles.trackingText}>
              Tracking: {formatTime(elapsedTime)}
            </ThemedText>
          </View>
        )}

        {currentLocation && (
          <View style={styles.startButtonContainer}>
            <TouchableOpacity
              style={[styles.startButton, isTracking && styles.stopButton]}
              onPress={isTracking ? stopTracking : startTracking}
            >
              <Ionicons
                name={isTracking ? 'stop-circle' : 'play-circle'}
                size={24}
                color="#fff"
              />
              <ThemedText style={styles.startButtonText}>
                {isTracking ? 'Stop' : 'Start'} Ride
              </ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {isTracking && renderHazardWarning()}

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.destinationButton}
          onPress={onPressLocation}
        >
          <Ionicons name="headset" size={24} color="#fff"/>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  if (loading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <ThemedText style={styles.loadingText}>
          Loading directions...
        </ThemedText>
      </ThemedView>
    );
  }

  if (error) {
    return (
      <ThemedView style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={50} color="red" />
        <ThemedText style={styles.errorText}>{error}</ThemedText>
        <TouchableOpacity style={styles.button} onPress={() => router.back()}>
          <ThemedText style={styles.buttonText}>Go Back</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      {currentLocation && (
        <MapView
          ref={mapRef}
          style={styles.map}
          provider={PROVIDER_GOOGLE}
          initialRegion={{
            latitude: destinationLat ? parseFloat(destinationLat) : currentLocation.latitude,
            longitude: destinationLng ? parseFloat(destinationLng) : currentLocation.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          showsUserLocation
          onMapReady={() => {
            if (destinationLat && destinationLng) {
              setTimeout(() => {
                centerMapOnDestination();
              }, 1000);
            }
          }}
        >
          <Marker
            coordinate={currentLocation}
            title="Your Location"
            pinColor="blue"
          />

          {destinationLat && destinationLng && (
            <Marker
              coordinate={{
                latitude: parseFloat(destinationLat),
                longitude: parseFloat(destinationLng),
              }}
              title={destinationName || 'Destination'}
              pinColor="red"
            />
          )}

          {directions && directions.length > 0 && (
            <Polyline
              coordinates={directions}
              strokeWidth={5}
              strokeColor="#0066ff"
            />
          )}

          {isTracking && trackingPath.length > 1 && (
            <Polyline
              coordinates={trackingPath}
              strokeWidth={5}
              strokeColor="#FF9500"
            />
          )}
        </MapView>
      )}

           {renderTrackingStats()}

      {isTracking && (
        <View style={styles.sensorDataContainer}>
          <View style={styles.roadConditionIndicator}>
            <Ionicons
              name={
                lastRoadCondition === 'Bumpy'
                  ? 'warning'
                  : lastRoadCondition === 'Rough'
                  ? 'alert-circle'
                  : 'checkmark-circle'
              }
              size={24}
              color={
                lastRoadCondition === 'Bumpy'
                  ? '#FFA500'
                  : lastRoadCondition === 'Rough'
                  ? '#FF4500'
                  : '#4CAF50'
              }
            />
            <ThemedText style={styles.roadConditionText}>
              {lastRoadCondition} Road
            </ThemedText>
          </View>

          <View style={styles.dataStats}>
            <ThemedText style={styles.dataStatsText}>
              Sensor readings: {sensorDataCount}
            </ThemedText>
          </View>
        </View>
      )}

      {distance && duration && (
        <View style={styles.infoPanel}>
          <View style={styles.destinationInfo}>
            <Ionicons name="location" size={24} color={Colors.light.tint} />
            <ThemedText style={styles.destinationText}>
              {destinationName || 'Destination'}
            </ThemedText>
          </View>

          <View style={styles.routeInfo}>
            <View style={styles.infoItem}>
              <Ionicons name="walk" size={20} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>{distance}</ThemedText>
            </View>
            <View style={styles.infoItem}>
              <Ionicons name="time" size={20} color={Colors.light.tint} />
              <ThemedText style={styles.infoText}>{duration}</ThemedText>
            </View>
          </View>
        </View>
      )}

      {isTracking && renderHazardWarning()}
      {isTracking && renderSensorStatus()}

      {currentLocation && (
        <TouchableOpacity
          style={[styles.floatingActionButton, isTracking && styles.stopButton]}
          onPress={isTracking ? stopTracking : startTracking}
          disabled={loading}
        >
          <Ionicons
            name={isTracking ? 'stop-circle' : 'navigate'}
            size={28}
            color="#fff"
          />
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color="#fff" />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.destinationButton}
        onPress={onPressLocation}
      >
        <Ionicons name="headset" size={24} color="#fff"/>
      </TouchableOpacity>
    </ThemedView>
  );
};

export default TrackLocation;
