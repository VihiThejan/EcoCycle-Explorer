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
  const { getCordinates } = params;
  const { setDestination } = useLocation();

  const [state, setState] = useState({
    destinationCodes: {},
  });

  const { destinationCodes } = state;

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
    setState({
      ...state,
      destinationCodes: {
        latitude: lat,
        longitude: lng,
      },
    });
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.innerContainer}>
            <Text style={styles.title}>Where are you headed?</Text>
            <View style={styles.inputContainer}>
              <AddressPickup
                placeholderText="Enter Destination Point"
                fetchAddress={fetchDestinationCords}
              />
            </View>
            <CustomBtn
              btnText="Done"
              btnStyle={styles.doneButton}
              onPress={onDone}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 50,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    flex: 1,
  },
  innerContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 40,
  },
  doneButton: {
    marginTop: 24,
    backgroundColor: '#c3c3c3',
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
});
