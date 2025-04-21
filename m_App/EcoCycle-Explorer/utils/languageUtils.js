import AsyncStorage from '@react-native-async-storage/async-storage';

// Supported languages (expanded to include main world languages)
const SUPPORTED_LANGUAGES = {
  en: 'English',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  si: 'Sinhala',
  ta: 'Tamil',
  zh: 'Chinese (Mandarin)', // Simplified Chinese
  hi: 'Hindi',
  ar: 'Arabic',
  pt: 'Portuguese',
  ru: 'Russian',
  ja: 'Japanese',
  ko: 'Korean',
  it: 'Italian',
  nl: 'Dutch',
  tr: 'Turkish',
  pl: 'Polish',
  vi: 'Vietnamese',
  th: 'Thai',
  sw: 'Swahili',
};

// Store the user's preferred language
export const setPreferredLanguage = async (languageCode) => {
  try {
    await AsyncStorage.setItem('preferredLanguage', languageCode);
  } catch (error) {
    console.error('Error setting preferred language:', error);
  }
};

// Retrieve the user's preferred language (default to English if not set)
export const getPreferredLanguage = async () => {
  try {
    const language = await AsyncStorage.getItem('preferredLanguage');
    return language && SUPPORTED_LANGUAGES[language] ? language : 'en';
  } catch (error) {
    console.error('Error getting preferred language:', error);
    return 'en';
  }
};

export { SUPPORTED_LANGUAGES };