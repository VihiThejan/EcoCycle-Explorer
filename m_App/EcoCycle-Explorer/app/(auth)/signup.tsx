import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Colors } from '@/constants/Colors';
import { styles } from '@/styles/authStyles';
import { useAuth } from '@/contexts/AuthContext';
import { uploadImageToCloudinary } from '@/utils/cloudinaryUpload';

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
  userType: 'local' | 'foreigner';
  nationality?: string;
  passportNumber?: string;
  nicNumber?: string;
  profile_pic?: string;
}

export default function SignUp() {
  const router = useRouter();
  const { register } = useAuth();
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    userType: 'local',
    nationality: '',
    passportNumber: '',
    nicNumber: '',
    profile_pic: '',
  });

  const updateFormData = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant camera roll permissions to upload a profile picture.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setImageLoading(true);
        try {
          const imageUrl = await uploadImageToCloudinary(result.assets[0].uri);
          updateFormData('profile_pic', imageUrl);
        } catch (error) {
          Alert.alert('Upload Error', 'Failed to upload image. Please try again.');
        } finally {
          setImageLoading(false);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select image. Please try again.');
      setImageLoading(false);
    }
  };

  const validateForm = (): boolean => {
    if (!formData.firstName.trim()) {
      Alert.alert('Validation Error', 'Please enter your first name');
      return false;
    }
    if (!formData.lastName.trim()) {
      Alert.alert('Validation Error', 'Please enter your last name');
      return false;
    }
    if (!formData.email.trim()) {
      Alert.alert('Validation Error', 'Please enter your email');
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      Alert.alert('Validation Error', 'Please enter a valid email address');
      return false;
    }
    if (!formData.mobile.trim()) {
      Alert.alert('Validation Error', 'Please enter your mobile number');
      return false;
    }
    if (formData.mobile.length < 10) {
      Alert.alert('Validation Error', 'Please enter a valid mobile number');
      return false;
    }
    if (!formData.password) {
      Alert.alert('Validation Error', 'Please enter a password');
      return false;
    }
    if (formData.password.length < 6) {
      Alert.alert('Validation Error', 'Password must be at least 6 characters long');
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      Alert.alert('Validation Error', 'Passwords do not match');
      return false;
    }
    if (formData.userType === 'foreigner') {
      if (!formData.nationality?.trim()) {
        Alert.alert('Validation Error', 'Please enter your nationality');
        return false;
      }
      if (!formData.passportNumber?.trim()) {
        Alert.alert('Validation Error', 'Please enter your passport number');
        return false;
      }
    } else {
      if (!formData.nicNumber?.trim()) {
        Alert.alert('Validation Error', 'Please enter your NIC number');
        return false;
      }
    }
    return true;
  };

  const handleSignUp = async () => {
    if (!validateForm()) return;

    setLoading(true);
    const success = await register({
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      email: formData.email.trim().toLowerCase(),
      mobile: formData.mobile.trim(),
      password: formData.password,
      userType: formData.userType,
      profile_pic: formData.profile_pic,
      nationality: formData.userType === 'foreigner' ? formData.nationality?.trim() : undefined,
      passportNumber: formData.userType === 'foreigner' ? formData.passportNumber?.trim() : undefined,
      nicNumber: formData.userType === 'local' ? formData.nicNumber?.trim() : undefined,
    });

    if (success) {
      router.push('/(auth)/verify-otp');
    }
    setLoading(false);
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 50 }}
        >
          <View style={styles.logoContainer}>
            <Ionicons name="bicycle" size={80} color={Colors.light.tint} />
            <ThemedText type="title" style={styles.title}>Join EcoCycle</ThemedText>
            <ThemedText style={styles.subtitle}>
              Create your account to start exploring sustainable cycling routes
            </ThemedText>
          </View>

          <View style={styles.formContainer}>
            {/* Profile Image Upload */}
            <View style={styles.profileImageContainer}>
              <TouchableOpacity
                style={styles.profileImageButton}
                onPress={pickImage}
                disabled={imageLoading}
              >
                {imageLoading ? (
                  <View style={styles.profileImagePlaceholder}>
                    <ActivityIndicator size="small" color={Colors.light.tint} />
                  </View>
                ) : formData.profile_pic ? (
                  <Image source={{ uri: formData.profile_pic }} style={styles.profileImage} />
                ) : (
                  <View style={styles.profileImagePlaceholder}>
                    <Ionicons name="camera" size={30} color={Colors.light.icon} />
                  </View>
                )}
              </TouchableOpacity>
              <ThemedText style={styles.profileImageText}>
                {formData.profile_pic ? 'Tap to change photo' : 'Add profile photo'}
              </ThemedText>
            </View>

            {/* User Type Selection */}
            <View style={styles.userTypeContainer}>
              <ThemedText style={styles.sectionTitle}>I am a:</ThemedText>
              <View style={styles.userTypeButtons}>
                <TouchableOpacity
                  style={[
                    styles.userTypeButton,
                    formData.userType === 'local' && styles.userTypeButtonSelected,
                  ]}
                  onPress={() => updateFormData('userType', 'local')}
                >
                  <Ionicons
                    name="location"
                    size={20}
                    color={formData.userType === 'local' ? '#fff' : '#333'}
                  />
                  <ThemedText
                    style={[
                      styles.userTypeButtonText,
                      formData.userType === 'local' && styles.userTypeButtonTextSelected,
                    ]}
                  >
                    Local Resident
                  </ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.userTypeButton,
                    formData.userType === 'foreigner' && styles.userTypeButtonSelected,
                  ]}
                  onPress={() => updateFormData('userType', 'foreigner')}
                >
                  <Ionicons
                    name="airplane"
                    size={20}
                    color={formData.userType === 'foreigner' ? '#fff' : '#333'}
                  />
                  <ThemedText
                    style={[
                      styles.userTypeButtonText,
                      formData.userType === 'foreigner' && styles.userTypeButtonTextSelected,
                    ]}
                  >
                    Tourist/Foreigner
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>

            {/* Name Fields */}
            <View style={styles.inputRow}>
              <View style={[styles.inputContainer, { flex: 1, marginRight: 8 }]}>
                <Ionicons name="person-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="First Name"
                  value={formData.firstName}
                  onChangeText={(text) => updateFormData('firstName', text)}
                  placeholderTextColor={Colors.light.icon}
                />
              </View>
              <View style={[styles.inputContainer, { flex: 1, marginLeft: 8 }]}>
                <Ionicons name="person-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Last Name"
                  value={formData.lastName}
                  onChangeText={(text) => updateFormData('lastName', text)}
                  placeholderTextColor={Colors.light.icon}
                />
              </View>
            </View>

            {/* Email */}
            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email Address"
                value={formData.email}
                onChangeText={(text) => updateFormData('email', text)}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor={Colors.light.icon}
              />
            </View>

            {/* Mobile */}
            <View style={styles.inputContainer}>
              <Ionicons name="call-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Mobile Number"
                value={formData.mobile}
                onChangeText={(text) => updateFormData('mobile', text)}
                keyboardType="phone-pad"
                placeholderTextColor={Colors.light.icon}
              />
            </View>

            {/* Conditional Fields based on User Type */}
            {formData.userType === 'local' ? (
              <View style={styles.inputContainer}>
                <Ionicons name="card-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="NIC Number"
                  value={formData.nicNumber}
                  onChangeText={(text) => updateFormData('nicNumber', text)}
                  placeholderTextColor={Colors.light.icon}
                />
              </View>
            ) : (
              <>
                <View style={styles.inputContainer}>
                  <Ionicons name="flag-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Nationality"
                    value={formData.nationality}
                    onChangeText={(text) => updateFormData('nationality', text)}
                    placeholderTextColor={Colors.light.icon}
                  />
                </View>
                <View style={styles.inputContainer}>
                  <Ionicons name="document-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Passport Number"
                    value={formData.passportNumber}
                    onChangeText={(text) => updateFormData('passportNumber', text)}
                    placeholderTextColor={Colors.light.icon}
                  />
                </View>
              </>
            )}

            {/* Password */}
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Password (min. 6 characters)"
                value={formData.password}
                onChangeText={(text) => updateFormData('password', text)}
                secureTextEntry={!showPassword}
                placeholderTextColor={Colors.light.icon}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color={Colors.light.icon}
                />
              </TouchableOpacity>
            </View>

            {/* Confirm Password */}
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Confirm Password"
                value={formData.confirmPassword}
                onChangeText={(text) => updateFormData('confirmPassword', text)}
                secureTextEntry={!showConfirmPassword}
                placeholderTextColor={Colors.light.icon}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                <Ionicons
                  name={showConfirmPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color={Colors.light.icon}
                />
              </TouchableOpacity>
            </View>

            {/* Sign Up Button */}
            <TouchableOpacity
              style={[styles.authButton, loading && styles.authButtonDisabled]}
              onPress={handleSignUp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="person-add" size={20} color="#fff" style={{ marginRight: 8 }} />
                  <ThemedText style={styles.authButtonText}>Create Account</ThemedText>
                </>
              )}
            </TouchableOpacity>

            {/* Sign In Link */}
            <View style={styles.switchAuthContainer}>
              <ThemedText style={styles.switchAuthQuestion}>Already have an account? </ThemedText>
              <TouchableOpacity onPress={() => router.push('/(auth)/signin')}>
                <ThemedText style={styles.switchAuthText}>Sign In</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}