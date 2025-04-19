import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, Platform } from 'react-native';
import { Modalize } from 'react-native-modalize';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';

const LocationModal = React.forwardRef(({ location }, ref) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);
  const scrollViewRef = useRef(null);

  useEffect(() => {
    if (location) {
      startSpeech();
    }
    return () => {
      Speech.stop();
    };
  }, [location]);

  const startSpeech = () => {
    if (location?.description) {
      const words = location.description.split(' ');
      let wordIndex = 0;

      Speech.speak(location.description, {
        language: 'en',
        pitch: 1.0,
        rate: 1.0,
        onStart: () => {
          setIsSpeaking(true);
          setCurrentWordIndex(0);
        },
        onBoundary: (event) => {
          if (event.charIndex) {
            const spokenText = location.description.substring(0, event.charIndex);
            const spokenWords = spokenText.split(' ').length - 1;
            setCurrentWordIndex(spokenWords);
            scrollToHighlightedWord();
          }
        },
        onDone: () => {
          setIsSpeaking(false);
          setCurrentWordIndex(-1);
        },
        onStopped: () => {
          setIsSpeaking(false);
          setCurrentWordIndex(-1);
        },
      });

      if (Platform.OS === 'android') {
        const avgWordDuration = (location.description.length / words.length / 0.13) * 1000;
        const interval = setInterval(() => {
          if (wordIndex < words.length) {
            setCurrentWordIndex(wordIndex);
            scrollToHighlightedWord();
            wordIndex++;
          } else {
            clearInterval(interval);
          }
        }, avgWordDuration / words.length);

        return () => clearInterval(interval);
      }
    }
  };

  const stopSpeech = () => {
    Speech.stop();
    setIsSpeaking(false);
    setCurrentWordIndex(-1);
  };

  const toggleSpeech = () => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      startSpeech();
    }
  };

  const scrollToHighlightedWord = () => {
    if (scrollViewRef.current && currentWordIndex >= 0) {
      scrollViewRef.current.scrollTo({
        y: currentWordIndex * 24,
        animated: true,
      });
    }
  };

  const renderDescription = () => {
    if (!location?.description) return null;

    const words = location.description.split(' ');
    return words.map((word, index) => (
      <Text
        key={index}
        style={[
          styles.word,
          currentWordIndex === index ? styles.highlightedWord : null,
        ]}
      >
        {word}{' '}
      </Text>
    ));
  };

  return (
    <Modalize ref={ref} snapPoint={500} modalHeight={700}>
      <View style={styles.modalContent}>
        <Image source={{ uri: location?.images[0] }} style={styles.largeImage} />

        <View style={styles.titleRow}>
          <Text style={styles.modalTitle}>{location?.title}</Text>
          <TouchableOpacity onPress={toggleSpeech}>
            <Ionicons
              name={isSpeaking ? 'stop-circle' : 'play-circle'}
              size={50}
              color={isSpeaking ? '#FF4444' : '#000'}
            />
          </TouchableOpacity>
        </View>

        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={true}
        >
          <View style={styles.infoContainer}>
            <Text style={styles.infoLabel}>Rating: {location?.rating.toFixed(1)}</Text>
            <Text style={styles.infoLabel}>Distance from Route: {location?.distance_km.toFixed(2)} km</Text>
            <Text style={styles.infoLabel}>Relevant: {location?.predicted_relevant === 1 ? 'Yes' : 'No'}</Text>
          </View>

          <View style={styles.descriptionContainer}>
            {renderDescription()}
          </View>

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
    flex: 1,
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
  infoContainer: {
    marginBottom: 15,
  },
  infoLabel: {
    fontSize: 16,
    color: '#444',
    marginBottom: 5,
  },
  descriptionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  word: {
    fontSize: 16,
    lineHeight: 24,
    color: '#444',
  },
  highlightedWord: {
    backgroundColor: '#FFFF99',
    paddingHorizontal: 4,
    borderRadius: 4,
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