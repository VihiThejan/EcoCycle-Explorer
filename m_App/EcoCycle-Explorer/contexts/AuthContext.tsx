import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  profile_pic?: string;
  userType: 'local' | 'foreigner';
  token: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  register: (userData: RegisterData) => Promise<boolean>;
  logout: () => Promise<void>;
  isLoading: boolean;
  isAuthenticated: boolean;
}

interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  password: string;
  userType: 'local' | 'foreigner';
  profile_pic?: string;
  nationality?: string;
  passportNumber?: string;
  nicNumber?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Helper function to get user-friendly error messages
const getErrorMessage = (errorMessage: string): string => {
  if (errorMessage.includes('Mobile Number Already Taken')) {
    return 'This mobile number is already registered. Please use a different number or try signing in.';
  }
  if (errorMessage.includes('User already Registered')) {
    return 'An account with this email already exists. Please try signing in instead.';
  }
  if (errorMessage.includes('Invalid username or password')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (errorMessage.includes('Please Verify your account first')) {
    return 'Please verify your email address before signing in. Check your inbox for the verification code.';
  }
  if (errorMessage.includes('Network request failed')) {
    return 'Unable to connect to server. Please check your internet connection and try again.';
  }
  if (errorMessage.includes('timeout')) {
    return 'Request timed out. Please check your connection and try again.';
  }
  
  // Return the original message if no specific case matches
  return errorMessage;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuthState();
  }, []);

  const checkAuthState = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      const token = await AsyncStorage.getItem('token');
      
      if (userData && token) {
        const parsedUser = JSON.parse(userData);
        setUser({ ...parsedUser, token });
      }
    } catch (error) {
      console.error('Error checking auth state:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      setIsLoading(true);
      console.log('🔐 Attempting login...');
      
      const response = await fetch('http://192.168.142.1:4000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      console.log('📥 Login response:', { status: response.status, message: data.message });

      if (!response.ok) {
        const friendlyMessage = getErrorMessage(data.message || 'Failed to sign in');
        Alert.alert('Sign In Failed', friendlyMessage);
        return false;
      }

      const userData = {
        id: data.user._id,
        firstName: data.user.firstName,
        lastName: data.user.lastName,
        email: data.user.email,
        mobile: data.user.mobile,
        profile_pic: data.user.profile_pic,
        userType: data.user.userType || 'local',
        token: data.token,
      };

      await AsyncStorage.setItem('user', JSON.stringify(userData));
      await AsyncStorage.setItem('token', data.token);
      setUser(userData);
      return true;
    } catch (error: any) {
      console.error('❌ Login error:', error);
      const friendlyMessage = getErrorMessage(error.message || 'Failed to sign in');
      Alert.alert('Connection Error', friendlyMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: RegisterData): Promise<boolean> => {
    try {
      setIsLoading(true);
      console.log('🔄 Attempting registration...');
      
      // Validate userData before sending
      if (!userData.userType || (userData.userType !== 'local' && userData.userType !== 'foreigner')) {
        Alert.alert('Validation Error', 'Please select a valid user type');
        return false;
      }

      const response = await fetch('http://192.168.142.1:4000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });
      console.log(response);
      

      const data = await response.json();
      console.log('📥 Registration response:', { status: response.status, message: data.message });

      if (!response.ok) {
        const friendlyMessage = getErrorMessage(data.message || 'Failed to register');
        Alert.alert('Registration Failed', friendlyMessage);
        return false;
      }

      Alert.alert(
        'Registration Successful! 🎉', 
        'Please check your email for a verification code to complete your account setup.',
        [{ text: 'OK', style: 'default' }]
      );
      return true;
    } catch (error: any) {
      console.error('❌ Registration error:', error);
      const friendlyMessage = getErrorMessage(error.message || 'Failed to register');
      Alert.alert('Connection Error', friendlyMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('token');
      setUser(null);
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const value = {
    user,
    login,
    register,
    logout,
    isLoading,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};