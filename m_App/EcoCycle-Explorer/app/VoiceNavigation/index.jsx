import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Modal,
  Button,
} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import MapView, { AnimatedRegion, Marker } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
// import cyclingMarker from '../../assets/images/cyclingMarker.png';
import {
  fetchLocationDetails,
  getCurrentLocation,
  locationPermission,
} from '../../components/LocationSearch/HelperFunction';
import { Image } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { GOOGLE_MAP_KEY } from '../../components/api/GOOGLE_MAP_KEY';
import { useNavigation } from '@react-navigation/native';
import { useLocation } from '@/components/LocationSearch/LocationContext';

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
    destinationCodes: {
      latitude: 0,
      longitude: 0,
    },
    isLoading: false,
    coordinate: new AnimatedRegion({
      latitude: 6.906109046691409,
      longitude: 79.96826488246904,
      latitudeDelta: LATITUDE_DELTA,
      longitudeDelta: LONGITUDE_DELTA,
    }),
    time: 0,
    distance: 0,
    heading: 0,
  });

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedLocationInfo, setSelectedLocationInfo] = useState(null);

  const router = useRouter();
  const navigation = useNavigation();

  const mapRef = useRef();
  const markerRef = useRef();
  const { curLoc, destinationCodes, isLoading, coordinate } = state;

  useEffect(() => {
    getLiveLocation();
  }, []);

  const getLiveLocation = async () => {
    const locPermissionDenied = await locationPermission();
    if (locPermissionDenied) {
      const { latitude, longitude } = await getCurrentLocation();
      console.log('get live location after 4 second', latitude, longitude);
      animate(latitude, longitude);
      setState((prevState) => ({
        ...prevState,
        curLoc: { latitude, longitude },
        coordinate: new AnimatedRegion({
          latitude: latitude,
          longitude: longitude,
          latitudeDelta: LATITUDE_DELTA,
          longitudeDelta: LONGITUDE_DELTA,
        }),
      }));
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      getLiveLocation();
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  // const onPressLocation = () => {
  //   navigation.navigate('ChooseLocation', {getCordinates: fetchValues});
  // };

  const onPressLocation = () => {
    router.push({
      pathname: '/VoiceNavigation/ChooseLocation',
      params: { getCordinates: fetchValues },
    });
  };

  // const fetchValues = async (data) => {
  //   setState({
  //     ...state,
  //     // curLoc: {
  //     //   latitude: data.pickupCodes.latitude,
  //     //   longitude: data.pickupCodes.longitude,
  //     // },
  //     destinationCodes: {
  //       latitude: data.destinationCodes.latitude,
  //       longitude: data.destinationCodes.longitude,
  //     },
  //   });
  //   console.log('Data', data);
  // };

  // const fetchValues = async (data) => {
  //   const { latitude, longitude } = data.destinationCodes;

  //   const locationInfo = await fetchLocationDetails(latitude, longitude);

  //   setState({
  //     ...state,
  //     destinationCodes: { latitude, longitude },
  //   });

  //   setSelectedLocationInfo(locationInfo);
  //   setModalVisible(true);
  // };

  const fetchValues = async (data) => {
    setDestination(data.destinationCodes);
  };

  useEffect(() => {
    if (destination) { // Ensure destination is not null or undefined
      setState((prevState) => ({
        ...prevState,
        destinationCodes: {
          latitude: destination.latitude,
          longitude: destination.longitude,
        },
      }));
    }
  }, [destination]);

  const animate = (latitude, longitude) => {
    const newCoordinate = { latitude, longitude };
    if (Platform.OS == 'android') {
      if (markerRef.current) {
        markerRef.current.animateMarkerToCoordinate(newCoordinate, 7000);
      }
    } else {
      coordinate.timing(newCoordinate).start();
    }
  };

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
      <View style={{ flex: 1 }}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={{
            ...curLoc,
            latitudeDelta: LATITUDE_DELTA,
            longitudeDelta: LONGITUDE_DELTA,
          }}
        >
          <Marker.Animated ref={markerRef} coordinate={coordinate} />
          {Object.keys(destinationCodes).length > 0 && (
            <Marker
              coordinate={destinationCodes}
              onPress={() => setModalVisible(true)}
            />
          )}
          {Object.keys(destinationCodes).length > 0 && (
            <MapViewDirections
              key={`${curLoc.latitude},${curLoc.longitude}`}
              origin={curLoc}
              destination={destinationCodes}
              apikey={GOOGLE_MAP_KEY}
              strokeWidth={3}
              strokeColor="#000"
              optimizeWaypoints={true}
              onReady={(result) => {
                mapRef.current.fitToCoordinates(result.coordinates, {
                  edgePadding: {
                    right: 30,
                    bottom: 300,
                    left: 30,
                    top: 100,
                  },
                });
              }}
            />
          )}
        </MapView>

        <Modal visible={modalVisible} transparent animationType="slide">
          <View style={styles.modalView}>
            {selectedLocationInfo ? (
              <>
                <Text style={styles.modalTitle}>
                  {selectedLocationInfo.name}
                </Text>

                <Text>{selectedLocationInfo.vicinity}</Text>
                <Image
                  source={{
                    uri:
                      selectedLocationInfo.photoUrl ||
                      'https://via.placeholder.com/150',
                  }}
                  style={{ width: 200, height: 150, marginVertical: 10 }}
                />
              </>
            ) : (
              <Text>Loading location details...</Text>
            )}
            <Button title="Close" onPress={() => setModalVisible(false)} />
          </View>
        </Modal>

        {/* <TouchableOpacity
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
          }}
          onPress={onCenter}>
          <Image source={cyclingMarker} />
        </TouchableOpacity> */}
      </View>
      <View style={styles.bottomCard}>
        <Text>Where you want to go..?</Text>
        <TouchableOpacity style={styles.inputStyle} onPress={onPressLocation}>
          <Text>Choose your destination</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  modalView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
    color: '#000',
    padding: 20,
    margin: 20,
    borderRadius: 10,
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#000',
  },
  centerButton: {
    position: 'absolute',
    bottom: 10,
    right: 10,
  },
  bottomCard: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    backgroundColor: '#000',
    padding: 20,
    borderTopEndRadius: 24,
    borderTopStartRadius: 24,
    alignItems: 'center',
  },

  inputStyle: {
    backgroundColor: '#000',
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    height: 48,
    justifyContent: 'center',
    marginTop: 16,
    borderColor: '#fff',
  },
});

export default VoiceNavigation;
