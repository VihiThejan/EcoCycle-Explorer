import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, Platform, ActivityIndicator, Alert } from 'react-native';
import { Modalize } from 'react-native-modalize';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import { getPreferredLanguage, setPreferredLanguage, SUPPORTED_LANGUAGES } from '../../utils/languageUtils';
import { Picker } from '@react-native-picker/picker';

const LocationModal = React.forwardRef(({ location }, ref) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [translatedTitle, setTranslatedTitle] = useState('');
  const [translatedDescription, setTranslatedDescription] = useState('');
  const [translatedLabels, setTranslatedLabels] = useState({
    rating: 'Rating',
    distance: 'Distance from Route',
    relevant: 'Relevant',
    translatingCaption: 'Translating into',
    yes: 'Yes',
    no: 'No',
  });
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [isTranslating, setIsTranslating] = useState(false);
  const scrollViewRef = useRef(null);

  useEffect(() => {
    // Fetch the user's preferred language on mount
    const fetchPreferredLanguage = async () => {
      const lang = await getPreferredLanguage();
      setPreferredLanguage(lang);
    };

    fetchPreferredLanguage();
  }, []);

  useEffect(() => {
    if (location) {
      // Translate all text when the location or language changes
      translateAllText(location.title, location.description, preferredLanguage);
    }
    return () => {
      Speech.stop();
    };
  }, [location, preferredLanguage]);

  // Handle language selection change
  const handleLanguageChange = async (languageCode) => {
    setPreferredLanguage(languageCode);
    await setPreferredLanguage(languageCode); // Save the new language preference
    if (isSpeaking) {
      stopSpeech(); // Stop current speech if playing
    }
  };

  // Function to translate all text content using MyMemory API
  const translateAllText = async (title, description, targetLanguage) => {
    if (targetLanguage === 'en') {
      // If the target language is English, no translation needed
      setTranslatedTitle(title);
      setTranslatedDescription(description);
      setTranslatedLabels({
        rating: 'Rating',
        distance: 'Distance from Route',
        relevant: 'Relevant',
        translatingCaption: 'Translating into',
        yes: 'Yes',
        no: 'No',
      });
      startSpeech(title, description, targetLanguage);
      return;
    }

    setIsTranslating(true);
    try {
      // Translate title
      const titleResponse = await axios.get('https://api.mymemory.translated.net/get', {
        params: {
          q: title,
          langpair: `en|${targetLanguage}`,
        },
      });

      if (titleResponse.data.responseStatus !== 200) {
        throw new Error(`MyMemory API error for title: ${titleResponse.data.responseDetails}`);
      }

      // Translate description
      const descriptionResponse = await axios.get('https://api.mymemory.translated.net/get', {
        params: {
          q: description,
          langpair: `en|${targetLanguage}`,
        },
      });

      if (descriptionResponse.data.responseStatus !== 200) {
        throw new Error(`MyMemory API error for description: ${descriptionResponse.data.responseDetails}`);
      }

      // Translate static labels
      const labelsToTranslate = {
        rating: 'Rating',
        distance: 'Distance from Route',
        relevant: 'Relevant',
        translatingCaption: 'Translating into',
        yes: 'Yes',
        no: 'No',
      };

      const translatedLabelsPromises = Object.entries(labelsToTranslate).map(async ([key, text]) => {
        const response = await axios.get('https://api.mymemory.translated.net/get', {
          params: {
            q: text,
            langpair: `en|${targetLanguage}`,
          },
        });

        if (response.data.responseStatus !== 200) {
          throw new Error(`MyMemory API error for label ${key}: ${response.data.responseDetails}`);
        }

        return [key, response.data.responseData.translatedText];
      });

      const translatedLabelsArray = await Promise.all(translatedLabelsPromises);
      const translatedLabelsObject = Object.fromEntries(translatedLabelsArray);

      // Update state with translated text
      setTranslatedTitle(titleResponse.data.responseData.translatedText);
      setTranslatedDescription(descriptionResponse.data.responseData.translatedText);
      setTranslatedLabels(translatedLabelsObject);

      // Start speech with translated title and description
      startSpeech(titleResponse.data.responseData.translatedText, descriptionResponse.data.responseData.translatedText, targetLanguage);
    } catch (error) {
      console.error('Error translating text:', error);
      Alert.alert('Translation Error', 'Unable to translate the content. Displaying in English.');
      setTranslatedTitle(title);
      setTranslatedDescription(description);
      setTranslatedLabels({
        rating: 'Rating',
        distance: 'Distance from Route',
        relevant: 'Relevant',
        translatingCaption: 'Translating into',
        yes: 'Yes',
        no: 'No',
      });
      startSpeech(title, description, 'en');
    } finally {
      setIsTranslating(false);
    }
  };

  const startSpeech = (titleToSpeak, descriptionToSpeak, language) => {
    if (titleToSpeak && descriptionToSpeak) {
      // Combine title and description for speech
      const fullText = `${titleToSpeak}. ${descriptionToSpeak}`;
      Speech.speak(fullText, {
        language: language,
        pitch: 1.0,
        rate: 1.0,
        onStart: () => {
          setIsSpeaking(true);
        },
        onDone: () => {
          setIsSpeaking(false);
        },
        onStopped: () => {
          setIsSpeaking(false);
        },
        onError: (error) => {
          console.warn(`Speech error for language ${language}: ${error}. Falling back to English.`);
          Speech.speak(fullText, { language: 'en' });
        },
      });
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
      startSpeech(translatedTitle, translatedDescription, preferredLanguage);
    }
  };

  const renderDescription = () => {
    if (!translatedDescription) return null;

    return (
      <Text style={styles.descriptionText}>
        {translatedDescription}
      </Text>
    );
  };

  return (
    <Modalize ref={ref} snapPoint={500} modalHeight={700}>
      <View style={styles.modalContent}>
        <Image source={{ uri: location?.images[0] }} style={styles.largeImage} />

        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <Text style={styles.modalTitle}>{translatedTitle || location?.title}</Text>
            <TouchableOpacity onPress={toggleSpeech}>
              <Ionicons
                name={isSpeaking ? 'stop-circle' : 'play-circle'}
                size={50}
                color={isSpeaking ? '#FF4444' : '#000'}
              />
            </TouchableOpacity>
          </View>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={preferredLanguage}
              onValueChange={(itemValue) => handleLanguageChange(itemValue)}
              style={styles.languagePicker}
              mode="dropdown"
              accessibilityLabel="Select language"
            >
              {Object.entries(SUPPORTED_LANGUAGES).map(([code, name]) => (
                <Picker.Item key={code} label={name} value={code} />
              ))}
            </Picker>
          </View>
        </View>

        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={true}
        >
          <View style={styles.infoContainer}>
            <Text style={styles.infoLabel}>
              {translatedLabels.rating}: {location?.rating.toFixed(1)}
            </Text>
            <Text style={styles.infoLabel}>
              {translatedLabels.distance}: {location?.distance_km.toFixed(2)} km
            </Text>
            <Text style={styles.infoLabel}>
              {translatedLabels.relevant}: {location?.predicted_relevant === 1 ? translatedLabels.yes : translatedLabels.no}
            </Text>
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

        {isTranslating && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#00FF00" />
            <Text style={styles.translatingCaption}>
              {translatedLabels.translatingCaption} {SUPPORTED_LANGUAGES[preferredLanguage]}...
            </Text>
          </View>
        )}
      </View>
    </Modalize>
  );
});

const styles = StyleSheet.create({
  modalContent: {
    flex: 1,
    backgroundColor: '#fff',
    position: 'relative',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff', // Solid white background
  },
  translatingCaption: {
    marginTop: 20,
    fontSize: 18,
    color: '#000', // Black text for visibility on white background
    textAlign: 'center',
  },
  headerRow: {
    marginBottom: 10,
    paddingHorizontal: 20,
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
    color: '#000',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: '#f9f9f9',
  },
  languagePicker: {
    height: Platform.OS === 'ios' ? 150 : 50,
    width: '100%',
    color: '#000',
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
    paddingHorizontal: 20,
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
    marginBottom: 15,
  },
  descriptionText: {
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