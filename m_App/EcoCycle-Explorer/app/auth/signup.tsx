import React, { useState, useEffect } from 'react';
import { View, TextInput, TouchableOpacity, ActivityIndicator, Alert, Image, ScrollView, ImageBackground } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Colors } from '@/constants/Colors';
import { styles } from '@/styles/authStyles';

export default function SignUp() {
  const router = useRouter();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);

  // Check if user is already authenticated
  useEffect(() => {
    const checkAuth = async () => {
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        router.replace('/(tabs)');
      }
    };
    
    checkAuth();
  }, []);

  const validateForm = () => {
    if (!firstName || !lastName || !email || !mobile || !password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return false;
    }
    
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return false;
    }
    
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return false;
    }
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return false;
    }
    
    return true;
  };

  const handleSignUp = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      // Use your local IP address instead of localhost when testing with Expo Go on a physical device
      const response = await fetch('http://192.168.114.175:4000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          mobile,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to sign up');
      }

      if (data.status === 'SUCCESS') {
        Alert.alert('Success', 'Verification OTP sent to your email');
        setShowOtpInput(true);
      } else {
        Alert.alert('Error', data.message || 'Something went wrong');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to sign up');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (!otp) {
      Alert.alert('Error', 'Please enter the OTP');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://192.168.114.175:4000/api/auth/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          otp,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to verify OTP');
      }

      Alert.alert(
        'Success', 
        'Account verified successfully. Please sign in.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/auth/signin')
          }
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to verify OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ImageBackground 
        source={require('@/assets/images/bicycle-pattern.png')} 
        style={styles.backgroundImage} 
        resizeMode="cover"
      />
      
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.logoContainer}>
          <Image 
            source={require('@/assets/images/eco-cycle-logo.png')} 
            style={styles.logo} 
            resizeMode="contain"
          />
          <Ionicons 
            name="bicycle" 
            size={50} 
            color={Colors.light.tint} 
            style={styles.bicycleIcon}
          />
          <ThemedText type="title" style={styles.title}>EcoCycle Explorer</ThemedText>
        </View>

        <View style={styles.formContainer}>
          <ThemedText type="subtitle" style={styles.subtitle}>
            {showOtpInput ? 'Verify Account' : 'Create Account'}
          </ThemedText>
          
          {!showOtpInput ? (
            <>
              <View style={styles.inputContainer}>
                <Ionicons name="person-outline" size={22} color={Colors.light.icon} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="First Name"
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholderTextColor={Colors.light.icon}
                />
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="person-outline" size={22} color={Colors.light.icon} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Last Name"
                  value={lastName}
                  onChangeText={setLastName}
                  placeholderTextColor={Colors.light.icon}
                />
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="mail-outline" size={22} color={Colors.light.icon} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholderTextColor={Colors.light.icon}
                />
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="call-outline" size={22} color={Colors.light.icon} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Mobile Number"
                  value={mobile}
                  onChangeText={setMobile}
                  keyboardType="phone-pad"
                  placeholderTextColor={Colors.light.icon}
                />
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed-outline" size={22} color={Colors.light.icon} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  placeholderTextColor={Colors.light.icon}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                  <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={22} color={Colors.light.icon} />
                </TouchableOpacity>
              </View>

              <View style={styles.inputContainer}>
                <Ionicons name="lock-closed-outline" size={22} color={Colors.light.icon} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  placeholderTextColor={Colors.light.icon}
                />
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeIcon}>
                  <Ionicons name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} size={22} color={Colors.light.icon} />
                </TouchableOpacity>
              </View>

              <TouchableOpacity 
                style={styles.authButton} 
                onPress={handleSignUp}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <ThemedText style={styles.authButtonText}>Sign Up</ThemedText>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.otpContainer}>
                <ThemedText style={styles.otpTitle}>Verify Your Email</ThemedText>
                <ThemedText style={styles.otpDescription}>
                  We've sent a verification code to {email}. Please enter it below.
                </ThemedText>
                
                <View style={styles.inputContainer}>
                  <Ionicons name="key-outline" size={22} color={Colors.light.icon} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter OTP"
                    value={otp}
                    onChangeText={setOtp}
                    keyboardType="number-pad"
                    placeholderTextColor={Colors.light.icon}
                  />
                </View>
                
                <TouchableOpacity 
                  style={styles.authButton} 
                  onPress={verifyOtp}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <ThemedText style={styles.authButtonText}>Verify</ThemedText>
                  )}
                </TouchableOpacity>
                
                <View style={styles.resendContainer}>
                  <ThemedText>Didn't receive the code? </ThemedText>
                  <TouchableOpacity onPress={handleSignUp}>
                    <ThemedText style={styles.resendText}>Resend</ThemedText>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
          
          {!showOtpInput && (
            <View style={styles.switchAuthContainer}>
              <ThemedText>Already have an account? </ThemedText>
              <TouchableOpacity onPress={() => router.push('/auth/signin')}>
                <ThemedText style={styles.switchAuthText}>Sign In</ThemedText>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </ThemedView>
  );
}
