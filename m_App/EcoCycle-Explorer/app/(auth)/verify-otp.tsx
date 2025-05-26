import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Colors } from '@/constants/Colors';
import { styles } from '@/styles/authStyles';

export default function VerifyOTP() {
  const router = useRouter();
  const [otp, setOtp] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const verifyOtp = async () => {
    if (!otp || !email) {
      Alert.alert('Error', 'Please enter email and OTP');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://192.168.142.1:4000/api/auth/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, otp }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to verify OTP');
      }

      Alert.alert('Success', 'Account verified successfully!', [
        { text: 'OK', onPress: () => router.replace('/(auth)/signin') }
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to verify OTP');
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    if (!email) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    try {
      const response = await fetch('http://192.168.142.1:4000/api/auth/resend-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to resend OTP');
      }

      Alert.alert('Success', 'OTP resent successfully!');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to resend OTP');
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.formContainer}>
        <View style={styles.otpContainer}>
          <Ionicons name="mail-open" size={60} color={Colors.light.tint} style={{ alignSelf: 'center', marginBottom: 20 }} />
          <ThemedText type="title" style={styles.otpTitle}>Verify Your Email</ThemedText>
          <ThemedText style={styles.otpDescription}>
            We've sent a verification code to your email address. Please enter it below to complete your registration.
          </ThemedText>
          
          <View style={styles.inputContainer}>
            <Ionicons name="mail-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor={Colors.light.icon}
            />
          </View>

          <View style={styles.inputContainer}>
            <Ionicons name="key-outline" size={20} color={Colors.light.icon} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
              placeholderTextColor={Colors.light.icon}
            />
          </View>
          
          <TouchableOpacity 
            style={[styles.authButton, loading && styles.authButtonDisabled]} 
            onPress={verifyOtp}
            disabled={loading || !email || !otp}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
                <ThemedText style={styles.authButtonText}>Verify Account</ThemedText>
              </>
            )}
          </TouchableOpacity>
          
          <View style={styles.resendContainer}>
            <ThemedText style={styles.switchAuthQuestion}>Didn't receive the code? </ThemedText>
            <TouchableOpacity onPress={resendOtp}>
              <ThemedText style={styles.resendText}>Resend</ThemedText>
            </TouchableOpacity>
          </View>

          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={20} color={Colors.light.tint} style={{ marginRight: 8 }} />
            <ThemedText style={styles.backButtonText}>Back to Sign Up</ThemedText>
          </TouchableOpacity>
        </View>
      </View>
    </ThemedView>
  );
}