import 'react-native-get-random-values';
import {
  StyleSheet,
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import React, { useState } from 'react';
import AddressPickup from '../../components/LocationSearch/AddressPickup';
import CustomBtn from '../../components/LocationSearch/CustomButton';
import { useNavigation } from '@react-navigation/native';
import { showError, showSuccess } from '../../components/LocationSearch/HelperFunction';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useLocation } from '@/components/LocationSearch/LocationContext';

export default function ChooseLocation() {
  const navigation = useNavigation();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { setDestination } = useLocation();

  const [destinationCodes, setDestinationCodes] = useState({});

  const checkValid = () => {
    if (Object.keys(destinationCodes).length === 0) {
      showError('Please enter your destination location');
      return false;
    }
    return true;
  };

  const onDone = () => {
    if (checkValid()) {
      setDestination(destinationCodes);
      showSuccess('Choose your road now..');
      navigation.goBack();
    }
  };

  const fetchDestinationCords = (lat, lng) => {
    setDestinationCodes({ latitude: lat, longitude: lng });
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView style={styles.scrollView} keyboardShouldPersistTaps="handled">
          <View style={styles.innerContainer}>
            <Text style={styles.title}>Where are you headed?</Text>
            <View style={styles.inputContainer}>
              <AddressPickup
                placeholderText="Enter Destination Point"
                fetchAddress={fetchDestinationCords}
              />
            </View>
            <CustomBtn btnText="Done" btnStyle={styles.doneButton} onPress={onDone} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E8F5E9',
    paddingTop: 50,
    paddingHorizontal: 20,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  innerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 30,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#2E7D32',
    textAlign: 'center',
  },
  inputContainer: {
    width: '100%',
    backgroundColor: '#C8E6C9',
    borderRadius: 10,
    padding: 15,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  doneButton: {
    width: '100%',
    backgroundColor: '#4CAF50',
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
  doneButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});