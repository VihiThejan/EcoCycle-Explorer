import React from 'react';
import { Ionicons, MaterialIcons, Feather } from '@expo/vector-icons';

export type IconLibrary = 'Ionicons' | 'MaterialIcons' | 'Feather';

export interface IconProps {
  name: string;
  library: IconLibrary;
  size: number;
  color: string;
}

export const renderIcon = (iconName: string, library: IconLibrary, size: number, color: string): React.ReactElement => {
  const iconProps = { size, color };
  
  switch (library) {
    case 'MaterialIcons':
      return React.createElement(MaterialIcons, { name: iconName as any, ...iconProps });
    case 'Feather':
      return React.createElement(Feather, { name: iconName as any, ...iconProps });
    case 'Ionicons':
    default:
      return React.createElement(Ionicons, { name: iconName as any, ...iconProps });
  }
};

export const getIconComponent = (library: IconLibrary) => {
  switch (library) {
    case 'MaterialIcons':
      return MaterialIcons;
    case 'Feather':
      return Feather;
    case 'Ionicons':
    default:
      return Ionicons;
  }
};

// Icon name type definitions for better type safety
export type IoniconsName = keyof typeof Ionicons.glyphMap;
export type MaterialIconsName = keyof typeof MaterialIcons.glyphMap;
export type FeatherName = keyof typeof Feather.glyphMap;

// Common icon mappings for consistent usage
export const commonIcons = {
  home: { name: 'home' as IoniconsName, library: 'Ionicons' as IconLibrary },
  search: { name: 'search' as IoniconsName, library: 'Ionicons' as IconLibrary },
  map: { name: 'map' as FeatherName, library: 'Feather' as IconLibrary },
  navigation: { name: 'navigation' as FeatherName, library: 'Feather' as IconLibrary },
  profile: { name: 'person' as IoniconsName, library: 'Ionicons' as IconLibrary },
  heart: { name: 'heart' as IoniconsName, library: 'Ionicons' as IconLibrary },
  star: { name: 'star' as IoniconsName, library: 'Ionicons' as IconLibrary },
  location: { name: 'location' as IoniconsName, library: 'Ionicons' as IconLibrary },
  bicycle: { name: 'bicycle' as IoniconsName, library: 'Ionicons' as IconLibrary },
  time: { name: 'time' as IoniconsName, library: 'Ionicons' as IconLibrary },
  weather: { name: 'sunny' as IoniconsName, library: 'Ionicons' as IconLibrary },
  mic: { name: 'mic' as IoniconsName, library: 'Ionicons' as IconLibrary },
  brain: { name: 'psychology' as MaterialIconsName, library: 'MaterialIcons' as IconLibrary },
  eco: { name: 'eco' as MaterialIconsName, library: 'MaterialIcons' as IconLibrary },
  route: { name: 'route' as MaterialIconsName, library: 'MaterialIcons' as IconLibrary },
  group: { name: 'group' as MaterialIconsName, library: 'MaterialIcons' as IconLibrary },
  zap: { name: 'zap' as FeatherName, library: 'Feather' as IconLibrary },
  add: { name: 'add' as IoniconsName, library: 'Ionicons' as IconLibrary },
  settings: { name: 'settings' as IoniconsName, library: 'Ionicons' as IconLibrary },
  notification: { name: 'notifications' as IoniconsName, library: 'Ionicons' as IconLibrary },
};