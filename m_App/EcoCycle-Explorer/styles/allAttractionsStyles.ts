import { StyleSheet, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

export const allAttractionsStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold' as const,
    color: '#fff',
    flex: 1,
    textAlign: 'center' as const,
    marginHorizontal: 10,
  },
  headerRight: {
    width: 40,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center' as const,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  searchBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
    color: '#1e293b',
  },
  categoriesContainer: {
    marginBottom: 15,
  },
  categoriesList: {
    paddingHorizontal: 20,
  },
  categoryChip: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
  },
  activeCategoryChip: {
    backgroundColor: '#10b981',
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#64748b',
  },
  activeCategoryText: {
    color: '#fff',
  },
  sortContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  sortLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#64748b',
    marginRight: 10,
  },
  sortOptions: {
    flexDirection: 'row' as const,
  },
  sortOption: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginRight: 8,
  },
  activeSortOption: {
    backgroundColor: '#667eea',
  },
  sortText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: '#64748b',
  },
  activeSortText: {
    color: '#fff',
  },
  resultsContainer: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  resultsText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#1e293b',
  },
  nearbyText: {
    fontSize: 12,
    color: '#10b981',
    fontWeight: '600' as const,
  },
  listContent: {
    paddingBottom: 20,
  },
  attractionCard: {
    width: (width - 50) / 2,
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
    overflow: 'hidden' as const,
  },
  imageContainer: {
    position: 'relative' as const,
  },
  attractionImage: {
    width: '100%' as const,
    height: 140,
  },
  imageOverlay: {
    position: 'absolute' as const,
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
  },
  categoryBadge: {
    position: 'absolute' as const,
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600' as const,
  },
  distanceBadge: {
    position: 'absolute' as const,
    top: 8,
    right: 8,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 8,
  },
  distanceText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600' as const,
    marginLeft: 4,
  },
  cardContent: {
    padding: 12,
  },
  attractionName: {
    fontSize: 14,
    fontWeight: 'bold' as const,
    color: '#1e293b',
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 6,
  },
  ratingRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  ratingText: {
    fontSize: 12,
    color: '#64748b',
    marginLeft: 4,
    fontWeight: '600' as const,
  },
  visitRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  visitText: {
    fontSize: 10,
    color: '#64748b',
    marginLeft: 4,
  },
  hoursContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginBottom: 4,
  },
  hoursText: {
    fontSize: 10,
    color: '#059669',
    marginLeft: 4,
    fontWeight: '500' as const,
  },
  feeContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginBottom: 6,
  },
  feeText: {
    fontSize: 10,
    color: '#f59e0b',
    marginLeft: 4,
    fontWeight: '600' as const,
  },
  address: {
    fontSize: 11,
    color: '#94a3b8',
    lineHeight: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#64748b',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center' as const,
    paddingHorizontal: 40,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center' as const,
  },
  loadingText: {
    marginTop: 8,
    color: '#64748b',
  },
});