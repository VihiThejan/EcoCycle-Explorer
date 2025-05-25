import React, { useState, useRef } from 'react';
import { View, Modal, StyleSheet, Text, TouchableOpacity, SafeAreaView, ActivityIndicator } from 'react-native';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import { Ionicons } from '@expo/vector-icons';
import CustomBtn from './CustomButton';
import { GOOGLE_MAP_KEY } from '../../components/api/GOOGLE_MAP_KEY';
import { getCurrentLocation, requestLocationPermission, showError } from './locationUtils';

const LocationSearchModal = ({ visible, onClose, onSubmit }) => {
  const [startLocation, setStartLocation] = useState(null);
  const [endLocation, setEndLocation] = useState(null);
  const [isStartLoading, setIsStartLoading] = useState(false);
  const [isEndLoading, setIsEndLoading] = useState(false);
  const startInputRef = useRef(null);
  const endInputRef = useRef(null);

  const reverseGeocodeLocation = async (latitude, longitude) => {
    try {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_MAP_KEY}`
      );
      const data = await response.json();
      if (data.results.length > 0) {
        console.log('Reverse geocoded address:', data.results[0].formatted_address);
        return data.results[0].formatted_address;
      } else {
        console.warn('No geocoding results found');
        return 'Unknown Location';
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      showError('Could not fetch location name');
      return 'Unknown Location';
    }
  };

  const handleSelectLiveLocation = async (isStart) => {
    console.log(`Attempting to get live location for ${isStart ? 'start' : 'end'}...`);
    if (!(await requestLocationPermission())) {
      console.warn('Location permission denied');
      showError('Location permission denied');
      return;
    }
    try {
      if (isStart) {
        setIsStartLoading(true);
      } else {
        setIsEndLoading(true);
      }
      const location = await getCurrentLocation();
      console.log('Live location retrieved:', location);
      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
      const placeName = await reverseGeocodeLocation(coords.latitude, coords.longitude);
      const locationData = { ...coords, description: placeName };
      if (isStart) {
        setStartLocation(locationData);
        startInputRef.current?.setAddressText(placeName);
        console.log('Set start location:', locationData);
      } else {
        setEndLocation(locationData);
        endInputRef.current?.setAddressText(placeName);
        console.log('Set end location:', locationData);
      }
    } catch (error) {
      console.error('Error getting live location:', error);
      showError('Failed to get current location');
    } finally {
      if (isStart) {
        setIsStartLoading(false);
      } else {
        setIsEndLoading(false);
      }
    }
  };

  const handleSubmit = () => {
    if (!startLocation || !endLocation) {
      showError('Please select both start and end locations');
      return;
    }
    onSubmit(
      { latitude: startLocation.latitude, longitude: startLocation.longitude },
      { latitude: endLocation.latitude, longitude: endLocation.longitude }
    );
    setStartLocation(null);
    setEndLocation(null);
    startInputRef.current?.setAddressText('');
    endInputRef.current?.setAddressText('');
    onClose(); // Close the modal immediately
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.headerText}>Select Route</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#000" />
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Start Location</Text>
            <View style={styles.inputWrapper}>
              <GooglePlacesAutocomplete
                ref={startInputRef}
                placeholder="Search start location"
                onPress={(data, details) => {
                  setStartLocation({
                    latitude: details.geometry.location.lat,
                    longitude: details.geometry.location.lng,
                    description: data.description,
                  });
                }}
                fetchDetails={true}
                query={{
                  key: GOOGLE_MAP_KEY,
                  language: 'en',
                  components: 'country:lk',
                }}
                textInputProps={{
                  onChangeText: (text) => {
                    if (!text && startLocation) {
                      setStartLocation(null);
                    }
                  },
                }}
                styles={{
                  container: styles.autocompleteContainer,
                  textInput: styles.textInput,
                }}
                enablePoweredByContainer={false}
              />
              {isStartLoading && (
                <ActivityIndicator
                  style={styles.loadingIndicator}
                  size="small"
                  color="#007AFF"
                />
              )}
            </View>
            <TouchableOpacity
              style={styles.liveLocationButton}
              onPress={() => handleSelectLiveLocation(true)}
              disabled={isStartLoading}
            >
              <Ionicons name="locate" size={20} color={isStartLoading ? '#ccc' : '#007AFF'} />
              <Text style={[styles.liveLocationText, { color: isStartLoading ? '#ccc' : '#007AFF' }]}>
                Use Current Location
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>End Location</Text>
            <View style={styles.inputWrapper}>
              <GooglePlacesAutocomplete
                ref={endInputRef}
                placeholder="Search end location"
                onPress={(data, details) => {
                  setEndLocation({
                    latitude: details.geometry.location.lat,
                    longitude: details.geometry.location.lng,
                    description: data.description,
                  });
                }}
                fetchDetails={true}
                query={{
                  key: GOOGLE_MAP_KEY,
                  language: 'en',
                  components: 'country:lk',
                }}
                textInputProps={{
                  onChangeText: (text) => {
                    if (!text && endLocation) {
                      setEndLocation(null);
                    }
                  },
                }}
                styles={{
                  container: styles.autocompleteContainer,
                  textInput: styles.textInput,
                }}
                enablePoweredByContainer={false}
              />
              {isEndLoading && (
                <ActivityIndicator
                  style={styles.loadingIndicator}
                  size="small"
                  color="#007AFF"
                />
              )}
            </View>
            <TouchableOpacity
              style={styles.liveLocationButton}
              onPress={() => handleSelectLiveLocation(false)}
              disabled={isEndLoading}
            >
              <Ionicons name="locate" size={20} color={isEndLoading ? '#ccc' : '#007AFF'} />
              <Text style={[styles.liveLocationText, { color: isEndLoading ? '#ccc' : '#007AFF' }]}>
                Use Current Location
              </Text>
            </TouchableOpacity>
          </View>

          <CustomBtn
            btnText="Set Route"
            onPress={handleSubmit}
            btnStyle={styles.submitButton}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    margin: 0,
  },
  modalContent: {
    backgroundColor: '#fff',
    width: '90%',
    borderRadius: 10,
    padding: 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  headerText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  autocompleteContainer: {
    flex: 0,
  },
  inputWrapper: {
    position: 'relative',
  },
  textInput: {
    height: 40,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingRight: 30, // Space for the loading indicator
    fontSize: 16,
  },
  loadingIndicator: {
    position: 'absolute',
    right: 10,
    top: '50%',
    transform: [{ translateY: -10 }],
  },
  liveLocationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  liveLocationText: {
    color: '#007AFF',
    fontSize: 16,
    marginLeft: 5,
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 5,
    borderWidth: 0,
    color: '#FFFFFF'
  },
});

export default LocationSearchModal;