import { StyleSheet } from 'react-native';
import { Colors } from '@/constants/Colors';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 10,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  greeting: {
    fontSize: 16,
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  weatherWidget: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  weatherText: {
    marginLeft: 5,
    fontSize: 16,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    paddingHorizontal: 10,
  },
  actionButton: {
    alignItems: 'center',
    width: '30%',
  },
  actionIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#0a7ea4',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionText: {
    fontSize: 12,
    textAlign: 'center',
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  seeAllText: {
    color: '#0a7ea4',
  },
  routesList: {
    paddingLeft: 20,
    paddingRight: 10,
  },
  routeCard: {
    width: 280,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    marginRight: 15,
    overflow: 'hidden',
    elevation: 2,
  },
  routeImage: {
    width: '100%',
    height: 150,
  },
  routeInfo: {
    padding: 12,
  },
  routeName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  routeDetails: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  routeDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  routeDetailText: {
    marginLeft: 4,
    fontSize: 14,
  },
  routeDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  attractionsList: {
    paddingLeft: 20,
    paddingRight: 10,
  },
  attractionCard: {
    width: 160,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    marginRight: 15,
    overflow: 'hidden',
    elevation: 2,
  },
  attractionImage: {
    width: '100%',
    height: 100,
  },
  attractionInfo: {
    padding: 10,
  },
  attractionName: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  attractionDetail: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  attractionDistance: {
    marginLeft: 4,
    fontSize: 12,
  },
  ecoTipsSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  ecoTipCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
  },
  ecoTipIcon: {
    marginRight: 10,
  },
  ecoTipText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});
