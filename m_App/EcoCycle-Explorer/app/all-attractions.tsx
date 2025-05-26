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
import { allAttractionsStyles } from '@/styles/allAttractionsStyles';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchBar } from '@/components/common/SearchBar';
import { Stack } from 'expo-router';

export default function AllAttractions() {
  const router = useRouter();
  const { nearbyAttractions, attractions, loading, refreshAttractions } = useAttractions();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('distance');
  const [refreshing, setRefreshing] = useState(false);
  const [filteredData, setFilteredData] = useState(attractions);

  const categories = ['All', 'Religious', 'Historical', 'Nature', 'Cultural', 'Adventure', 'Beach', 'Mountain'];

  useEffect(() => {
    filterAndSortData();
  }, [searchQuery, selectedCategory, sortBy, attractions, nearbyAttractions]);

  const filterAndSortData = () => {
    let data = attractions.length > 0 ? attractions : nearbyAttractions;

    // Filter by search query
    if (searchQuery) {
      data = data.filter(item => 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.address && item.address.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Filter by category
    if (selectedCategory !== 'All') {
      data = data.filter(item => item.category === selectedCategory);
    }

    // Sort data
    data.sort((a, b) => {
      switch (sortBy) {
        case 'distance':
          const distanceA = parseFloat(a.distance?.toString().replace(' km', '') || '999');
          const distanceB = parseFloat(b.distance?.toString().replace(' km', '') || '999');
          return distanceA - distanceB;
        case 'rating':
          return b.rating - a.rating;
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });

    setFilteredData(data);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAttractions();
    setRefreshing(false);
  };

  const renderCategoryItem = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={[allAttractionsStyles.categoryChip, selectedCategory === item && allAttractionsStyles.activeCategoryChip]}
      onPress={() => setSelectedCategory(item)}
    >
      <Text style={[allAttractionsStyles.categoryText, selectedCategory === item && allAttractionsStyles.activeCategoryText]}>
        {item}
      </Text>
    </TouchableOpacity>
  );

  const renderAttractionItem = ({ item, index }: { item: any, index: number }) => (
    <TouchableOpacity
      style={[
        allAttractionsStyles.attractionCard, 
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
      <View style={allAttractionsStyles.imageContainer}>
        <Image 
          source={{ uri: item.images?.[0] || 'https://via.placeholder.com/300x200' }} 
          style={allAttractionsStyles.attractionImage} 
        />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.7)']}
          style={allAttractionsStyles.imageOverlay}
        />
        
        {/* Category Badge */}
        <View style={[allAttractionsStyles.categoryBadge, { backgroundColor: getCategoryColor(item.category) }]}>
          <Text style={allAttractionsStyles.categoryBadgeText}>{item.category}</Text>
        </View>

        {/* Distance Badge */}
        {item.distance && (
          <View style={allAttractionsStyles.distanceBadge}>
            <Ionicons name="location" size={12} color="#fff" />
            <Text style={allAttractionsStyles.distanceText}>{item.distance}</Text>
          </View>
        )}
      </View>
      
      <View style={allAttractionsStyles.cardContent}>
        <Text style={allAttractionsStyles.attractionName} numberOfLines={1}>{item.name}</Text>
        
        <View style={allAttractionsStyles.ratingContainer}>
          <View style={allAttractionsStyles.ratingRow}>
            <Ionicons name="star" size={14} color="#FFD700" />
            <Text style={allAttractionsStyles.ratingText}>{item.rating.toFixed(1)}</Text>
          </View>
          {item.visitCount > 0 && (
            <View style={allAttractionsStyles.visitRow}>
              <Ionicons name="people" size={12} color="#64748b" />
              <Text style={allAttractionsStyles.visitText}>{item.visitCount} visits</Text>
            </View>
          )}
        </View>

        {item.openingHours && (
          <View style={allAttractionsStyles.hoursContainer}>
            <Ionicons name="time" size={12} color="#059669" />
            <Text style={allAttractionsStyles.hoursText}>{item.openingHours}</Text>
          </View>
        )}

        {item.entryFee && (
          <View style={allAttractionsStyles.feeContainer}>
            <Ionicons name="card" size={12} color="#f59e0b" />
            <Text style={allAttractionsStyles.feeText}>{item.entryFee}</Text>
          </View>
        )}

        <Text style={allAttractionsStyles.address} numberOfLines={1}>
          {item.address || 'No address available'}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderSortOption = (value: string, label: string) => (
    <TouchableOpacity
      style={[allAttractionsStyles.sortOption, sortBy === value && allAttractionsStyles.activeSortOption]}
      onPress={() => setSortBy(value)}
    >
      <Text style={[allAttractionsStyles.sortText, sortBy === value && allAttractionsStyles.activeSortText]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={allAttractionsStyles.emptyContainer}>
      <MaterialIcons name="explore-off" size={80} color="#cbd5e1" />
      <Text style={allAttractionsStyles.emptyTitle}>No attractions found</Text>
      <Text style={allAttractionsStyles.emptySubtitle}>
        Try adjusting your search or browse different categories
      </Text>
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ThemedView style={allAttractionsStyles.container}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        
        {/* Header */}
        <PageHeader
          title="🏛️ All Attractions"
          subtitle="Explore amazing places around Sri Lanka"
          gradientColors={['#10b981', '#34d399']}
        />

        {/* Search Bar */}
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search attractions, locations..."
        />

        {/* Categories */}
        <View style={allAttractionsStyles.categoriesContainer}>
          <FlatList
            data={categories}
            renderItem={renderCategoryItem}
            keyExtractor={(item) => item}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={allAttractionsStyles.categoriesList}
          />
        </View>

        {/* Sort Options */}
        <View style={allAttractionsStyles.sortContainer}>
          <Text style={allAttractionsStyles.sortLabel}>Sort by:</Text>
          <View style={allAttractionsStyles.sortOptions}>
            {renderSortOption('distance', 'Distance')}
            {renderSortOption('rating', 'Rating')}
            {renderSortOption('name', 'Name')}
          </View>
        </View>

        {/* Results Count */}
        <View style={allAttractionsStyles.resultsContainer}>
          <Text style={allAttractionsStyles.resultsText}>
            {filteredData.length} attraction{filteredData.length !== 1 ? 's' : ''} found
          </Text>
          {nearbyAttractions.length > 0 && (
            <Text style={allAttractionsStyles.nearbyText}>
              {nearbyAttractions.length} nearby
            </Text>
          )}
        </View>

        {/* Content */}
        <FlatList
          data={filteredData}
          renderItem={renderAttractionItem}
          keyExtractor={(item) => item._id}
          numColumns={2}
          contentContainerStyle={allAttractionsStyles.listContent}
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
            <View style={allAttractionsStyles.loadingContainer}>
              <ActivityIndicator size="large" color={Colors.light.tint} />
              <Text style={allAttractionsStyles.loadingText}>Loading attractions...</Text>
            </View>
          ) : null}
        />
      </ThemedView>
    </>
  );
}