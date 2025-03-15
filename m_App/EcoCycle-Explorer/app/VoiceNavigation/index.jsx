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
import { useRouter } from 'expo-router';
import { GOOGLE_MAP_KEY } from '../../components/api/GOOGLE_MAP_KEY';
import { useLocation } from '@/components/LocationSearch/LocationContext';
import { Ionicons } from '@expo/vector-icons';
import { Modalize } from 'react-native-modalize'; // Import Modalize
import locationsData from '@/assets/locations.json';
import { checkProximity } from '@/components/LocationSearch/checkProximity';
import LocationModal from '@/components/LocationSearch/LocationModal';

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

  const [visitedLocations, setVisitedLocations] = useState(new Set());
  const [currentLocationInfo, setCurrentLocationInfo] = useState(null);
  const router = useRouter();
  const mapRef = useRef();
  const markerRef = useRef();
  const modalizeRef = useRef(null); // Modal reference

  const { curLoc, destinationCodes, coordinate } = state;
  const watchSubscription = useRef(null);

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
  }, []);

  const startWatchingLocation = async () => {
    watchSubscription.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 0,
      },
      (location) => {
        const { latitude, longitude } = location.coords;
        updateLocation(latitude, longitude);
        checkLocationMatch(latitude, longitude);
      }
    );
  };

  const updateLocation = (latitude, longitude) => {
    setState((prevState) => ({
      ...prevState,
      curLoc: { latitude, longitude },
    }));
    animate(latitude, longitude);
    // focusCurrentLocation(latitude, longitude);
  };

  const animate = (latitude, longitude) => {
    const newCoordinate = { latitude, longitude };
    if (Platform.OS === 'android' && markerRef.current) {
      markerRef.current.animateMarkerToCoordinate(newCoordinate, 7000);
    } else {
      state.coordinate.timing(newCoordinate).start();
    }
  };

  const checkLocationMatch = (latitude, longitude) => {
    const matchedLocation = checkProximity(
      { latitude, longitude },
      locationsData
    );

    if (matchedLocation && !visitedLocations.has(matchedLocation.id)) {
      setCurrentLocationInfo(matchedLocation);
      modalizeRef.current?.open(); // Auto open modal
      setVisitedLocations((prev) => new Set(prev).add(matchedLocation.id));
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

  const focusCurrentLocation = (latitude, longitude) => {
    if (mapRef.current) {
      mapRef.current.animateToRegion({
        latitude,
        longitude,
        latitudeDelta: LATITUDE_DELTA,
        longitudeDelta: LONGITUDE_DELTA,
      });
    }
  };

  const openModal = (locationData) => {
    modalizeRef.current?.open();
    setCurrentLocationInfo(locationData);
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
      >
        <Marker.Animated ref={markerRef} coordinate={state.curLoc} />

        {/* User manually triggered marker */}
        <Marker
          coordinate={{ latitude: 0, longitude: 0 }}
          onPress={() => modalizeRef.current?.open()}
        />

        {state.destinationCodes.latitude !== 0 && (
          <>
            <Marker coordinate={state.destinationCodes} />
            <MapViewDirections
              origin={state.curLoc}
              destination={state.destinationCodes}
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

      <TouchableOpacity
        style={styles.centerButton}
        onPress={() =>
          focusCurrentLocation(state.curLoc.latitude, state.curLoc.longitude)
        }
      >
        <Ionicons name="locate" size={24} color="#fff" />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.destinationButton}
        onPress={onPressLocation}
      >
        <Ionicons name="navigate" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Sliding Modal */}
      {/* <Modalize ref={modalizeRef} snapPoint={300} modalHeight={600}>
        <View style={styles.modalContent}>
          {currentLocationInfo ? (
            <>
              <Text style={styles.modalTitle}>{currentLocationInfo.title}</Text>
              <Text>{currentLocationInfo.description}</Text>
            </>
          ) : (
            <Text>Loading...</Text>
          )}
        </View>
      </Modalize> */}

      <TouchableOpacity
      style={styles.openModalButton}
        onPress={() =>
          openModal({
            name: 'Sample Location',
            description: 'This is a test location',
          })
        }
      >
        <Ionicons name="information-circle" size={24} color="#fff" />
      </TouchableOpacity>

      <LocationModal ref={modalizeRef} location={currentLocationInfo} />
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
  modalContent: {
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  openModalButton: {
    position: 'absolute',
    bottom: 200,
    right: 20,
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
