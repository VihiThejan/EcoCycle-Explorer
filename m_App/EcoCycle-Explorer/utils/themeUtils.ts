import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  info: string;
}

export const lightTheme: ThemeColors = {
  primary: '#667eea',
  secondary: '#764ba2',
  accent: '#4facfe',
  background: '#f8fafc',
  surface: '#ffffff',
  text: '#1e293b',
  textSecondary: '#64748b',
  textTertiary: '#94a3b8',
  border: '#e2e8f0',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
};

export const darkTheme: ThemeColors = {
  primary: '#667eea',
  secondary: '#764ba2',
  accent: '#4facfe',
  background: '#0f172a',
  surface: '#1e293b',
  text: '#f1f5f9',
  textSecondary: '#cbd5e1',
  textTertiary: '#94a3b8',
  border: '#334155',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
};

// Fix gradient types to be readonly tuples
export const gradients = {
  primary: ['#667eea', '#764ba2'] as const,
  secondary: ['#4facfe', '#00f2fe'] as const,
  success: ['#10b981', '#34d399'] as const,
  warning: ['#f59e0b', '#fbbf24'] as const,
  error: ['#ef4444', '#f87171'] as const,
  info: ['#3b82f6', '#60a5fa'] as const,
  sunset: ['#FF6B6B', '#FF8E53'] as const,
  ocean: ['#4ECDC4', '#44A08D'] as const,
  forest: ['#10b981', '#34d399'] as const,
  sky: ['#45B7D1', '#96C93D'] as const,
  purple: ['#F093FB', '#F5576C'] as const,
  card: ['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.85)'] as const,
  cardDark: ['rgba(30,30,30,0.95)', 'rgba(40,40,40,0.85)'] as const,
} as const;

export const ThemeManager = {
  async getTheme(): Promise<'light' | 'dark'> {
    try {
      const savedTheme = await AsyncStorage.getItem('themePreference');
      return (savedTheme as 'light' | 'dark') || 'light';
    } catch {
      return 'light';
    }
  },

  async setTheme(theme: 'light' | 'dark'): Promise<void> {
    try {
      await AsyncStorage.setItem('themePreference', theme);
    } catch (error) {
      console.error('Failed to save theme preference:', error);
    }
  },

  getColors(isDark: boolean): ThemeColors {
    return isDark ? darkTheme : lightTheme;
  },

  getGradient<T extends keyof typeof gradients>(name: T): typeof gradients[T] {
    return gradients[name];
  },
};

export const getDifficultyColor = (difficulty: string): string => {
  switch (difficulty.toLowerCase()) {
    case 'easy':
      return '#10b981';
    case 'moderate':
      return '#f59e0b';
    case 'hard':
    case 'difficult':
      return '#ef4444';
    default:
      return '#6b7280';
  }
};

export const getCategoryColor = (category: string): string => {
  switch (category.toLowerCase()) {
    case 'religious':
    case 'temple':
      return '#8b5cf6';
    case 'historical':
    case 'heritage':
      return '#f59e0b';
    case 'nature':
    case 'park':
      return '#10b981';
    case 'cultural':
    case 'museum':
      return '#3b82f6';
    case 'adventure':
    case 'sports':
      return '#ef4444';
    default:
      return '#6b7280';
  }
};