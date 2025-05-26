import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAttractions } from '@/contexts/AttractionContext';
import { getCategoryColor } from '@/utils/themeUtils';
import { styles } from '@/styles/attractionStyles';

const categories = ['All', 'Religious', 'Historical', 'Nature', 'Cultural', 'Adventure', 'Beach', 'Mountain'];

export default function AttractionsScreen() {
  const router = useRouter();
  const { 
    attractions, 
    loading, 
    refreshing, 
    refreshAttractions, 
    getAttractionsByCategory 
  } = useAttractions();
  
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [filteredAttractions, setFilteredAttractions] = useState(attractions);

  useEffect(() => {
    filterAttractions();
  }, [attractions, searchText, selectedCategory]);

  const filterAttractions = () => {
    let filtered = attractions;

    // Filter by category
    if (selectedCategory !== 'All') {
      filtered = getAttractionsByCategory(selectedCategory);
    }

    // Filter by search text
    if (searchText.trim()) {
      filtered = filtered.filter(attraction =>
        attraction.name.toLowerCase().includes(searchText.toLowerCase()) ||
        attraction.description.toLowerCase().includes(searchText.toLowerCase()) ||
        attraction.address.toLowerCase().includes(searchText.toLowerCase())
      );
    }

    setFilteredAttractions(filtered);
  };

  const renderCategoryItem = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={[
        styles.categoryButton,
        selectedCategory === item && styles.categoryButtonActive
      ]}
      onPress={() => setSelectedCategory(item)}
    >
      <Text
        style={[
          styles.categoryButtonText,
          selectedCategory === item && styles.categoryButtonTextActive
        ]}
      >
        {item}
      </Text>
    </TouchableOpacity>
  );

  const renderAttractionItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.attractionItem}
      onPress={() => {
        router.push({
          pathname: '/(tabs)/trackLocation',
          params: {
            destinationName: item.name,
            destinationLat: item.latitude.toString(),
            destinationLng: item.longitude.toString(),
          }
        });
      }}
    >
      <Image source={{ uri: item.images[0] || 'https://via.placeholder.com/300x200' }} style={styles.attractionImage} />
      
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.8)']}
        style={styles.attractionOverlay}
      />
      
      <View style={styles.attractionInfo}>
        <View style={styles.attractionHeader}>
          <Text style={styles.attractionName} numberOfLines={2}>{item.name}</Text>
          <View style={styles.attractionRating}>
            <Ionicons name="star" size={14} color="#FFD700" />
            <Text style={styles.ratingText}>{item.rating.toFixed(1)}</Text>
          </View>
        </View>
        
        <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(item.category) }]}>
          <Text style={styles.categoryBadgeText}>{item.category}</Text>
        </View>
        
        <View style={styles.attractionMeta}>
          <View style={styles.metaItem}>
            <Ionicons name="location" size={12} color="#fff" />
            <Text style={styles.metaText}>
              {item.distance || 'Unknown distance'}
            </Text>
          </View>
          
          {item.entryFee && (
            <View style={styles.metaItem}>
              <Ionicons name="card" size={12} color="#fff" />
              <Text style={styles.metaText}>{item.entryFee}</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Loading attractions...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.header}>
        <Text style={styles.headerTitle}>Discover Places</Text>
        <Text style={styles.headerSubtitle}>
          {filteredAttractions.length} amazing places to explore
        </Text>
      </LinearGradient>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color="#64748b" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search attractions..."
            placeholderTextColor="#64748b"
            value={searchText}
            onChangeText={setSearchText}
          />
          {searchText ? (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={20} color="#64748b" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Categories */}
      <View style={styles.categoriesContainer}>
        <FlatList
          data={categories}
          renderItem={renderCategoryItem}
          keyExtractor={item => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesList}
        />
      </View>

      {/* Attractions List */}
      <FlatList
        data={filteredAttractions}
        renderItem={renderAttractionItem}
        keyExtractor={item => item._id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.attractionsList}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshAttractions}
            colors={['#667eea']}
            tintColor="#667eea"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="location-outline" size={64} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>No attractions found</Text>
            <Text style={styles.emptySubtitle}>
              Try adjusting your search or category filter
            </Text>
          </View>
        }
      />
    </View>
  );
}