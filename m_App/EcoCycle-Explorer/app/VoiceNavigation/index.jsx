import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Dimensions, Platform } from 'react-native';
import MapView, { AnimatedRegion, Marker } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
import * as Location from 'expo-location'; // Use expo-location
import { useRouter } from 'expo-router';
import { GOOGLE_MAP_KEY } from '../../components/api/GOOGLE_MAP_KEY';
import { useLocation } from '@/components/LocationSearch/LocationContext';
import { Ionicons } from '@expo/vector-icons'; // Import icon library

const screen = Dimensions.get('window');
const ASPECT_RATIO = screen.width / screen.height;
const LATITUDE_DELTA = 0.04;
const LONGITUDE_DELTA = LATITUDE_DELTA * ASPECT_RATIO;

const VoiceNavigation = () => {
  const { setDestination, destination } = useLocation();
  const [state, setState] = useState({
    curLoc: {
      latitude: 6.906109046691409,
      longitude: 79.96826488246904,
    },
    destinationCodes: { latitude: 0, longitude: 0 },
    coordinate: new AnimatedRegion({
      latitude: 6.906109046691409,
      longitude: 79.96826488246904,
      latitudeDelta: LATITUDE_DELTA,
      longitudeDelta: LONGITUDE_DELTA,
    }),
  });

  const [modalVisible, setModalVisible] = useState(false);
  const router = useRouter();
  const mapRef = useRef();
  const markerRef = useRef();
  const { curLoc, destinationCodes, coordinate } = state;

  const watchSubscription = useRef(null); // Store subscription

  // Request permission and start watching location updates
  useEffect(() => {
    const requestPermission = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        startWatchingLocation();
      } else {
        console.log('Permission denied');
      }
    };

    requestPermission();

    // // Cleanup function to stop watching location
    // return () => {
    //   if (watchSubscription.current) {
    //     watchSubscription.current.remove(); // Remove the location watcher
    //   }
    // };
  }, []);

  // Watch the live location and update curLoc every time
  const startWatchingLocation = () => {
    watchSubscription.current = Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 5000, // Update every 5 seconds
        distanceInterval: 0, // Update even if there's no significant distance change
      },
      (location) => {
        const { latitude, longitude } = location.coords;
        updateLocation(latitude, longitude);
      }
    );
  };

  // Update state and animate marker
  const updateLocation = (latitude, longitude) => {
    console.log("info", latitude, longitude);
    setState((prevState) => ({
      ...prevState,
      curLoc: { latitude, longitude },
    }));
    animate(latitude, longitude);
  };

  // Animate marker movement
  const animate = (latitude, longitude) => {
    const newCoordinate = { latitude, longitude };
    if (Platform.OS === 'android' && markerRef.current) {
      markerRef.current.animateMarkerToCoordinate(newCoordinate, 7000); // Adjust speed
    } else {
      coordinate.timing(newCoordinate).start(); // Animate the existing coordinate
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

  useEffect(() => {
    if (destination) {
      setState((prevState) => ({
        ...prevState,
        destinationCodes: {
          latitude: destination.latitude,
          longitude: destination.longitude,
        },
      }));
    }
  }, [destination]);

  const onCenter = () => {
    mapRef.current.animateToRegion({
      latitude: curLoc.latitude,
      longitude: curLoc.longitude,
      latitudeDelta: LATITUDE_DELTA,
      longitudeDelta: LONGITUDE_DELTA,
    });
  };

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
      >
        <Marker.Animated ref={markerRef} coordinate={curLoc} />
        {destinationCodes.latitude !== 0 && (
          <>
            <Marker coordinate={destinationCodes} />
            <MapViewDirections
              origin={curLoc}
              destination={destinationCodes}
              apikey={GOOGLE_MAP_KEY}
              strokeWidth={5}
              strokeColor="#3498db"
              optimizeWaypoints={true}
              onReady={(result) => {
                mapRef.current.fitToCoordinates(result.coordinates, {
                  edgePadding: { right: 30, bottom: 300, left: 30, top: 100 },
                });
              }}
            />
          </>
        )}
      </MapView>

      {/* Floating Button to Center Location */}
      <TouchableOpacity style={styles.centerButton} onPress={onCenter}>
        <Ionicons name="locate" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Floating Destination Button */}
      <TouchableOpacity style={styles.destinationButton} onPress={onPressLocation}>
        <Ionicons name="navigate" size={24} color="#fff" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  centerButton: {
    position: 'absolute',
    bottom: 120,
    right: 20,
    backgroundColor: '#000',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  destinationButton: {
    position: 'absolute',
    bottom: 120,
    left: 20,
    backgroundColor: '#000',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
});

export default VoiceNavigation;
