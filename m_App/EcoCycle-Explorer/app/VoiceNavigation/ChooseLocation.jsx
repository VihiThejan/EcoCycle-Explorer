import 'react-native-get-random-values';
import {
  StyleSheet,
  Text,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import React, { useState } from 'react';
import AddressPickup from '../../components/LocationSearch/AddressPickup';
import CustomBtn from '../../components/LocationSearch/CustomButton';
import {useNavigation} from '@react-navigation/native';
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
    // pickupCodes: {},
    destinationCodes: {},
  });

  const {destinationCodes} = state;

  const checkValid = () => {
    // if (Object.keys(pickupCodes).length === 0) {
    //   showError('Please enter your pickup location');
    //   return false;
    // }
    if (Object.keys(destinationCodes).length === 0) {
      showError('Please enter your destination location');
      return false;
    }
    return true;
  };

  // const onDone = () => {
  //   // props.route.params.getCordinates({
  //   //   pickupCodes,
  //   //   destinationCodes,
  //   // });
  //   // navigation.goBack();
  //   const isValid = checkValid();
  //   if (isValid) {
  //     params.getCordinates({
  //       // pickupCodes,
  //       destinationCodes,
  //     });
  //     showSuccess("Choose your road now..")
  //     navigation.goBack();
  //   }
  // };

  const onDone = () => {
  if (checkValid()) {
    setDestination(destinationCodes);
    showSuccess('Choose your road now..');
    navigation.goBack();
  }
};

  // const fetchAddressCords = (lat, lng) => {
  //   setState({
  //     ...state,
  //     pickupCodes: {
  //       latitude: lat,
  //       longitude: lng,
  //     },
  //   });
  // };

  const fetchDestinationCords = (lat, lng) => {
    setState({
      ...state,
      destinationCodes: {
        latitude: lat,
        longitude: lng,
      },
    });
  };

  // console.log("Props", props);

  return (
    <View style={styles.container}>
      <ScrollView
        style={{backgroundColor: '#fff', flex: 1, padding: 24}}
        keyboardShouldPersistTaps="handled">
        <View style={styles.innerContainer}>
          {/* <AddressPickup
            placeholderText="Enter Starting Point"
            fetchAddress={fetchAddressCords}
          /> */}
          <View style={{marginBottom: 24}} />
          <AddressPickup
            placeholderText="Enter Destination Point"
            fetchAddress={fetchDestinationCords}
          />
        </View>
        <CustomBtn
          btnText="Done"
          btnStyle={{marginTop: 24}}
          //   onPress={() => navigation.goBack()}
          onPress={onDone}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 24,
  },
  innerContainer: {
    flex: 1,
  },
});
