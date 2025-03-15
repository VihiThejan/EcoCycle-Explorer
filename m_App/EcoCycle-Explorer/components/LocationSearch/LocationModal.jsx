import React from 'react';
import { View, Text, StyleSheet, Image, FlatList, Dimensions } from 'react-native';
import { Modalize } from 'react-native-modalize';

const screenWidth = Dimensions.get('window').width;

const LocationModal = React.forwardRef(({ location }, ref) => {
  return (
    <Modalize ref={ref} snapPoint={650} modalHeight={900}>
      <View style={styles.modalContent}>
        {location ? (
          <>
            {/* Large Feature Image */}
            <Image source={{ uri: location.images[0] }} style={styles.featureImage} />

            {/* Title and Description */}
            <View style={styles.textContainer}>
              <Text style={styles.modalTitle}>{location.title}</Text>
              <Text style={styles.modalDescription}>{location.description}</Text>
            </View>

            {/* Image Gallery (Grid Layout) */}
            <FlatList
              data={location.images.slice(1)} // Exclude the first image (used as feature)
              numColumns={2} // Grid layout
              keyExtractor={(item, index) => index.toString()}
              renderItem={({ item }) => (
                <Image source={{ uri: item }} style={styles.galleryImage} />
              )}
            />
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
    padding: 10,
  },
  featureImage: {
    width: '100%',
    height: 220,
    borderRadius: 10,
  },
  textContainer: {
    marginTop: 10,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
  },
  modalDescription: {
    fontSize: 16,
    color: '#555',
    textAlign: 'center',
    marginTop: 5,
  },
  galleryImage: {
    width: screenWidth / 2.3, // Two images per row
    height: 100,
    borderRadius: 8,
    margin: 5,
  },
});

export default LocationModal;
