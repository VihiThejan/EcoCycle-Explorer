import React, { useState, useContext } from 'react';
import { View, TextInput, TouchableOpacity, ActivityIndicator, Alert, Image, ImageBackground } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Colors } from '@/constants/Colors';
import { styles } from '@/styles/authStyles';
import { AuthContext } from '../_layout';

export default function SignIn() {
  const router = useRouter();
  const { setIsAuthenticated } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSignIn = async () => {
    // Basic validation
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      // Use your local IP address instead of localhost when testing with Expo Go on a physical device
      const response = await fetch('http://192.168.114.175:4000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to sign in');
      }

      // Store user data and token
      await AsyncStorage.setItem('user', JSON.stringify({
        id: data.user._id,
        email: data.user.email,
        token: data.token,
        name: `${data.user.firstName} ${data.user.lastName}`,
      }));

      // Update authentication state
      setIsAuthenticated(true);
      
      // Explicitly navigate to the tabs/index page
      router.replace('/(tabs)');
    } catch (error : any) {
      Alert.alert('Error', error.message || 'Failed to sign in');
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
        <ThemedText type="subtitle" style={styles.subtitle}>Welcome Back</ThemedText>
        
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

        <TouchableOpacity style={styles.forgotPassword}>
          <ThemedText style={styles.forgotPasswordText}>Forgot Password?</ThemedText>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.authButton} 
          onPress={handleSignIn}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <ThemedText style={styles.authButtonText}>Sign In</ThemedText>
          )}
        </TouchableOpacity>

        <View style={styles.switchAuthContainer}>
          <ThemedText>Don't have an account? </ThemedText>
          <TouchableOpacity onPress={() => router.push('/auth/signup')}>
            <ThemedText style={styles.switchAuthText}>Sign Up</ThemedText>
          </TouchableOpacity>
        </View>
      </View>
    </ThemedView>
  );
}
