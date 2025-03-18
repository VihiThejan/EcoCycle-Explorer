import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, Platform } from 'react-native';
import { Modalize } from 'react-native-modalize';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';

const LocationModal = React.forwardRef(({ location }, ref) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentWordIndex, setCurrentWordIndex] = useState(-1); // Tracks the highlighted word
  const scrollViewRef = useRef(null); // For auto-scrolling to the highlighted text

  useEffect(() => {
    if (location) {
      startSpeech();
    }
    return () => {
      Speech.stop(); // Clean up on unmount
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
          setCurrentWordIndex(0); // Start with the first word
        },
        onBoundary: (event) => {
          // This works better on iOS; Android support is limited
          if (event.charIndex) {
            const spokenText = location.description.substring(0, event.charIndex);
            const spokenWords = spokenText.split(' ').length - 1;
            setCurrentWordIndex(spokenWords);
            scrollToHighlightedWord();
          }
        },
        onDone: () => {
          setIsSpeaking(false);
          setCurrentWordIndex(-1); // Reset highlighting
        },
        onStopped: () => {
          setIsSpeaking(false);
          setCurrentWordIndex(-1); // Reset highlighting
        },
      });

      // Fallback: Approximate timing if onBoundary isn’t reliable
      if (Platform.OS === 'android') {
        const avgWordDuration = (location.description.length / words.length / 0.13) * 1000; // Rough estimate: 130 wpm
        const interval = setInterval(() => {
          if (wordIndex < words.length) {
            setCurrentWordIndex(wordIndex);
            scrollToHighlightedWord();
            wordIndex++;
          } else {
            clearInterval(interval);
          }
        }, avgWordDuration / words.length); // Adjust timing per word

        return () => clearInterval(interval); // Cleanup interval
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
        y: currentWordIndex * 24, // Approximate line height (adjust as needed)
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
        {/* Large Image */}
        <Image source={{ uri: location?.images[0] }} style={styles.largeImage} />

        {/* Title and Speech Button Row */}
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

        {/* Scrollable Content */}
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={true}
        >
          <View style={styles.descriptionContainer}>
            {renderDescription()}
          </View>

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
    backgroundColor: '#FFFF99', // Light yellow highlight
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