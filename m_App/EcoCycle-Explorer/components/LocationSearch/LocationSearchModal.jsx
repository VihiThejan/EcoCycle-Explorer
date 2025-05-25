import React, { useState } from 'react';
import { View, Modal, StyleSheet, Text, TouchableOpacity, SafeAreaView } from 'react-native';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import { Ionicons } from '@expo/vector-icons';
import CustomBtn from './CustomButton';
import { GOOGLE_MAP_KEY } from '../../components/api/GOOGLE_MAP_KEY';
import { getCurrentLocation, requestLocationPermission, showError } from './locationUtils';

const LocationSearchModal = ({ visible, onClose, onSubmit }) => {
  const [startLocation, setStartLocation] = useState(null);
  const [endLocation, setEndLocation] = useState(null);

  const handleSelectLiveLocation = async (isStart) => {
    console.log(`Attempting to get live location for ${isStart ? 'start' : 'end'}...`);
    if (!(await requestLocationPermission())) {
      console.warn('Location permission denied');
      showError('Location permission denied');
      return;
    }
    try {
      const location = await getCurrentLocation();
      console.log('Live location retrieved:', location);
      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
      if (isStart) {
        setStartLocation({ ...coords, description: 'Current Location' });
        console.log('Set start location:', coords);
      } else {
        setEndLocation({ ...coords, description: 'Current Location' });
        console.log('Set end location:', coords);
      }
    } catch (error) {
      console.error('Error getting live location:', error);
      showError('Failed to get current location');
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
            <GooglePlacesAutocomplete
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
              styles={{
                container: styles.autocompleteContainer,
                textInput: styles.textInput,
              }}
              enablePoweredByContainer={false}
            />
            <TouchableOpacity
              style={styles.liveLocationButton}
              onPress={() => handleSelectLiveLocation(true)}
            >
              <Ionicons name="locate" size={20} color="#007AFF" />
              <Text style={styles.liveLocationText}>Use Current Location</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>End Location</Text>
            <GooglePlacesAutocomplete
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
              styles={{
                container: styles.autocompleteContainer,
                textInput: styles.textInput,
              }}
              enablePoweredByContainer={false}
            />
            <TouchableOpacity
              style={styles.liveLocationButton}
              onPress={() => handleSelectLiveLocation(false)}
            >
              <Ionicons name="locate" size={20} color="#007AFF" />
              <Text style={styles.liveLocationText}>Use Current Location</Text>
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
  textInput: {
    height: 40,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 10,
    fontSize: 16,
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
  },
});

export default LocationSearchModal;