import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Colors } from '@/constants/Colors';
import { styles } from '@/styles/profileStyles';
import { uploadImageToCloudinary } from '@/utils/cloudinaryUpload';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_BASE_URL, API_ENDPOINTS } from '../../config/api';

interface UserData {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  profile_pic: string;
  cover_pic: string;
  bio: string;
}

export default function EditProfile() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState({ profile: false, cover: false });
  const [userData, setUserData] = useState<UserData>({
    firstName: '',
    lastName: '',
    email: '',
    mobile: '',
    profile_pic: '',
    cover_pic: '',
    bio: '',
  });

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}${API_ENDPOINTS.PROFILE}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (response.data) {
        setUserData({
          firstName: response.data.firstName || '',
          lastName: response.data.lastName || '',
          email: response.data.email || '',
          mobile: response.data.mobile || '',
          profile_pic: response.data.profile_pic || '',
          cover_pic: response.data.cover_pic || '',
          bio: response.data.bio || '',
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to fetch user data');
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async (type: 'profile' | 'cover') => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant camera roll permissions.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: type === 'profile' ? [1, 1] : [16, 9],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setUploading(prev => ({ ...prev, [type]: true }));
        try {
          const imageUrl = await uploadImageToCloudinary(
            result.assets[0].uri,
            `ecocycle/${type}s`
          );
          setUserData(prev => ({
            ...prev,
            [type === 'profile' ? 'profile_pic' : 'cover_pic']: imageUrl,
          }));
        } catch (error) {
          Alert.alert('Upload Error', 'Failed to upload image. Please try again.');
        } finally {
          setUploading(prev => ({ ...prev, [type]: false }));
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select image. Please try again.');
      setUploading(prev => ({ ...prev, [type]: false }));
    }
  };

  const updateProfile = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('token');
      
      // Update basic info
      await axios.patch(
        `${API_BASE_URL}/user/edit-details`,
        {
          firstName: userData.firstName,
          lastName: userData.lastName,
          mobile: userData.mobile,
          bio: userData.bio,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Update profile and cover pictures
      await axios.patch(
        `${API_BASE_URL}/user/change-profile-and-cover`,
        {
          profile_pic: userData.profile_pic,
          cover_pic: userData.cover_pic,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert('Success', 'Profile updated successfully!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const defaultProfileImage = 'https://via.placeholder.com/120x120/cccccc/ffffff?text=Profile';
  const defaultCoverImage = 'https://via.placeholder.com/400x200/cccccc/ffffff?text=Cover';

  if (loading && !userData.firstName) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.tint} />
        <ThemedText style={{ marginTop: 16 }}>Loading...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.editHeader}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={24} color={Colors.light.tint} />
            </TouchableOpacity>
            <ThemedText type="title" style={styles.editTitle}>Edit Profile</ThemedText>
            <TouchableOpacity
              style={[styles.headerButton, loading && styles.headerButtonDisabled]}
              onPress={updateProfile}
              disabled={loading}
            >
              <ThemedText style={[styles.saveButtonText, { color: Colors.light.tint }]}>
                Save
              </ThemedText>
            </TouchableOpacity>
          </View>

          {/* Cover Photo */}
          <View style={styles.editCoverContainer}>
            <Image 
              source={{ uri: userData.cover_pic || defaultCoverImage }}
              style={styles.editCoverPhoto}
              defaultSource={{ uri: defaultCoverImage }}
            />
            <TouchableOpacity
              style={styles.editCoverButton}
              onPress={() => pickImage('cover')}
              disabled={uploading.cover}
            >
              {uploading.cover ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="camera" size={20} color="#fff" />
              )}
            </TouchableOpacity>
          </View>

          {/* Profile Image */}
          <View style={styles.editProfileImageContainer}>
            <Image 
              source={{ uri: userData.profile_pic || defaultProfileImage }}
              style={styles.editProfileImage}
              defaultSource={{ uri: defaultProfileImage }}
            />
            <TouchableOpacity
              style={styles.editProfileImageButton}
              onPress={() => pickImage('profile')}
              disabled={uploading.profile}
            >
              {uploading.profile ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="camera" size={16} color="#fff" />
              )}
            </TouchableOpacity>
          </View>

          {/* Form Fields */}
          <View style={styles.editFormContainer}>
            <View style={styles.editInputRow}>
              <View style={[styles.editInputContainer, { flex: 1, marginRight: 8 }]}>
                <ThemedText style={styles.editInputLabel}>First Name</ThemedText>
                <TextInput
                  style={styles.editInput}
                  value={userData.firstName}
                  onChangeText={(text) => setUserData(prev => ({ ...prev, firstName: text }))}
                  placeholder="Enter first name"
                  placeholderTextColor={Colors.light.icon}
                />
              </View>
              <View style={[styles.editInputContainer, { flex: 1, marginLeft: 8 }]}>
                <ThemedText style={styles.editInputLabel}>Last Name</ThemedText>
                <TextInput
                  style={styles.editInput}
                  value={userData.lastName}
                  onChangeText={(text) => setUserData(prev => ({ ...prev, lastName: text }))}
                  placeholder="Enter last name"
                  placeholderTextColor={Colors.light.icon}
                />
              </View>
            </View>

            <View style={styles.editInputContainer}>
              <ThemedText style={styles.editInputLabel}>Email</ThemedText>
              <TextInput
                style={[styles.editInput, styles.editInputDisabled]}
                value={userData.email}
                editable={false}
                placeholder="Email address"
                placeholderTextColor={Colors.light.icon}
              />
            </View>

            <View style={styles.editInputContainer}>
              <ThemedText style={styles.editInputLabel}>Mobile</ThemedText>
              <TextInput
                style={styles.editInput}
                value={userData.mobile}
                onChangeText={(text) => setUserData(prev => ({ ...prev, mobile: text }))}
                placeholder="Enter mobile number"
                keyboardType="phone-pad"
                placeholderTextColor={Colors.light.icon}
              />
            </View>

            <View style={styles.editInputContainer}>
              <ThemedText style={styles.editInputLabel}>Bio</ThemedText>
              <TextInput
                style={[styles.editInput, styles.editTextArea]}
                value={userData.bio}
                onChangeText={(text) => setUserData(prev => ({ ...prev, bio: text }))}
                placeholder="Tell us about yourself..."
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                placeholderTextColor={Colors.light.icon}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}