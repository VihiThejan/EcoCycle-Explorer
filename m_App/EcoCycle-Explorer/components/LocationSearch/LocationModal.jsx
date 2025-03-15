import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Modalize } from 'react-native-modalize';

const LocationModal = React.forwardRef(({ location }, ref) => {
  return (
    <Modalize ref={ref} snapPoint={300} modalHeight={600}>
      <View style={styles.modalContent}>
        {location ? (
          <>
            <Text style={styles.modalTitle}>{location.title}</Text>
            <Text>{location.description}</Text>
          </>
        ) : (
          <Text>Loading...</Text>
        )}
      </View>
    </Modalize>
  );
});

const styles = StyleSheet.create({
  modalContent: {
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
});

export default LocationModal;
