import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Platform,
  ActivityIndicator,
  Alert,
  Modal,
  Dimensions,
} from 'react-native';
import { Modalize } from 'react-native-modalize';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios';
import {
  getPreferredLanguage,
  setPreferredLanguage,
  SUPPORTED_LANGUAGES,
} from '../../utils/languageUtils';

// Get screen width for dynamic image sizing
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Map language codes to country codes for flags
const LANGUAGE_FLAG_MAP = {
  en: 'gb',
  es: 'es',
  fr: 'fr',
  de: 'de',
  si: 'lk',
  ta: 'lk',
  zh: 'cn',
  hi: 'in',
  ar: 'sa',
  pt: 'pt',
  ru: 'ru',
  ja: 'jp',
  ko: 'kr',
  it: 'it',
  nl: 'nl',
  tr: 'tr',
  pl: 'pl',
  vi: 'vn',
  th: 'th',
  sw: 'ke',
};

const LocationModal = React.forwardRef(({ location }, ref) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [translatedName, setTranslatedName] = useState('');
  const [translatedDescription, setTranslatedDescription] = useState('');
  const [translatedLabels, setTranslatedLabels] = useState({
    rating: 'Rating',
    distance: 'Distance from Route',
    category: 'Category',
    source: 'Source',
    relevant: 'Relevant',
    translatingCaption: 'Translating into',
    yes: 'Yes',
    no: 'No',
  });
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isLanguageModalVisible, setIsLanguageModalVisible] = useState(false);
  const [imageLoadErrors, setImageLoadErrors] = useState({});

  useEffect(() => {
    const fetchPreferredLanguage = async () => {
      const lang = await getPreferredLanguage();
      console.log('Preferred Language:', lang);
      setPreferredLanguage(lang);
    };

    fetchPreferredLanguage();
  }, []);

  useEffect(() => {
    if (location) {
      console.log(
        'LocationModal received location:',
        JSON.stringify(location, null, 2)
      );
      translateAllText(
        location.title || 'Unknown Location',
        location.description || 'No description available',
        preferredLanguage
      );
    }
    return () => {
      Speech.stop();
    };
  }, [location, preferredLanguage]);

  const handleLanguageChange = async (languageCode) => {
    console.log('Changing language to:', languageCode);
    setPreferredLanguage(languageCode);
    await setPreferredLanguage(languageCode);
    if (isSpeaking) {
      stopSpeech();
    }
    setIsLanguageModalVisible(false);
  };

  const translateAllText = async (name, description, targetLanguage) => {
    if (targetLanguage === 'en') {
      setTranslatedName(name);
      setTranslatedDescription(description);
      setTranslatedLabels({
        rating: 'Rating',
        distance: 'Distance from Route',
        category: 'Category',
        source: 'Source',
        relevant: 'Relevant',
        translatingCaption: 'Translating into',
        yes: 'Yes',
        no: 'No',
      });
      startSpeech(name, description, targetLanguage);
      return;
    }

    setIsTranslating(true);
    try {
      console.log(`Translating name: "${name}" to ${targetLanguage}`);
      const nameResponse = await axios.get(
        'https://api.mymemory.translated.net/get',
        {
          params: {
            q: name,
            langpair: `en|${targetLanguage}`,
          },
        }
      );

      if (nameResponse.data.responseStatus !== 200) {
        throw new Error(
          `MyMemory API error for name: ${nameResponse.data.responseDetails}`
        );
      }

      console.log(
        `Translating description: "${description}" to ${targetLanguage}`
      );
      const descriptionResponse = await axios.get(
        'https://api.mymemory.translated.net/get',
        {
          params: {
            q: description,
            langpair: `en|${targetLanguage}`,
          },
        }
      );

      if (descriptionResponse.data.responseStatus !== 200) {
        throw new Error(
          `MyMemory API error for description: ${descriptionResponse.data.responseDetails}`
        );
      }

      const labelsToTranslate = {
        rating: 'Rating',
        distance: 'Distance from Route',
        category: 'Category',
        source: 'Source',
        relevant: 'Relevant',
        translatingCaption: 'Translating into',
        yes: 'Yes',
        no: 'No',
      };

      const translatedLabelsPromises = Object.entries(labelsToTranslate).map(
        async ([key, text]) => {
          console.log(
            `Translating label "${key}": "${text}" to ${targetLanguage}`
          );
          const response = await axios.get(
            'https://api.mymemory.translated.net/get',
            {
              params: {
                q: text,
                langpair: `en|${targetLanguage}`,
              },
            }
          );

          if (response.data.responseStatus !== 200) {
            throw new Error(
              `MyMemory API error for label ${key}: ${response.data.responseDetails}`
            );
          }

          return [key, response.data.responseData.translatedText];
        }
      );

      const translatedLabelsArray = await Promise.all(translatedLabelsPromises);
      const translatedLabelsObject = Object.fromEntries(translatedLabelsArray);

      setTranslatedName(nameResponse.data.responseData.translatedText);
      setTranslatedDescription(
        descriptionResponse.data.responseData.translatedText
      );
      setTranslatedLabels(translatedLabelsObject);

      console.log('Translation successful:', {
        translatedName: nameResponse.data.responseData.translatedText,
        translatedDescription:
          descriptionResponse.data.responseData.translatedText,
      });

      startSpeech(
        nameResponse.data.responseData.translatedText,
        descriptionResponse.data.responseData.translatedText,
        targetLanguage
      );
    } catch (error) {
      console.error('Error translating text:', error.message);
      Alert.alert(
        'Translation Error',
        'Unable to translate the content. Displaying in English.'
      );
      setTranslatedName(name);
      setTranslatedDescription(description);
      setTranslatedLabels({
        rating: 'Rating',
        distance: 'Distance from Route',
        category: 'Category',
        source: 'Source',
        relevant: 'Relevant',
        translatingCaption: 'Translating into',
        yes: 'Yes',
        no: 'No',
      });
      startSpeech(name, description, 'en');
    } finally {
      setIsTranslating(false);
    }
  };

  const startSpeech = (nameToSpeak, descriptionToSpeak, language) => {
    if (nameToSpeak && descriptionToSpeak) {
      const fullText = `${nameToSpeak}. ${descriptionToSpeak}`;
      console.log(`Starting speech for language ${language}: ${fullText}`);
      Speech.speak(fullText, {
        language: language,
        pitch: 1.0,
        rate: 1.0,
        onStart: () => {
          console.log('Speech started');
          setIsSpeaking(true);
        },
        onDone: () => {
          console.log('Speech finished');
          setIsSpeaking(false);
        },
        onStopped: () => {
          console.log('Speech stopped');
          setIsSpeaking(false);
        },
        onError: (error) => {
          console.warn(
            `Speech error for language ${language}: ${error}. Falling back to English.`
          );
          Speech.speak(fullText, { language: 'en' });
        },
      });
    } else {
      console.warn('Cannot start speech: name or description is missing');
    }
  };

  const stopSpeech = () => {
    console.log('Stopping speech');
    Speech.stop();
    setIsSpeaking(false);
  };

  const toggleSpeech = () => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      startSpeech(translatedName, translatedDescription, preferredLanguage);
    }
  };

  const handleImageError = (index) => {
    console.log(`Image at index ${index} failed to load`);
    setImageLoadErrors((prev) => ({ ...prev, [index]: true }));
  };

  const handleImageLoad = (index) => {
    console.log(`Image at index ${index} loaded successfully`);
  };

  const renderImages = () => {
    console.log('Rendering images for images:', location?.images);

    if (
      !location?.images ||
      !Array.isArray(location.images) ||
      location.images.length === 0
    ) {
      console.log('No images to render');
      return (
        <View style={styles.noImagesContainer}>
          <Text style={styles.noImagesText}>No images available</Text>
        </View>
      );
    }

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.imageScroll}
        contentContainerStyle={styles.imageScrollContent}
        pagingEnabled={true}
      >
        {location.images.map((item, index) =>
          imageLoadErrors[index] ? (
            <View key={index} style={styles.errorImageContainer}>
              <Text style={styles.errorImageText}>Images Unavailable..!</Text>
            </View>
          ) : (
            <Image
              key={index}
              source={{ uri: item }}
              style={styles.image}
              resizeMode="cover"
              onError={() => handleImageError(index)}
              onLoad={() => handleImageLoad(index)}
            />
          )
        )}
      </ScrollView>
    );
  };

  const renderRatingStars = () => {
    const rating = location.rating || 0;
    const fullStars = Math.floor(rating);
    const totalStars = 5;
    const stars = [];

    // Add filled stars
    for (let i = 0; i < fullStars; i++) {
      stars.push(
        <Ionicons
          key={`star-filled-${i}`}
          name="star"
          size={20}
          color="#FFD700" // Golden yellow for filled stars
        />
      );
    }

    // Add outlined stars
    for (let i = fullStars; i < totalStars; i++) {
      stars.push(
        <Ionicons
          key={`star-outline-${i}`}
          name="star-outline"
          size={20}
          color="#FFD700" // Same color for outline consistency
        />
      );
    }

    return (
      <View style={styles.ratingContainer}>
        <Text style={styles.infoLabel}>{translatedLabels.rating}: </Text>
        <View style={styles.starsContainer}>{stars}</View>
      </View>
    );
  };

  if (!location) {
    console.log('No location data provided to LocationModal');
    return (
      <Modalize ref={ref} snapPoint={500} modalHeight={100}>
        <View
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: 'bold', paddingTop: 20 }}>
            No Location Data
          </Text>
        </View>
      </Modalize>
    );
  }

  return (
    <Modalize ref={ref} snapPoint={500} modalHeight={700}>
      <View style={styles.modalContent}>
        {renderImages()}

        <View style={styles.headerRow}>
          <View style={styles.titleContainer}>
            <Text style={styles.modalTitle}>
              {translatedName || location.title || 'Unknown Location'}
            </Text>
            <Text style={styles.coordinatesText}>
              Lat: {location.latitude?.toFixed(4) || 'N/A'}, Lon:{' '}
              {location.longitude?.toFixed(4) || 'N/A'}
            </Text>
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.languageButton}
                onPress={() => setIsLanguageModalVisible(true)}
              >
                <Image
                  source={{
                    uri: `https://flagcdn.com/48x36/${LANGUAGE_FLAG_MAP[preferredLanguage]}.png`,
                  }}
                  style={styles.languageIcon}
                />
              </TouchableOpacity>
              <TouchableOpacity onPress={toggleSpeech}>
                <Ionicons
                  name={isSpeaking ? 'stop-circle' : 'play-circle'}
                  size={50}
                  color={isSpeaking ? '#FF4444' : '#000'}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <Modal
          visible={isLanguageModalVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setIsLanguageModalVisible(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setIsLanguageModalVisible(false)}
          >
            <View style={styles.languageModal}>
              <ScrollView style={styles.languageScroll}>
                {Object.entries(SUPPORTED_LANGUAGES).map(([code, name]) => (
                  <TouchableOpacity
                    key={code}
                    style={styles.languageOption}
                    onPress={() => handleLanguageChange(code)}
                  >
                    <Image
                      source={{
                        uri: `https://flagcdn.com/32x24/${LANGUAGE_FLAG_MAP[code]}.png`,
                      }}
                      style={styles.languageOptionIcon}
                    />
                    <Text style={styles.languageOptionText}>{name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>

        <View style={styles.contentContainer}>
          <View style={styles.infoContainer}>
            {renderRatingStars()}
            <Text style={styles.infoLabel}>
              {translatedLabels.distance}:{' '}
              {location.distance_km?.toFixed(2) || 'N/A'} km
            </Text>
            <Text style={styles.infoLabel}>
              {translatedLabels.category}: {location.category || 'N/A'}
            </Text>
            {/* <Text style={styles.infoLabel}>
              {translatedLabels.source}: {location.source || 'N/A'}
            </Text> */}
            <Text style={styles.infoLabel}>
              {translatedLabels.relevant}:{' '}
              {location.predicted_relevant === 1
                ? translatedLabels.yes
                : translatedLabels.no}
            </Text>
          </View>

          <View style={styles.descriptionContainer}>
            {translatedDescription ? (
              <Text style={styles.descriptionText}>
                {translatedDescription}
              </Text>
            ) : (
              <Text style={styles.descriptionText}>
                No description available
              </Text>
            )}
          </View>
        </View>

        {isTranslating && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#00FF00" />
            <Text style={styles.translatingCaption}>
              {translatedLabels.translatingCaption}{' '}
              {SUPPORTED_LANGUAGES[preferredLanguage]}...
            </Text>
          </View>
        )}
      </View>
    </Modalize>
  );
});

const styles = StyleSheet.create({
  modalContent: {
    backgroundColor: '#fff',
    paddingBottom: 20,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  translatingCaption: {
    marginTop: 20,
    fontSize: 18,
    color: '#000',
    textAlign: 'center',
  },
  headerRow: {
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  titleContainer: {
    flexDirection: 'column',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000',
  },
  coordinatesText: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginTop: 8,
  },
  languageButton: {
    width: 36,
    height: 36,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    overflow: 'hidden',
  },
  languageIcon: {
    width: 36,
    height: 46,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  languageModal: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    width: '80%',
    maxHeight: '70%',
  },
  languageScroll: {
    flexGrow: 1,
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  languageOptionIcon: {
    width: 32,
    height: 24,
    marginRight: 10,
    borderRadius: 4,
  },
  languageOptionText: {
    fontSize: 16,
    color: '#000',
  },
  imageScroll: {
    margin: 15,
    borderRadius: 8,
  },
  imageScrollContent: {
    alignItems: 'center',
  },
  image: {
    width: SCREEN_WIDTH - 30,
    height: 200,
    borderRadius: 8,
    marginRight: 8,
  },
  noImagesContainer: {
    padding: 20,
    alignItems: 'center',
  },
  noImagesText: {
    fontSize: 16,
    color: '#666',
  },
  errorImageContainer: {
    width: SCREEN_WIDTH - 30,
    height: 200,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  errorImageText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  contentContainer: {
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
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  starsContainer: {
    flexDirection: 'row',
  },
  descriptionContainer: {
    marginBottom: 15,
  },
  descriptionText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#444',
    textAlign: 'justify',
  },
});

export default LocationModal;