import React from 'react';
import { View, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemedText } from './ThemedText';
import { StyleSheet } from 'react-native';

interface Badge {
  id: number;
  name: string;
  icon: string;
  description?: string;
  color: string;
}

interface AchievementCardProps {
  badge: Badge;
  onPress?: () => void;
}

export const AchievementCard: React.FC<AchievementCardProps> = ({ badge, onPress }) => {
  const scaleValue = new Animated.Value(1);

  const handlePressIn = () => {
    Animated.spring(scaleValue, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleValue, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleValue }] }}>
      <TouchableOpacity
        style={styles.container}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
      >
        <View style={[styles.iconContainer, { backgroundColor: badge.color }]}>
          <Ionicons 
            name={badge.icon as keyof typeof Ionicons.glyphMap} 
            size={24} 
            color="#fff" 
          />
        </View>
        <ThemedText style={styles.name}>{badge.name}</ThemedText>
        {badge.description && (
          <ThemedText style={styles.description}>{badge.description}</ThemedText>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '30%',
    marginBottom: 20,
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  name: {
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '700',
    marginBottom: 4,
    color: '#1a1a1a',
  },
  description: {
    fontSize: 10,
    textAlign: 'center',
    color: '#6b7280',
    lineHeight: 14,
  },
});