import { Stack } from 'expo-router';
import React from 'react';

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="signin" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="verify-otp" />
      <Stack.Screen 
        name="debug" 
        options={{ 
          headerShown: true, 
          title: 'Network Debug',
          headerBackTitle: 'Back'
        }} 
      />
    </Stack>
  );
}