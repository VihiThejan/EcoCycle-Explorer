export interface RouteData {
  id: string;
  name: string;
  distance: string;
  difficulty: 'Easy' | 'Moderate' | 'Hard';
  rating: number;
  estimatedTime: string;
  image: string;
  description: string;
  coordinates?: { latitude: number; longitude: number }[];
  elevation?: number;
  terrain: string[];
  highlights: string[];
}

export interface AttractionData {
  id: string;
  name: string;
  distance: string;
  category: string;
  rating: number;
  image: string;
  latitude: number;
  longitude: number;
  description?: string;
  openingHours?: string;
  entryFee?: string;
}

export interface WeatherData {
  temp: string;
  condition: string;
  icon: string;
  location: string;
  humidity?: number;
  windSpeed?: number;
  uvIndex?: number;
}

export const FEATURED_ROUTES: RouteData[] = [
  // {
  //   id: '1',
  //   name: 'Colombo Coastal Paradise',
  //   distance: '12 km',
  //   difficulty: 'Easy',
  //   rating: 4.8,
  //   estimatedTime: '45 min',
  //   image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80',
  //   description: "Experience breathtaking ocean views along Colombo's premium coastal cycling route with dedicated bike lanes.",
  //   terrain: ['coastal', 'flat', 'paved'],
  //   highlights: ['Galle Face Green', 'Viharamahadevi Park', 'Independence Square'],
  //   elevation: 10,
  // },
  // {
  //   id: '2',
  //   name: 'Kandy Hill Adventure',
  //   distance: '25 km',
  //   difficulty: 'Moderate',
  //   rating: 4.6,
  //   estimatedTime: '2h 15min',
  //   image: 'https://images.unsplash.com/photo-1505142468610-359e7d316be0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80',
  //   description: 'Discover ancient temples and lush tea plantations in the cultural heart of Sri Lanka with moderate climbs.',
  //   terrain: ['hilly', 'mixed', 'scenic'],
  //   highlights: ['Temple of the Tooth', 'Royal Botanical Gardens', 'Kandy Lake'],
  //   elevation: 350,
  // },
  // {
  //   id: '3',
  //   name: 'Galle Fort Heritage',
  //   distance: '8 km',
  //   difficulty: 'Easy',
  //   rating: 4.9,
  //   estimatedTime: '30 min',
  //   image: 'https://images.unsplash.com/photo-1586028363732-d16f0e9e3a9b?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80',
  //   description: 'Journey through 400 years of history in this UNESCO World Heritage site with cobblestone streets.',
  //   terrain: ['historic', 'flat', 'cobblestone'],
  //   highlights: ['Galle Fort', 'Dutch Hospital', 'Lighthouse'],
  //   elevation: 5,
  // },
];

export const NEARBY_ATTRACTIONS: AttractionData[] = [
  {
    id: '1',
    name: 'Temple of the Tooth',
    distance: '2.5 km',
    category: 'Religious',
    rating: 4.7,
    image: 'https://images.unsplash.com/photo-1605649487212-47bdab064df7?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80',
    latitude: 7.2936,
    longitude: 80.6413,
    description: 'Sacred Buddhist temple housing a tooth relic of Buddha',
    openingHours: '5:30 AM - 8:00 PM',
    entryFee: 'Rs. 1500',
  },
  {
    id: '2',
    name: 'Sigiriya Rock Fortress',
    distance: '15 km',
    category: 'Historical',
    rating: 4.9,
    image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80',
    latitude: 7.9570,
    longitude: 80.7603,
    description: 'Ancient rock fortress and UNESCO World Heritage Site',
    openingHours: '7:00 AM - 5:30 PM',
    entryFee: 'Rs. 4950',
  },
  {
    id: '3',
    name: 'Yala National Park',
    distance: '8 km',
    category: 'Nature',
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1564760055775-d63b17a55c44?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80',
    latitude: 6.3698,
    longitude: 81.5046,
    description: 'Famous for its leopard population and diverse wildlife',
    openingHours: '6:00 AM - 6:00 PM',
    entryFee: 'Rs. 3000',
  },
  {
    id: '4',
    name: 'Pinnawala Elephant Orphanage',
    distance: '20 km',
    category: 'Nature',
    rating: 4.5,
    image: 'https://images.unsplash.com/photo-1551969014-7d2c4cddf0b6?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80',
    latitude: 7.3000,
    longitude: 80.3833,
    description: 'Home to orphaned and injured elephants',
    openingHours: '8:30 AM - 5:30 PM',
    entryFee: 'Rs. 2500',
  },
];

export const QUICK_ACTIONS = [
  {
    id: '1',
    title: 'Smart Routes',
    subtitle: 'AI-powered',
    icon: 'psychology',
    iconLib: 'MaterialIcons' as const,
    color: '#FF6B6B',
    gradient: ['#FF6B6B', '#FF8E53'] as const,
    route: '/(tabs)/routes',
  },
  {
    id: '2',
    title: 'Voice Guide',
    subtitle: 'Hands-free',
    icon: 'mic',
    iconLib: 'Ionicons' as const,
    color: '#4ECDC4',
    gradient: ['#4ECDC4', '#44A08D'] as const,
    route: '/VoiceNavigation',
  },
  {
    id: '3',
    title: 'Live Map',
    subtitle: 'Real-time',
    icon: 'map',
    iconLib: 'Feather' as const,
    color: '#45B7D1',
    gradient: ['#45B7D1', '#96C93D'] as const,
    route: '/(tabs)/map',
  },
  {
    id: '4',
    title: 'Navigate',
    subtitle: 'GPS ready',
    icon: 'navigation',
    iconLib: 'Feather' as const,
    color: '#F093FB',
    gradient: ['#F093FB', '#F5576C'] as const,
    route: '/(tabs)/trackLocation',
  },
];

export const ECO_TIPS = [
  {
    id: '1',
    title: '🌱 Eco-Friendly Tip',
    content: 'Bring a reusable water bottle on your cycling adventures to reduce plastic waste. Sri Lanka has many refill stations available!',
    icon: 'eco',
    color: '#10b981',
  },
  {
    id: '2',
    title: '♻️ Reduce Carbon Footprint',
    content: 'Choose cycling over motorized transport. Every kilometer cycled saves approximately 0.5kg of CO2 emissions!',
    icon: 'eco',
    color: '#3b82f6',
  },
  {
    id: '3',
    title: '🌿 Support Local',
    content: 'Stop at local shops and eateries during your rides. Supporting local businesses helps preserve Sri Lankan culture and economy.',
    icon: 'eco',
    color: '#8b5cf6',
  },
];

export const WEATHER_ICONS = {
  sunny: 'sunny',
  cloudy: 'cloudy',
  rainy: 'rainy',
  stormy: 'thunderstorm',
  snowy: 'snow',
  misty: 'partly-sunny',
} as const;