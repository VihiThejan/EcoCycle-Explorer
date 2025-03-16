import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image } from 'react-native';
import { Modalize } from 'react-native-modalize';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';

const LocationModal = React.forwardRef(({ location }, ref) => {
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (location) {
      startSpeech();
    }
  }, [location]);

  const startSpeech = () => {
    if (location?.description) {
      Speech.speak(location.description, {
        language: 'en',
        pitch: 1.0,
        rate: 1.0,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
      });
      setIsSpeaking(true);
    }
  };

  const stopSpeech = () => {
    Speech.stop();
    setIsSpeaking(false);
  };

  const toggleSpeech = () => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      startSpeech();
    }
  };

  return (
    <Modalize ref={ref} snapPoint={500} modalHeight={700}>
      <View style={styles.modalContent}>
        {/* Large Image */}
        <Image source={{ uri: location?.images[0] }} style={styles.largeImage} />

        {/* Title and Speech Button Row */}
        <View style={styles.titleRow}>
          <Text style={styles.modalTitle}>{location?.title}</Text>
          <TouchableOpacity onPress={toggleSpeech}>
            <Ionicons name={isSpeaking ? "stop-circle" : "play-circle"} size={50} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Scrollable Content */}
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.modalDescription}>{location?.description}</Text>

          {/* Image Gallery */}
          <View style={styles.imageGallery}>
            {location?.images?.map((img, index) => (
              <Image key={index} source={{ uri: img }} style={styles.galleryImage} />
            ))}
          </View>
        </ScrollView>
      </View>
    </Modalize>
  );
});

const styles = StyleSheet.create({
  modalContent: {
    padding: 20,
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    flex: 1, // Ensures text doesn't overlap button
  },
  largeImage: {
    width: '100%',
    height: 200,
    borderRadius: 10,
    marginBottom: 15,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  modalDescription: {
    fontSize: 16,
    lineHeight: 24,
    color: '#444',
  },
  imageGallery: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 15,
  },
  galleryImage: {
    width: '32%',
    height: 80,
    borderRadius: 8,
    marginBottom: 5,
  },
});

export default LocationModal;
