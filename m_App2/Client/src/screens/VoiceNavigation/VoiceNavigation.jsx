import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import React, {useEffect, useRef, useState} from 'react';
import MapView, {AnimatedRegion, Marker} from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
import cyclingMarker from '../../assets/images/cyclingMarker.png';
import {
  getCurrentLocation,
  locationPermission,
} from '../../helpers/HelperFunction';
import { Image } from 'react-native-svg';

export const GOOGLE_MAP_KEY = '';

const screen = Dimensions.get('window');
const ASPECT_RATIO = screen.width / screen.height;
const LATITUDE_DELTA = 0.04;
const LONGITUDE_DELTA = LATITUDE_DELTA * ASPECT_RATIO;

const VoiceNavigation = ({navigation}) => {
  const [state, setState] = useState({
    curLoc: {
      latitude: 6.906109046691409,
      longitude: 79.96826488246904,
    },
    destinationCodes: {},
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

  const mapRef = useRef();
  const markerRef = useRef();
  const {curLoc, destinationCodes, isLoading, coordinate} = state;

  useEffect(() => {
    getLiveLocation();
  }, []);

  const getLiveLocation = async () => {
    const locPermissionDenied = await locationPermission();
    if (locPermissionDenied) {
      const {latitude, longitude} = await getCurrentLocation();
      // console.log('get live location after 4 second', latitude, longitude);
      animate(latitude, longitude);
      setState(prevState => ({
        ...prevState,
        curLoc: {latitude, longitude},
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

  const onPressLocation = () => {
    navigation.navigate('ChooseLocation', {getCordinates: fetchValues});
  };

  const fetchValues = data => {
    setState({
      ...state,
      // curLoc: {
      //   latitude: data.pickupCodes.latitude,
      //   longitude: data.pickupCodes.longitude,
      // },
      destinationCodes: {
        latitude: data.destinationCodes.latitude,
        longitude: data.destinationCodes.longitude,
      },
    });
    console.log('Data', data);
  };

  const animate = (latitude, longitude) => {
    const newCoordinate = {latitude, longitude};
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
        longitudeDelta: LONGITUDE_DELTA
    })
}

  return (
    <View style={styles.container}>
      <View style={{flex: 1}}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={{
            ...curLoc,
            latitudeDelta: LATITUDE_DELTA,
            longitudeDelta: LONGITUDE_DELTA,
          }}>
          <Marker.Animated ref={markerRef} coordinate={coordinate} />
          {Object.keys(destinationCodes).length > 0 && (
            <Marker coordinate={destinationCodes} />
          )}
          {Object.keys(destinationCodes).length > 0 && (
            <MapViewDirections
              key={`${curLoc.latitude},${curLoc.longitude}`}
              origin={curLoc}
              destination={destinationCodes}
              apikey="AIzaSyAOeL-fUON761cUmmht44wZNFARhVozfe0"
              strokeWidth={3}
              strokeColor="#000"
              optimizeWaypoints={true}
              onReady={result => {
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
        <TouchableOpacity
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
          }}
          onPress={onCenter}>
          <Image source={cyclingMarker} />
        </TouchableOpacity>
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
  container: {
    flex: 1,
    // backgroundColor: colors.PRIMARY_WHITE
  },
  bottomCard: {
    backgroundColor: '#000',
    width: '100%',
    padding: 30,
    borderTopEndRadius: 24,
    borderTopStartRadius: 24,
  },
  inputStyle: {
    backgroundColor: '#000',
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    height: 48,
    justifyContent: 'center',
    marginTop: 16,
    borderColor: '2px solid #fff',
  },
});

export default VoiceNavigation;
