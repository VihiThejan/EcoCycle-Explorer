import React, { useState, useEffect, useRef } from 'react';
import { View, TouchableOpacity, ActivityIndicator, Dimensions, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { GOOGLE_MAP_KEY } from '@/components/api/GOOGLE_MAP_KEY';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Colors } from '@/constants/Colors';
import { styles } from '@/styles/trackLocationStyles';

const TrackLocation = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { destinationName, destinationLat, destinationLng } = params;
  
  const [loading, setLoading] = useState(true);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [directions, setDirections] = useState(null);
  const [distance, setDistance] = useState('');
  const [duration, setDuration] = useState('');
  const [error, setError] = useState(null);
  const mapRef = useRef(null);
  
  // New state variables for tracking
  const [isTracking, setIsTracking] = useState(false);
  const [trackingPath, setTrackingPath] = useState([]);
  const locationSubscription = useRef(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [startTime, setStartTime] = useState(null);
  const timerRef = useRef(null);

  // Debug params
  useEffect(() => {
    console.log("Received params:", params);
    console.log("Destination:", destinationName);
    console.log("Lat:", destinationLat);
    console.log("Lng:", destinationLng);
  }, [params]);

  // Get current location
  useEffect(() => {
    (async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setError('Permission to access location was denied');
          setLoading(false);
          return;
        }

        let location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Highest,
        });
        
        setCurrentLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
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
      }
    })();
    
    // Cleanup function
    return () => {
      if (locationSubscription.current) {
        locationSubscription.current.remove();
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [destinationLat, destinationLng]);

  // Start tracking function
  const startTracking = async () => {
    try {
      // Request background location permissions for better tracking
      const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
      if (backgroundStatus !== 'granted') {
        Alert.alert(
          "Limited Tracking",
          "Background location permission not granted. Tracking will only work when the app is open."
        );
      }
      
      // Initialize tracking path with current location
      if (currentLocation) {
        setTrackingPath([currentLocation]);
      }
      
      // Start timer
      setStartTime(new Date());
      timerRef.current = setInterval(() => {
        setElapsedTime(prev => prev + 1);
      }, 1000);
      
      // Subscribe to location updates
      locationSubscription.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 10, // Update every 10 meters
          timeInterval: 5000,   // Or at least every 5 seconds
        },
        (location) => {
          const newCoordinate = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          };
          
          setCurrentLocation(newCoordinate);
          setTrackingPath(prevPath => [...prevPath, newCoordinate]);
          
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
      Alert.alert("Error", "Failed to start tracking: " + err.message);
    }
  };

  // Stop tracking function
  const stopTracking = () => {
    Alert.alert(
      "Stop Tracking",
      "Are you sure you want to stop tracking your journey?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Stop",
          onPress: () => {
            if (locationSubscription.current) {
              locationSubscription.current.remove();
              locationSubscription.current = null;
            }
            
            if (timerRef.current) {
              clearInterval(timerRef.current);
              timerRef.current = null;
            }
            
            setIsTracking(false);
            
            // Here you could save the tracking data or show a summary
            Alert.alert(
              "Journey Complete",
              `You've completed your journey!\nDistance: ${calculateDistance(trackingPath)} km\nTime: ${formatTime(elapsedTime)}`,
              [{ text: "OK" }]
            );
            
            // Reset timer
            setElapsedTime(0);
          },
          style: "destructive"
        }
      ]
    );
  };

  // Helper function to calculate distance from path
  const calculateDistance = (path) => {
    if (!path || path.length < 2) return "0.0";
    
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
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
        Math.sin(dLon/2) * Math.sin(dLon/2); 
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
      const distance = R * c; // Distance in km
      
      totalDistance += distance;
    }
    
    return totalDistance.toFixed(2);
  };

  const deg2rad = (deg) => {
    return deg * (Math.PI/180);
  };

  // Format seconds to MM:SS
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Fetch directions from Google Maps API
  const fetchDirections = async (startLat, startLng, destLat, destLng) => {
    try {
      console.log("Fetching directions from:", startLat, startLng);
      console.log("To:", destLat, destLng);
      
      // Use walking mode which is more widely available
      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${startLat},${startLng}&destination=${destLat},${destLng}&mode=walking&key=${GOOGLE_MAP_KEY}`;
      console.log("Request URL:", url);
      
      const response = await fetch(url);
      const data = await response.json();
      
      console.log("API Response status:", data.status);
      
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
          ...points
        ]);
      } else {
        console.error("Directions API error:", data);
        // Add more detailed error handling
        if (data.status === 'ZERO_RESULTS') {
          setError('No route found between these locations. Try a closer destination.');
        } else if (data.status === 'INVALID_REQUEST') {
          setError('Invalid request. Please check the destination coordinates.');
        } else {
          setError('Directions request failed: ' + data.status + (data.error_message ? ' - ' + data.error_message : ''));
        }
      }
    } catch (err) {
      console.error("Fetch error:", err);
      setError('Error fetching directions: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Decode Google Maps polyline
  const decodePolyline = (encoded) => {
    if (!encoded) return [];
    
    const points = [];
    let index = 0, lat = 0, lng = 0;

    while (index < encoded.length) {
      let b, shift = 0, result = 0;
      
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      
      const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lat += dlat;
      
      shift = 0;
      result = 0;
      
      do {
        b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      
      const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lng += dlng;
      
      points.push({
        latitude: lat / 1e5,
        longitude: lng / 1e5
      });
    }
    
    return points;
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
              style={[
                styles.startButton,
                isTracking && styles.stopButton
              ]}
              onPress={isTracking ? stopTracking : startTracking}
            >
              <Ionicons 
                name={isTracking ? "stop-circle" : "play-circle"} 
                size={24} 
                color="#fff" 
              />
              <ThemedText style={styles.startButtonText}>
                {isTracking ? "Stop" : "Start"} Tracking
              </ThemedText>
            </TouchableOpacity>
          </View>
        )}
        
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
      </ThemedView>
    );
  }

  if (loading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <ThemedText style={styles.loadingText}>Loading directions...</ThemedText>
      </ThemedView>
    );
  }

  if (error) {
    return (
      <ThemedView style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={50} color="red" />
        <ThemedText style={styles.errorText}>{error}</ThemedText>
        <TouchableOpacity 
          style={styles.button}
          onPress={() => router.back()}
        >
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
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          showsUserLocation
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
              title={destinationName || "Destination"}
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
      
      {/* Tracking indicator */}
      {isTracking && (
        <View style={styles.trackingIndicator}>
          <Ionicons name="navigate-circle" size={18} color="#FF9500" />
          <ThemedText style={styles.trackingText}>
            Tracking: {formatTime(elapsedTime)}
          </ThemedText>
        </View>
      )}
      
      {/* Navigation info panel */}
      {distance && duration && (
        <View style={styles.infoPanel}>
          <View style={styles.destinationInfo}>
            <Ionicons name="location" size={24} color={Colors.light.tint} />
            <ThemedText style={styles.destinationText}>
              {destinationName || "Destination"}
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
      
      {/* Start/Stop Tracking Button */}
      {currentLocation && (
        <View style={styles.startButtonContainer}>
          <TouchableOpacity 
            style={[
              styles.startButton,
              isTracking && styles.stopButton
            ]}
            onPress={isTracking ? stopTracking : startTracking}
          >
            <Ionicons 
              name={isTracking ? "stop-circle" : "play-circle"} 
              size={24} 
              color="#fff" 
            />
            <ThemedText style={styles.startButtonText}>
              {isTracking ? "Stop" : "Start"} Tracking
            </ThemedText>
          </TouchableOpacity>
        </View>
      )}
      
      {/* Back button */}
      <TouchableOpacity 
        style={styles.backButton}
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={24} color="#fff" />
      </TouchableOpacity>
    </ThemedView>
  );
};

export default TrackLocation;

