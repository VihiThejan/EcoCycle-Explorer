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
import { Modalize } from 'react-native-modalize';
import locationsData from '@/assets/locations.json';
import LocationModal from '@/components/LocationSearch/LocationModal';
import {
  requestLocationPermission,
  getCurrentLocation,
  startWatchingLocation,
  findNearbyLocations,
  checkLocationMatch,
} from '@/components/LocationSearch/locationUtils';
import { showError } from '@/components/LocationSearch/HelperFunction';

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
  const [nearbyLocations, setNearbyLocations] = useState([]);
  const router = useRouter();
  const mapRef = useRef();
  const markerRef = useRef();
  const modalizeRef = useRef(null);

  const { curLoc, destinationCodes, coordinate } = state;
  const watchSubscription = useRef(null);

  // useEffect(() => {
  //   requestLocationPermission().then((granted) => {
  //     if (granted) {
  //       startWatchingLocation(updateLocation, checkLocationMatch);
  //     } else {
  //       console.log('Permission denied');
  //     }
  //   });
  // }, []);

  // useEffect(() => {
  //   const initLocation = async () => {
  //     if (await requestLocationPermission()) {
  //       const location = await getCurrentLocation();
  //       updateLocation(location.coords.latitude, location.coords.longitude);
  //       watchSubscription.current = await startWatchingLocation(updateLocation);
  //     }
  //   };

  //   initLocation();
  // }, []);

  // const updateLocation = (latitude, longitude) => {
  //   setState((prevState) => ({
  //     ...prevState,
  //     curLoc: { latitude, longitude },
  //   }));
  //   animate(latitude, longitude);
  // };

  // const updateLocation = (latitude, longitude) => {
  //   setState((prevState) => ({
  //     ...prevState,
  //     curLoc: { latitude, longitude },
  //   }));
  //   animate(latitude, longitude);
  //   const matchedLocation = checkLocationMatch(
  //     latitude,
  //     longitude,
  //     visitedLocations
  //   );
  //   if (matchedLocation) {
  //     setCurrentLocationInfo(matchedLocation);
  //       modalizeRef.current?.open();
  //     setVisitedLocations((prev) => new Set(prev).add(matchedLocation.id));
  //   }
  // };

  useEffect(() => {
    const initLocation = async () => {
      if (await requestLocationPermission()) {
        const location = await getCurrentLocation();
        updateLocation(
          location.coords.latitude,
          location.coords.longitude,
          destination
        );
        watchSubscription.current = await startWatchingLocation((lat, lon) =>
          updateLocation(lat, lon, destination)
        );
      }
    };

    initLocation();
  }, [destination]); // Ensure it re-subscribes when destination changes

  // const updateLocation = (latitude, longitude) => {
  //   setState((prevState) => ({
  //     ...prevState,
  //     curLoc: { latitude, longitude },
  //   }));
  //   animate(latitude, longitude);

  //   if (!destination) return; // Ensure modal only opens if a destination is selected

  //   const matchedLocation = checkLocationMatch(latitude, longitude, visitedLocations, destination);
  //   if (matchedLocation) {
  //     setCurrentLocationInfo(matchedLocation);
  //     modalizeRef.current?.open();
  //     setVisitedLocations((prev) => new Set(prev).add(matchedLocation.id));
  //   }
  // };

  const updateLocation = (latitude, longitude, destination) => {
    setState((prevState) => ({
      ...prevState,
      curLoc: { latitude, longitude },
    }));
    animate(latitude, longitude);

    if (!destination) return; // Ensure modal only opens if a destination is selected

    const matchedLocation = checkLocationMatch(
      latitude,
      longitude,
      visitedLocations,
      destination
    );
    if (matchedLocation) {
      setCurrentLocationInfo(matchedLocation);
      modalizeRef.current?.open();
      setVisitedLocations((prev) => new Set(prev).add(matchedLocation.id));
    }
  };

  const animate = (latitude, longitude) => {
    const newCoordinate = { latitude, longitude };
    if (Platform.OS === 'android' && markerRef.current) {
      markerRef.current.animateMarkerToCoordinate(newCoordinate, 7000);
    } else {
      state.coordinate.timing(newCoordinate).start();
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

  // useEffect(() => {
  //   if (destination) {
  //     setState((prevState) => ({
  //       ...prevState,
  //       destinationCodes: {
  //         latitude: destination.latitude,
  //         longitude: destination.longitude,
  //       },
  //     }));
  //   }
  // }, [destination]);

  useEffect(() => {
    if (destination) {
      setState((prevState) => ({
        ...prevState,
        destinationCodes: destination,
      }));
      setNearbyLocations(findNearbyLocations(state.curLoc, destination));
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

  const clearDestination = () => {
    setDestination(null); // Reset the destination in the context
    setState((prevState) => ({
      ...prevState,
      destinationCodes: { latitude: 0, longitude: 0 }, // Reset destination coordinates
    }));
    setNearbyLocations([]); // Clear nearby locations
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
        {nearbyLocations.map((location) => (
          <Marker
            key={location.id}
            coordinate={{
              latitude: location.latitude,
              longitude: location.longitude,
            }}
            title={location.title}
            description={location.description}
            onPress={() => modalizeRef.current?.open()}
            pinColor="blue"
          />
        ))}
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

      {destination &&
      <TouchableOpacity
        style={styles.openModalButton}
        onPress={() => {
          if (destination) {
            modalizeRef.current?.open();
          } else {
            showError('Please select a destination first.');
          }
        }}
      >
        <Ionicons name="information-circle" size={24} color="#fff" />
      </TouchableOpacity>}

      <TouchableOpacity
      style={styles.clearButton}
      onPress={clearDestination}
    >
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
  }
});

export default VoiceNavigation;
