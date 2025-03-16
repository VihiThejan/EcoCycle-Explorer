import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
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
  const mapRef = React.useRef(null);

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
  }, [destinationLat, destinationLng]);

  // Fetch directions from Google Maps API
  // In the fetchDirections function, modify the URL to use "walking" mode instead of "bicycling"
const fetchDirections = async (startLat, startLng, destLat, destLng) => {
  try {
    console.log("Fetching directions from:", startLat, startLng);
    console.log("To:", destLat, destLng);
    
    // Change mode from bicycling to walking (which is more widely available)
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
          </MapView>
        ) : (
          <ActivityIndicator size="large" color={Colors.light.tint} />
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
        </MapView>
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
