import 'react-native-get-random-values';
import { StyleSheet, Text, View } from 'react-native';
import React from 'react';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import { GOOGLE_MAP_KEY } from '../../components/api/GOOGLE_MAP_KEY';

export default function AddressPickup({ placeholderText, fetchAddress }) {
  const onPressAddress = (data, details) => {
    const lat = details.geometry.location.lat;
    const lng = details.geometry.location.lng;
    fetchAddress(lat, lng);
  };
  return (
    <View style={styles.container}>
      <GooglePlacesAutocomplete
        placeholder={placeholderText}
        onPress={onPressAddress}
        fetchDetails={true}
        query={{
          key: GOOGLE_MAP_KEY,
          language: 'en',
        }}
        styles={{
          textInputContainer: styles.textInputContainer,
          textInput: styles.textInput,
          description: styles.description,
          predefinedPlacesDescription: styles.predefinedPlacesDescription,
          placeholderText: styles.textInput,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  textInputContainer: {
    backgroundColor: '#fff', // Background of the entire input container
    borderRadius: 10, // Rounded corners
  },
  textInput: {
    height: 48,
    fontSize: 16,
    color: '#fff', // Font color
    backgroundColor: '#000', // Background color of the input box
  },
  description: {
    color: '#000', // Dropdown suggestion font color
  },
  predefinedPlacesDescription: {
    color: '#000', // Predefined places description color
  },
});
