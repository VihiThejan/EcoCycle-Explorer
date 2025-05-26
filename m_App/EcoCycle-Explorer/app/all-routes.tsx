import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Image,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedView } from '@/components/ThemedView';
import { ThemedText } from '@/components/ThemedText';
import { Colors } from '@/constants/Colors';
import { FEATURED_ROUTES } from '@/constants/AppData';
import { useAttractions } from '@/contexts/AttractionContext';
import { getDifficultyColor, getCategoryColor } from '@/utils/themeUtils';
import { allRoutesStyles as styles } from '@/styles/allRoutesStyles';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchBar } from '@/components/common/SearchBar';
import { Stack } from 'expo-router';

// Hide the default Expo Router header
export const options = {
  headerShown: false,
};

interface TabItem {
  id: string;
  title: string;
  count: number;
}

export default function AllRoutes() {
  const router = useRouter();
  const { featuredAttractions, loading: attractionsLoading, refreshAttractions } = useAttractions();
  
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [filteredData, setFilteredData] = useState<any[]>([]);

  const tabs: TabItem[] = [
    { id: 'all', title: 'All', count: FEATURED_ROUTES.length + featuredAttractions.length },
    { id: 'routes', title: 'Cycling Routes', count: FEATURED_ROUTES.length },
    { id: 'attractions', title: 'Attractions', count: featuredAttractions.length },
  ];

  useEffect(() => {
    filterData();
  }, [activeTab, searchQuery, featuredAttractions]);

  const filterData = () => {
    let data: any[] = [];
    
    if (activeTab === 'all') {
      data = [
        ...FEATURED_ROUTES.map(route => ({ ...route, type: 'route' })),
        ...featuredAttractions.map(attraction => ({ ...attraction, type: 'attraction' }))
      ];
    } else if (activeTab === 'routes') {
      data = FEATURED_ROUTES.map(route => ({ ...route, type: 'route' }));
    } else if (activeTab === 'attractions') {
      data = featuredAttractions.map(attraction => ({ ...attraction, type: 'attraction' }));
    }

    if (searchQuery) {
      data = data.filter(item => 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    setFilteredData(data);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAttractions();
    setRefreshing(false);
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.itemCard}
      onPress={() => {
        if (item.type === 'route') {
          router.push(`/route-details/${item.id}` as any);
        } else {
          const lat = item.latitude || 0;
          const lng = item.longitude || 0;
          router.push({
            pathname: '/(tabs)/trackLocation',
            params: {
              destinationName: item.name,
              destinationLat: lat.toString(),
              destinationLng: lng.toString(),
            }
          });
        }
      }}
      activeOpacity={0.8}
    >
      <View style={styles.imageContainer}>
        <Image 
          source={{ 
            uri: item.type === 'route' ? item.image : (item.images?.[0] || 'https://via.placeholder.com/300x200')
          }} 
          style={styles.itemImage} 
        />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.8)']}
          style={styles.imageOverlay}
        />
        <View style={styles.badgeContainer}>
          {item.type === 'route' ? (
            <View style={[styles.badge, { backgroundColor: getDifficultyColor(item.difficulty) }]}>
              <Text style={styles.badgeText}>{item.difficulty}</Text>
            </View>
          ) : (
            <View style={[styles.badge, { backgroundColor: getCategoryColor(item.category) }]}>
              <Text style={styles.badgeText}>{item.category}</Text>
            </View>
          )}
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={14} color="#FFD700" />
            <Text style={styles.ratingText}>{item.rating}</Text>
          </View>
        </View>
      </View>
      
      <View style={styles.itemContent}>
        <ThemedText style={styles.itemTitle}>{item.name}</ThemedText>
        
        <View style={styles.itemMeta}>
          <View style={styles.metaItem}>
            <Ionicons 
              name={item.type === 'route' ? "bicycle" : "location"} 
              size={16} 
              color="#64748b" 
            />
            <Text style={styles.metaText}>
              {item.type === 'route' ? item.distance : (item.distance || 'Unknown')}
            </Text>
          </View>
          {item.type === 'route' && item.estimatedTime && (
            <View style={styles.metaItem}>
              <Ionicons name="time" size={16} color="#64748b" />
              <Text style={styles.metaText}>{item.estimatedTime}</Text>
            </View>
          )}
          {item.type === 'attraction' && item.entryFee && (
            <View style={styles.metaItem}>
              <Ionicons name="card" size={16} color="#64748b" />
              <Text style={styles.metaText}>{item.entryFee}</Text>
            </View>
          )}
        </View>
        
        <Text style={styles.itemDescription} numberOfLines={2}>
          {item.description || 'No description available'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <MaterialIcons name="explore-off" size={80} color="#cbd5e1" />
      <Text style={styles.emptyTitle}>No results found</Text>
      <Text style={styles.emptySubtitle}>
        Try adjusting your search or browse different categories
      </Text>
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ThemedView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        
        <PageHeader
          title="🚴‍♂️ Explore Routes & Places"
          gradientColors={['#667eea', '#764ba2']}
        />

        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search routes and attractions..."
        />

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tab, activeTab === tab.id && styles.activeTab]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Text style={[styles.tabText, activeTab === tab.id && styles.activeTabText]}>
                  {tab.title}
                </Text>
                <View style={[styles.tabBadge, activeTab === tab.id && styles.activeTabBadge]}>
                  <Text style={[styles.tabBadgeText, activeTab === tab.id && styles.activeTabBadgeText]}>
                    {tab.count}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Content */}
        <FlatList
          data={filteredData}
          renderItem={renderItem}
          keyExtractor={(item) => `${item.type}-${item.id || item._id}`}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.light.tint]}
              tintColor={Colors.light.tint}
            />
          }
          ListEmptyComponent={!attractionsLoading ? renderEmptyState : null}
          ListFooterComponent={() => attractionsLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Colors.light.tint} />
              <Text style={styles.loadingText}>Loading...</Text>
            </View>
          ) : null}
        />
      </ThemedView>
    </>
  );
}