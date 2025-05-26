import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedView } from '@/components/ThemedView';
import { Colors } from '@/constants/Colors';
import { useAttractions } from '@/contexts/AttractionContext';
import { getCategoryColor } from '@/utils/themeUtils';
import { allTrendingStyles } from '@/styles/allTrendingStyles';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchBar } from '@/components/common/SearchBar';
import { Stack } from 'expo-router';

export default function AllTrending() {
  const router = useRouter();
  const { trendingAttractions, loading, refreshAttractions } = useAttractions();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [filteredData, setFilteredData] = useState(trendingAttractions);

  useEffect(() => {
    filterData();
  }, [searchQuery, trendingAttractions]);

  const filterData = () => {
    if (searchQuery) {
      const filtered = trendingAttractions.filter(item => 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase()))
      );
      setFilteredData(filtered);
    } else {
      setFilteredData(trendingAttractions);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAttractions();
    setRefreshing(false);
  };

  const renderTrendingItem = ({ item, index }: { item: any, index: number }) => (
    <TouchableOpacity
      style={[
        allTrendingStyles.trendingCard, 
        { 
          marginLeft: index % 2 === 0 ? 20 : 10, 
          marginRight: index % 2 === 0 ? 10 : 20 
        }
      ]}
      onPress={() => {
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
      }}
      activeOpacity={0.8}
    >
      <View style={allTrendingStyles.imageContainer}>
        <Image 
          source={{ uri: item.images?.[0] || 'https://via.placeholder.com/300x200' }} 
          style={allTrendingStyles.trendingImage} 
        />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.8)']}
          style={allTrendingStyles.imageOverlay}
        />
        
        {/* Trending Badge */}
        <View style={allTrendingStyles.trendingBadge}>
          <Ionicons name="trending-up" size={12} color="#fff" />
          <Text style={allTrendingStyles.trendingBadgeText}>Trending</Text>
        </View>

        {/* Category Badge */}
        <View style={[allTrendingStyles.categoryBadge, { backgroundColor: getCategoryColor(item.category) }]}>
          <Text style={allTrendingStyles.categoryText}>{item.category}</Text>
        </View>

        {/* Visit Count */}
        <View style={allTrendingStyles.visitBadge}>
          <Ionicons name="people" size={12} color="#fff" />
          <Text style={allTrendingStyles.visitText}>{item.visitCount} visits</Text>
        </View>
      </View>
      
      <View style={allTrendingStyles.cardContent}>
        <Text style={allTrendingStyles.attractionName} numberOfLines={1}>{item.name}</Text>
        
        <View style={allTrendingStyles.attractionMeta}>
          <View style={allTrendingStyles.metaRow}>
            <Ionicons name="star" size={14} color="#FFD700" />
            <Text style={allTrendingStyles.metaText}>{item.rating.toFixed(1)}</Text>
          </View>
          {item.distance && (
            <View style={allTrendingStyles.metaRow}>
              <Ionicons name="location" size={14} color="#64748b" />
              <Text style={allTrendingStyles.metaText}>{item.distance}</Text>
            </View>
          )}
        </View>

        {item.entryFee && (
          <View style={allTrendingStyles.feeContainer}>
            <Ionicons name="card" size={12} color="#059669" />
            <Text style={allTrendingStyles.feeText}>{item.entryFee}</Text>
          </View>
        )}

        <Text style={allTrendingStyles.description} numberOfLines={2}>
          {item.description || 'Amazing trending destination in Sri Lanka'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={allTrendingStyles.emptyContainer}>
      <MaterialIcons name="trending-down" size={80} color="#cbd5e1" />
      <Text style={allTrendingStyles.emptyTitle}>No trending destinations</Text>
      <Text style={allTrendingStyles.emptySubtitle}>
        Check back later for popular destinations
      </Text>
    </View>
  );

  const totalVisits = trendingAttractions.reduce((sum, item) => sum + item.visitCount, 0);
  const avgRating = trendingAttractions.length > 0 
    ? (trendingAttractions.reduce((sum, item) => sum + item.rating, 0) / trendingAttractions.length).toFixed(1)
    : '0.0';

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ThemedView style={allTrendingStyles.container}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        
        {/* Header */}
        <PageHeader
          title="🔥 Trending This Week"
          subtitle="Most visited destinations right now"
          gradientColors={['#f093fb', '#f5576c']}
        />

        {/* Search Bar */}
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search trending destinations..."
        />

        {/* Stats Cards */}
        <View style={allTrendingStyles.statsContainer}>
          <View style={allTrendingStyles.statCard}>
            <Ionicons name="trending-up" size={24} color="#f093fb" />
            <Text style={allTrendingStyles.statNumber}>{filteredData.length}</Text>
            <Text style={allTrendingStyles.statLabel}>Trending Places</Text>
          </View>
          
          <View style={allTrendingStyles.statCard}>
            <Ionicons name="people" size={24} color="#059669" />
            <Text style={allTrendingStyles.statNumber}>{totalVisits.toLocaleString()}</Text>
            <Text style={allTrendingStyles.statLabel}>Total Visits</Text>
          </View>
          
          <View style={allTrendingStyles.statCard}>
            <Ionicons name="star" size={24} color="#FFD700" />
            <Text style={allTrendingStyles.statNumber}>{avgRating}★</Text>
            <Text style={allTrendingStyles.statLabel}>Average Rating</Text>
          </View>
        </View>

        {/* Content */}
        <FlatList
          data={filteredData}
          renderItem={renderTrendingItem}
          keyExtractor={(item) => item._id}
          numColumns={2}
          contentContainerStyle={allTrendingStyles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.light.tint]}
              tintColor={Colors.light.tint}
            />
          }
          ListEmptyComponent={!loading ? renderEmptyState : null}
          ListFooterComponent={() => loading ? (
            <View style={allTrendingStyles.loadingContainer}>
              <ActivityIndicator size="large" color={Colors.light.tint} />
              <Text style={allTrendingStyles.loadingText}>Loading trending destinations...</Text>
            </View>
          ) : null}
        />
      </ThemedView>
    </>
  );
}