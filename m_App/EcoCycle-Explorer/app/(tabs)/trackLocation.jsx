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
import { Accelerometer, Gyroscope } from 'expo-sensors';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';

const TrackLocation = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { destinationName, destinationLat, destinationLng } = params;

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

  const getUserId = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        sensorDataCollector.setUserId(user.id);
        return user.id;
      }
      return null;
    } catch (error) {
      console.error('Error getting user ID:', error);
      return null;
    }
  };

  const [loading, setLoading] = useState(true);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [directions, setDirections] = useState(null);
  const [distance, setDistance] = useState('');
  const [duration, setDuration] = useState('');
  const [error, setError] = useState(null);
  const mapRef = useRef(null);

  const checkSensors = async () => {
    const isAccelerometerAvailable = await Accelerometer.isAvailableAsync();
    const isGyroscopeAvailable = await Gyroscope.isAvailableAsync();

    console.log('Accelerometer available:', isAccelerometerAvailable);
    console.log('Gyroscope available:', isGyroscopeAvailable);

    if (isAccelerometerAvailable && isGyroscopeAvailable) {
      console.log('Sensors are available, ready to collect data');
    } else {
      console.warn('Some sensors are not available on this device');
    }
  };

  // Tracking state variables
  const [isTracking, setIsTracking] = useState(false);
  const [trackingPath, setTrackingPath] = useState([]);
  const locationSubscription = useRef(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [startTime, setStartTime] = useState(null);
  const timerRef = useRef(null);

  // New state for sensor data visualization
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [sensorDataCount, setSensorDataCount] = useState(0);
  const [lastRoadCondition, setLastRoadCondition] = useState('Unknown');

  // Debug params
  useEffect(() => {
    console.log('Received params:', params);
    console.log('Destination:', destinationName);
    console.log('Lat:', destinationLat);
    console.log('Lng:', destinationLng);

    // Check sensors availability
    checkSensors();

    // Setup sensor data callback with enhanced logging
    sensorDataCollector.setOnDataCollectedCallback((data) => {
      console.log('New sensor reading:', data);
      console.log('Accelerometer:', data.accelerometer);
      console.log('Gyroscope:', data.gyroscope);
      console.log('Location:', data.location);

      setSensorDataCount((prev) => prev + 1);

      // Existing road condition detection logic...
      const accelMagnitude = Math.sqrt(
        Math.pow(data.accelerometer.x, 2) +
          Math.pow(data.accelerometer.y, 2) +
          Math.pow(data.accelerometer.z, 2)
      );

      // Simple threshold-based condition detection (placeholder)
      if (accelMagnitude > 1.5) {
        setLastRoadCondition('Bumpy');
      } else if (accelMagnitude > 1.2) {
        setLastRoadCondition('Rough');
      } else {
        setLastRoadCondition('Smooth');
      }
    });
  }, [params]);

  // Update the useEffect for road condition checking - Comment out API calls
  useEffect(() => {
    // Get user ID when component mounts
    getUserId();

    // COMMENTED OUT: Road condition detection callback that's causing API errors
    // sensorDataCollector.setOnRoadConditionDetectedCallback((pointData) => {
    //   console.log('Road condition detected:', pointData);

    //   // Check if this is a hazardous condition
    //   const hazardousConditions = [
    //     'Potholes Road',
    //     'Bump Road',
    //     'Hazardous Roads (Severe)',
    //   ];

    //   if (hazardousConditions.includes(pointData.condition)) {
    //     setUpcomingHazard({
    //       type: pointData.condition,
    //       distance: 0, // We're already on it
    //     });

    //     // Show alert for hazardous road
    //     Alert.alert(
    //       'Road Condition Alert',
    //       `You are now on a ${pointData.condition.toLowerCase()}. Please proceed with caution.`,
    //       [{ text: 'OK' }],
    //       { cancelable: true }
    //     );
    //   }
    // });

    // COMMENTED OUT: Check for upcoming hazards periodically
    // const checkHazardsInterval = setInterval(async () => {
    //   if (isTracking && currentLocation) {
    //     try {
    //       const nearbyData = await sensorDataCollector.getNearbyRoadConditions(
    //         currentLocation.latitude,
    //         currentLocation.longitude,
    //         100 // Check within 100 meters
    //       );

    //       // Update state with road condition data
    //       setRoadSeverity(nearbyData.severityPercentages);
    //       setWarningLevel(nearbyData.warningLevel);
    //       setDominantCondition(nearbyData.dominantCondition);

    //       // Only show warning if it exists and we haven't shown one recently
    //       if (
    //         nearbyData.warning &&
    //         nearbyData.warningLevel !== 'none' &&
    //         (!upcomingHazard || Date.now() - lastWarningTime > 30000)
    //       ) {
    //         setUpcomingHazard({
    //           type: nearbyData.dominantCondition,
    //           distance: 100,
    //           warningLevel: nearbyData.warningLevel,
    //         });

    //         setLastWarningTime(Date.now());

    //         // Show alert for upcoming hazard with different icons based on severity
    //         Alert.alert(
    //           nearbyData.warningLevel === 'severe'
    //             ? '⚠️ DANGER AHEAD!'
    //             : nearbyData.warningLevel === 'high'
    //             ? '⚠️ Warning!'
    //             : nearbyData.warningLevel === 'medium'
    //             ? '⚠️ Caution!'
    //             : 'ℹ️ Road Info',
    //           nearbyData.warning,
    //           [{ text: 'OK' }],
    //           { cancelable: true }
    //         );
    //       }
    //     } catch (error) {
    //       console.error('Error checking for upcoming hazards:', error);
    //     }
    //   }
    // }, 15000); // Check every 15 seconds (reduced from 30s for more responsive warnings)

    console.log('Road condition checking temporarily disabled');

    return () => {
      // Clean up
      // clearInterval(checkHazardsInterval);
      setUpcomingHazard(null);
    };
  }, [isTracking, currentLocation]);

  // Update the useEffect for checking route dangers - Comment out road segment calls
  useEffect(() => {
    const checkRouteForDangers = async () => {
      if (directions && directions.length > 0) {
        try {
          console.log('Checking route for dangers...');
          console.log('Directions:', directions);

          // Get token for debugging
          const userData = await AsyncStorage.getItem('user');
          const user = userData ? JSON.parse(userData) : null;
          console.log('User authenticated:', !!user?.token);

          // COMMENTED OUT: Road segment API call that's causing errors
          // const danger = await sensorDataCollector.checkRouteDanger(directions);
          // console.log('Route danger check result:', danger);

          // setRouteDanger(danger);

          // If route is dangerous, show warning
          // if (danger.isDangerous) {
          //   Alert.alert(
          //     'Route Warning',
          //     `This route contains ${danger.hazardousPercentage.toFixed(
          //       0
          //     )}% hazardous road conditions. Consider an alternative path.`,
          //     [{ text: 'OK' }]
          //   );
          // }

          console.log('Route danger checking temporarily disabled');
        } catch (error) {
          console.error('Error checking route danger:', error);
        }
      }
    };

    checkRouteForDangers();
  }, [directions]);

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
          // Still try to show destination if we have coordinates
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
        // Still try to show destination if we have coordinates
        if (destinationLat && destinationLng) {
          setTimeout(() => {
            centerMapOnDestination();
          }, 1000);
        }
      }

      // Setup sensor data callback
      sensorDataCollector.setOnDataCollectedCallback((data) => {
        setSensorDataCount((prev) => prev + 1);

        // Simulate road condition detection (will be replaced by ML model)
        const accelMagnitude = Math.sqrt(
          Math.pow(data.accelerometer.x, 2) +
            Math.pow(data.accelerometer.y, 2) +
            Math.pow(data.accelerometer.z, 2)
        );

        // Simple threshold-based condition detection (placeholder)
        if (accelMagnitude > 1.5) {
          setLastRoadCondition('Bumpy');
        } else if (accelMagnitude > 1.2) {
          setLastRoadCondition('Rough');
        } else {
          setLastRoadCondition('Smooth');
        }
      });

      // Cleanup function
      return () => {
        if (locationSubscription.current) {
          locationSubscription.current.remove();
        }
        if (timerRef.current) {
          clearInterval(timerRef.current);
        }
        sensorDataCollector.stopCollection();
      };
    })();
  }, [destinationLat, destinationLng]);

  // Start tracking function
  const startTracking = async () => {
    try {
      setUpcomingHazard(null);

      console.log('Starting sensor data collection...');
      sensorDataCollector.startCollection();
      console.log('Sensor data collection started');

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
          distanceInterval: 10, // Update every 10 meters
          timeInterval: 5000, // Or at least every 5 seconds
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

          // Add location data to sensor readings
          sensorDataCollector.addLocationData(newCoordinate);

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
    } catch (err) {
      Alert.alert('Error', 'Failed to start tracking: ' + err.message);
    }
  };

  // Stop tracking function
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
          onPress: () => {
            if (locationSubscription.current) {
              locationSubscription.current.remove();
              locationSubscription.current = null;
            }

            if (timerRef.current) {
              clearInterval(timerRef.current);
              timerRef.current = null;
            }

            // Stop sensor data collection and get the collected data
            const sensorData = sensorDataCollector.stopCollection();
            console.log(`Collected ${sensorData.length} sensor readings`);

            setIsTracking(false);

            // Show journey summary
            Alert.alert(
              'Journey Complete',
              `You've completed your journey!\nDistance: ${calculateDistance(
                trackingPath
              )} km\nTime: ${formatTime(elapsedTime)}\nSensor readings: ${
                sensorData.length
              }`,
              [{ text: 'OK' }]
            );

            // Reset timer
            setElapsedTime(0);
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

      // Use walking mode which is more widely available
      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${startLat},${startLng}&destination=${destLat},${destLng}&mode=walking&key=${GOOGLE_MAP_KEY}`;
      console.log('Request URL:', url);

      const response = await fetch(url);
      const data = await response.json();

      console.log('API Response status:', data.status);

      if (data.status === 'OK') {
        // Decode polyline points
        const points = decodePolyline(data.routes[0].overview_polyline.points);
        setDirections(points);

        // Get distance and duration
        const route = data.routes[0].legs[0];
        setDistance(route.distance.text);
        setDuration(route.duration.text);

        // Fit map to show the entire route
        fitMapToCoordinates([
          { latitude: startLat, longitude: startLng },
          { latitude: destLat, longitude: destLng },
          ...points,
        ]);
      } else {
        console.error('Directions API error:', data);
        // If directions fail, at least center on destination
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
      // If fetch fails, at least center on destination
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

  // Update the renderHazardWarning function to show different styles based on severity
  const renderHazardWarning = () => {
    if (!upcomingHazard) return null;

    // Determine colors based on warning level
    const getWarningColors = () => {
      switch (upcomingHazard.warningLevel) {
        case 'severe':
          return ['#FF0000', '#CC0000']; // Red gradient
        case 'high':
          return ['#FF9500', '#FF6A00']; // Orange gradient
        case 'medium':
          return ['#FFCC00', '#FFB100']; // Yellow gradient
        case 'low':
          return ['#4CAF50', '#2E7D32']; // Green gradient
        default:
          return ['#FF9500', '#FF6A00']; // Default orange
      }
    };

    // Determine icon based on warning level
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

  // Add a new component to show road condition statistics
  const RoadConditionStats = () => {
    if (!isTracking) return null;

    return (
      <View style={styles.roadStatsContainer}>
        <ThemedText style={styles.roadStatsTitle}>
          Road Condition (Next 100m)
        </ThemedText>
        <View style={styles.roadStatsBar}>
          <View
            style={[
              styles.roadStatsSegment,
              styles.roadStatsSmooth,
              { flex: roadSeverity.low / 100 },
            ]}
          />
          <View
            style={[
              styles.roadStatsSegment,
              styles.roadStatsMedium,
              { flex: roadSeverity.medium / 100 },
            ]}
          />
          <View
            style={[
              styles.roadStatsSegment,
              styles.roadStatsRough,
              { flex: roadSeverity.high / 100 },
            ]}
          />
        </View>
        <View style={styles.roadStatsLegend}>
          <View style={styles.roadStatsLegendItem}>
            <View
              style={[styles.roadStatsLegendColor, styles.roadStatsSmooth]}
            />
            <ThemedText style={styles.roadStatsLegendText}>
              Smooth ({Math.round(roadSeverity.low)}%)
            </ThemedText>
          </View>
          <View style={styles.roadStatsLegendItem}>
            <View
              style={[styles.roadStatsLegendColor, styles.roadStatsMedium]}
            />
            <ThemedText style={styles.roadStatsLegendText}>
              Medium ({Math.round(roadSeverity.medium)}%)
            </ThemedText>
          </View>
          <View style={styles.roadStatsLegendItem}>
            <View
              style={[styles.roadStatsLegendColor, styles.roadStatsRough]}
            />
            <ThemedText style={styles.roadStatsLegendText}>
              Rough ({Math.round(roadSeverity.high)}%)
            </ThemedText>
          </View>
        </View>
      </View>
    );
  };

  // Add this to render route danger warning
  const renderRouteDangerWarning = () => {
    if (!routeDanger || !routeDanger.isDangerous) return null;

    return (
      <View style={styles.routeDangerWarning}>
        <Ionicons name="alert-circle" size={24} color="#FF4500" />
        <ThemedText style={styles.routeDangerText}>
          {`This route has ${routeDanger.hazardousPercentage.toFixed(
            0
          )}% hazardous roads`}
        </ThemedText>
      </View>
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

            {/* Show tracking path if tracking is active */}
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

        {/* Sensor data and speed display */}
        {isTracking && (
          <View style={styles.sensorDataContainer}>
            <View style={styles.speedometer}>
              <ThemedText style={styles.speedValue}>{currentSpeed}</ThemedText>
              <ThemedText style={styles.speedUnit}>km/h</ThemedText>
            </View>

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
                Readings: {sensorDataCount}
              </ThemedText>
              <ThemedText style={styles.dataStatsText}>
                Time: {formatTime(elapsedTime)}
              </ThemedText>
            </View>
          </View>
        )}

        {/* Road condition statistics */}
        {isTracking && <RoadConditionStats />}

        {/* Tracking indicator */}
        {isTracking && (
          <View style={styles.trackingIndicator}>
            <Ionicons name="navigate-circle" size={18} color="#FF9500" />
            <ThemedText style={styles.trackingText}>
              Tracking: {formatTime(elapsedTime)}
            </ThemedText>
          </View>
        )}

        {/* Start/Stop Tracking Button */}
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
                {isTracking ? 'Stop' : 'Start'} Tracking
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
            // Center on destination when map is ready
            if (destinationLat && destinationLng) {
              setTimeout(() => {
                centerMapOnDestination();
              }, 1000);
            }
          }}
        >
          {/* Current location marker */}
          <Marker
            coordinate={currentLocation}
            title="Your Location"
            pinColor="blue"
          />

          {/* Destination marker */}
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
          {/* Route polyline */}
          {directions && directions.length > 0 && (
            <Polyline
              coordinates={directions}
              strokeWidth={5}
              strokeColor="#0066ff"
            />
          )}

          {/* Show tracking path if tracking is active */}
          {isTracking && trackingPath.length > 1 && (
            <Polyline
              coordinates={trackingPath}
              strokeWidth={5}
              strokeColor="#FF9500"
            />
          )}
        </MapView>
      )}

      {/* Sensor data and speed display */}
      {isTracking && (
        <View style={styles.sensorDataContainer}>
          <View style={styles.speedometer}>
            <ThemedText style={styles.speedValue}>{currentSpeed}</ThemedText>
            <ThemedText style={styles.speedUnit}>km/h</ThemedText>
          </View>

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
              Readings: {sensorDataCount}
            </ThemedText>
            <ThemedText style={styles.dataStatsText}>
              Time: {formatTime(elapsedTime)}
            </ThemedText>
          </View>
        </View>
      )}

      {/* Road condition statistics */}
      {isTracking && <RoadConditionStats />}

      {/* Navigation info panel */}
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
      {!isTracking && renderRouteDangerWarning()}

      {/* Floating Action Button for Start/Stop Tracking */}
      {currentLocation && (
        <TouchableOpacity
          style={[styles.floatingActionButton, isTracking && styles.stopButton]}
          onPress={isTracking ? stopTracking : startTracking}
        >
          <Ionicons
            name={isTracking ? 'stop-circle' : 'navigate'}
            size={28}
            color="#fff"
          />
        </TouchableOpacity>
      )}

      {/* Back button */}
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color="#fff" />
      </TouchableOpacity>
    </ThemedView>
  );
};

export default TrackLocation;
