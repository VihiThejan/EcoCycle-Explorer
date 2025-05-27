import { StyleSheet } from 'react-native';

export const weatherStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },

  // Loading and Error States
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  errorText: {
    marginLeft: 8,
    fontSize: 16,
    color: '#FF4444',
    fontWeight: '500',
  },

  // Main Weather Container
  mainWeatherContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },

  // Left Section
  leftSection: {
    flex: 1,
  },
  temperatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  temperature: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2196F3',
    marginLeft: 8,
  },
  feelsLike: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
    fontWeight: '500',
  },
  description: {
    fontSize: 14,
    color: '#333',
    textTransform: 'capitalize',
    fontWeight: '500',
  },

  // Right Section
  rightSection: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  conditionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  conditionText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 4,
  },

  // Essential Info Row
  essentialInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(33, 150, 243, 0.05)',
  },
  infoItem: {
    alignItems: 'center',
    flex: 1,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
    marginTop: 2,
  },
  infoUnit: {
    fontSize: 10,
    color: '#666',
    fontWeight: '600',
  },
  infoLabel: {
    fontSize: 10,
    color: '#666',
    marginTop: 2,
    fontWeight: '500',
  },

  // Expanded Content
  expandedContent: {
    padding: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    marginTop: 5,
  },

  // Forecast Row
  forecastRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  forecastItem: {
    alignItems: 'center',
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    backgroundColor: 'rgba(33, 150, 243, 0.08)',
    borderRadius: 8,
    marginHorizontal: 2,
  },
  forecastTime: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
    marginBottom: 4,
  },
  forecastTemp: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2196F3',
    marginTop: 4,
  },
  forecastDetails: {
    marginTop: 4,
    alignItems: 'center',
  },
  forecastWind: {
    fontSize: 10,
    color: '#666',
    fontWeight: '500',
  },
  forecastHumidity: {
    fontSize: 10,
    color: '#666',
    fontWeight: '500',
  },

  // Tips Container
  tipsContainer: {
    marginTop: 10,
  },
  tipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(33, 150, 243, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 4,
  },
  tipText: {
    fontSize: 12,
    color: '#333',
    marginLeft: 4,
    fontWeight: '500',
  },

  // Cycling-specific styles
  windArrow: {
    transform: [{ rotate: '0deg' }], // Will be dynamically set
  },
  uvWarning: {
    backgroundColor: '#FF9800',
    color: 'white',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 10,
    fontWeight: 'bold',
  },
  temperatureWarning: {
    backgroundColor: '#F44336',
    color: 'white',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 10,
    fontWeight: 'bold',
  },

  // Animation and interaction styles
  expandableHeader: {
    paddingRight: 10,
  },
  expandIcon: {
    marginLeft: 10,
  },

  // Responsive design helpers
  compactMode: {
    height: 60,
  },
  expandedMode: {
    minHeight: 200,
    maxHeight: 280,
  },

  // Accessibility
  accessibilityContainer: {
    accessibilityRole: 'button',
    accessibilityLabel: 'Weather information',
    accessibilityHint: 'Double tap to expand weather details',
  },
});