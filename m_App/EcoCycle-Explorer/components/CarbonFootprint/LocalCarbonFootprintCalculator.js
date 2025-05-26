import AsyncStorage from '@react-native-async-storage/async-storage';

// Local Carbon Footprint Calculator - No Backend Required
export class LocalCarbonFootprintCalculator {
  constructor() {
    this.STORAGE_KEYS = {
      TRIPS: 'carbon_footprint_trips',
      USER_STATS: 'carbon_footprint_user_stats',
      ACHIEVEMENTS: 'carbon_footprint_achievements',
      GOALS: 'carbon_footprint_goals',
      GLOBAL_STATS: 'carbon_footprint_global_stats'
    };

    // Carbon emission factors (kg CO2 per km)
    this.EMISSION_FACTORS = {
      car: 0.21,        // Average car
      motorcycle: 0.14,  // Average motorcycle
      bus: 0.089,       // Public bus per passenger
      train: 0.041,     // Electric train per passenger
      cycling: 0,       // Zero emissions
      walking: 0        // Zero emissions
    };

    // Calories burned per km (for 70kg person)
    this.CALORIES_PER_KM = {
      cycling: 32,      // Moderate cycling
      walking: 50       // Brisk walking
    };

    // Costs in LKR per km
    this.COSTS_PER_KM = {
      car: 25,          // Fuel + maintenance
      motorcycle: 15,   // Fuel + maintenance
      bus: 8,          // Public transport
      petrol: 320      // LKR per liter
    };
  }

  // Generate unique ID for trips
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Calculate carbon footprint for a trip
async calculateCarbonFootprint(tripData) {
    try {
      const {
        startLocation,
        endLocation,
        distance,
        duration = 0,
        transportModes,
        tripType = 'leisure',
        weatherConditions = {},
        notes = ''
      } = tripData;

      // Validate required fields
      if (!startLocation || !endLocation || !distance || !transportModes) {
        throw new Error('Missing required fields: startLocation, endLocation, distance, transportModes');
      }

      // Ensure duration is a number and convert to proper format if needed
      const validDuration = typeof duration === 'number' ? duration : parseFloat(duration) || 0;
      
      console.log('Processing trip data:', {
        distance: distance,
        duration: validDuration,
        transportModes: transportModes
      });

      // Create trip object
      const trip = {
        id: this.generateId(),
        userId: 'local_user', // Since we're local only
        tripDetails: {
          startLocation,
          endLocation,
          distance: parseFloat(distance),
          duration: validDuration, // Duration in minutes
          date: new Date().toISOString()
        },
        transportModes: this.sanitizeTransportModes(transportModes),
        weatherConditions,
        tripType,
        notes,
        isCompleted: true,
        carbonMetrics: {},
        healthMetrics: {},
        economicMetrics: {},
        achievements: []
      };

      // Calculate all metrics
      this.calculateCarbonMetrics(trip);
      this.calculateHealthMetrics(trip);
      this.calculateEconomicMetrics(trip);
      
      // Check for achievements
      const achievements = await this.checkAchievements(trip);
      trip.achievements = achievements;

      // Save trip to local storage
      await this.saveTripToStorage(trip);

      // Update user stats
      await this.updateUserStats(trip);

      // Update global stats
      await this.updateGlobalStats(trip);

      return {
        success: true,
        data: trip,
        summary: {
          carbonSaved: trip.carbonMetrics.totalCarbonSaved,
          caloriesBurned: trip.healthMetrics.totalCaloriesBurned,
          moneySaved: trip.economicMetrics.moneySaved,
          ecoScore: trip.carbonMetrics.ecoScore
        }
      };

    } catch (error) {
      console.error('Error calculating carbon footprint:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Sanitize transport modes data
  sanitizeTransportModes(transportModes) {
    const sanitized = {
      cycling: { distance: 0 },
      walking: { distance: 0 },
      car: { distance: 0 },
      publicTransport: { distance: 0 },
      motorcycle: { distance: 0 }
    };

    Object.keys(sanitized).forEach(mode => {
      if (transportModes[mode] && transportModes[mode].distance) {
        sanitized[mode].distance = parseFloat(transportModes[mode].distance) || 0;
      }
    });

    return sanitized;
  }

  // Calculate carbon emissions and savings
  calculateCarbonMetrics(trip) {
    const modes = trip.transportModes;
    
    // Calculate emissions for each transport mode
    const carEmissions = modes.car.distance * this.EMISSION_FACTORS.car;
    const motorcycleEmissions = modes.motorcycle.distance * this.EMISSION_FACTORS.motorcycle;
    const publicTransportEmissions = modes.publicTransport.distance * this.EMISSION_FACTORS.bus;
    
    // Calculate total distance
    const totalDistance = Object.values(modes).reduce((sum, mode) => sum + mode.distance, 0);
    
    // Calculate what emissions would have been if using a car for the entire trip
    const wouldBeCarEmissions = totalDistance * this.EMISSION_FACTORS.car;
    
    // Calculate actual emissions
    const actualEmissions = carEmissions + motorcycleEmissions + publicTransportEmissions;
    
    // Calculate carbon saved
    const carbonSaved = Math.max(0, wouldBeCarEmissions - actualEmissions);
    
    // Calculate eco score (0-100 based on percentage of eco-friendly transport)
    const ecoFriendlyDistance = modes.cycling.distance + modes.walking.distance;
    const ecoScore = totalDistance > 0 ? Math.round((ecoFriendlyDistance / totalDistance) * 100) : 0;

    trip.carbonMetrics = {
      totalCarbonEmitted: Math.round(actualEmissions * 100) / 100,
      totalCarbonSaved: Math.round(carbonSaved * 100) / 100,
      carbonFootprintReduction: wouldBeCarEmissions > 0 ? 
        Math.round((carbonSaved / wouldBeCarEmissions) * 100) : 0,
      ecoScore: Math.min(100, ecoScore)
    };
  }

  // Calculate health metrics (calories burned)
  calculateHealthMetrics(trip) {
    const modes = trip.transportModes;
    
    const cyclingCalories = modes.cycling.distance * this.CALORIES_PER_KM.cycling;
    const walkingCalories = modes.walking.distance * this.CALORIES_PER_KM.walking;
    const totalCalories = cyclingCalories + walkingCalories;
    
    // Calculate active transport time (estimate)
    const activeTime = (modes.cycling.distance / 15) * 60 + (modes.walking.distance / 5) * 60; // 15km/h cycling, 5km/h walking
    
    // Health score based on calories burned and active time
    const healthScore = Math.min(100, Math.round((totalCalories / 10) + (activeTime / 2)));

    trip.healthMetrics = {
      totalCaloriesBurned: Math.round(totalCalories),
      activeTime: Math.round(activeTime),
      healthScore: healthScore
    };

    // Update transport mode specific calories
    trip.transportModes.cycling.caloriesBurned = Math.round(cyclingCalories);
    trip.transportModes.walking.caloriesBurned = Math.round(walkingCalories);
  }

  // Calculate economic metrics (money saved)
  calculateEconomicMetrics(trip) {
    const modes = trip.transportModes;
    const ecoDistance = modes.cycling.distance + modes.walking.distance;
    
    // Calculate money saved compared to car travel
    const moneySavedFromCar = ecoDistance * this.COSTS_PER_KM.car;
    
    // Calculate fuel saved (assuming 12km/liter average)
    const fuelSaved = ecoDistance / 12;

    trip.economicMetrics = {
      moneySaved: Math.round(moneySavedFromCar),
      fuelSaved: Math.round(fuelSaved * 100) / 100
    };
  }

  // Check for new achievements
  async checkAchievements(trip) {
    try {
      const userStats = await this.getUserStats();
      const existingAchievements = await this.getAchievements();
      const newAchievements = [];

      // Distance achievements
      if (userStats.totalDistance >= 100 && !this.hasAchievement(existingAchievements, 'distance_100')) {
        newAchievements.push({
          id: 'distance_100',
          type: 'distance',
          title: '🚴‍♂️ Century Rider',
          description: 'You\'ve cycled 100km total distance!',
          value: 100,
          earnedAt: new Date().toISOString()
        });
      }

      if (userStats.totalDistance >= 500 && !this.hasAchievement(existingAchievements, 'distance_500')) {
        newAchievements.push({
          id: 'distance_500',
          type: 'distance',
          title: '🏆 Long Distance Hero',
          description: 'Amazing! 500km completed!',
          value: 500,
          earnedAt: new Date().toISOString()
        });
      }

      // Carbon saving achievements
      if (userStats.totalCarbonSaved >= 50 && !this.hasAchievement(existingAchievements, 'carbon_50')) {
        newAchievements.push({
          id: 'carbon_50',
          type: 'environmental',
          title: '🌱 Eco Warrior',
          description: 'You\'ve saved 50kg of CO₂!',
          value: 50,
          earnedAt: new Date().toISOString()
        });
      }

      // Perfect trip achievement
      if (trip.carbonMetrics.ecoScore === 100 && !this.hasAchievement(existingAchievements, 'perfect_trip')) {
        newAchievements.push({
          id: 'perfect_trip',
          type: 'performance',
          title: '💯 Perfect Trip',
          description: 'Perfect eco-score of 100!',
          value: 100,
          earnedAt: new Date().toISOString()
        });
      }

      // Save new achievements
      if (newAchievements.length > 0) {
        await this.saveAchievements([...existingAchievements, ...newAchievements]);
      }

      return newAchievements;

    } catch (error) {
      console.error('Error checking achievements:', error);
      return [];
    }
  }

  // Helper function to check if achievement exists
  hasAchievement(achievements, achievementId) {
    return achievements.some(achievement => achievement.id === achievementId);
  }

  // Save trip to local storage
  async saveTripToStorage(trip) {
    try {
      const existingTrips = await this.getAllTrips();
      const updatedTrips = [trip, ...existingTrips];
      
      // Keep only last 100 trips for storage efficiency
      if (updatedTrips.length > 100) {
        updatedTrips.splice(100);
      }
      
      await AsyncStorage.setItem(this.STORAGE_KEYS.TRIPS, JSON.stringify(updatedTrips));
    } catch (error) {
      console.error('Error saving trip to storage:', error);
    }
  }

  // Get all trips from storage
  async getAllTrips() {
    try {
      const trips = await AsyncStorage.getItem(this.STORAGE_KEYS.TRIPS);
      return trips ? JSON.parse(trips) : [];
    } catch (error) {
      console.error('Error getting trips from storage:', error);
      return [];
    }
  }

  // Get user statistics
  async getUserStats(timeframe = 'month') {
    try {
      const trips = await this.getAllTrips();
      
      // Filter trips based on timeframe
      const filteredTrips = this.filterTripsByTimeframe(trips, timeframe);
      
      if (filteredTrips.length === 0) {
        return this.getEmptyStats();
      }

      // Calculate aggregated stats
      const stats = filteredTrips.reduce((acc, trip) => {
        acc.totalTrips += 1;
        acc.totalDistance += trip.tripDetails.distance;
        acc.totalCarbonSaved += trip.carbonMetrics.totalCarbonSaved;
        acc.totalCaloriesBurned += trip.healthMetrics.totalCaloriesBurned;
        acc.totalMoneySaved += trip.economicMetrics.moneySaved;
        acc.totalFuelSaved += trip.economicMetrics.fuelSaved;
        acc.cyclingDistance += trip.transportModes.cycling.distance;
        acc.walkingDistance += trip.transportModes.walking.distance;
        acc.activeTransportTime += trip.healthMetrics.activeTime;
        acc.ecoScoreSum += trip.carbonMetrics.ecoScore;
        return acc;
      }, {
        totalTrips: 0,
        totalDistance: 0,
        totalCarbonSaved: 0,
        totalCaloriesBurned: 0,
        totalMoneySaved: 0,
        totalFuelSaved: 0,
        cyclingDistance: 0,
        walkingDistance: 0,
        activeTransportTime: 0,
        ecoScoreSum: 0
      });

      // Calculate averages and equivalents
      stats.avgEcoScore = Math.round(stats.ecoScoreSum / stats.totalTrips);
      stats.treesEquivalent = Math.round(stats.totalCarbonSaved / 21.77); // 1 tree absorbs ~21.77 kg CO2/year
      stats.carsOffRoad = Math.round(stats.totalCarbonSaved / 4600); // Average car emits 4.6 tons CO2/year

      // Round values
      Object.keys(stats).forEach(key => {
        if (typeof stats[key] === 'number' && key !== 'totalTrips' && key !== 'avgEcoScore' && key !== 'treesEquivalent' && key !== 'carsOffRoad') {
          stats[key] = Math.round(stats[key] * 100) / 100;
        }
      });

      return {
        ...stats,
        recentTrips: filteredTrips.slice(0, 10),
        insights: this.generateInsights(stats)
      };

    } catch (error) {
      console.error('Error getting user stats:', error);
      return this.getEmptyStats();
    }
  }

  // Filter trips by timeframe
  filterTripsByTimeframe(trips, timeframe) {
    const now = new Date();
    let startDate;

    switch (timeframe) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      default:
        return trips; // All time
    }

    return trips.filter(trip => new Date(trip.tripDetails.date) >= startDate);
  }

  // Get empty stats structure
  getEmptyStats() {
    return {
      totalTrips: 0,
      totalDistance: 0,
      totalCarbonSaved: 0,
      totalCaloriesBurned: 0,
      totalMoneySaved: 0,
      totalFuelSaved: 0,
      avgEcoScore: 0,
      cyclingDistance: 0,
      walkingDistance: 0,
      activeTransportTime: 0,
      treesEquivalent: 0,
      carsOffRoad: 0,
      recentTrips: [],
      insights: []
    };
  }

  // Generate insights based on stats
  generateInsights(stats) {
    const insights = [];

    if (stats.totalCarbonSaved > 0) {
      insights.push(`You've saved ${stats.totalCarbonSaved.toFixed(1)}kg of CO₂ - equivalent to planting ${stats.treesEquivalent} trees!`);
    }

    if (stats.totalCaloriesBurned > 0) {
      insights.push(`You've burned ${stats.totalCaloriesBurned.toFixed(0)} calories through eco-friendly transport.`);
    }

    if (stats.avgEcoScore > 80) {
      insights.push('Excellent eco-performance! You\'re a green transport champion!');
    } else if (stats.avgEcoScore > 60) {
      insights.push('Good environmental choices! Try cycling more often to boost your eco-score.');
    }

    if (stats.totalMoneySaved > 0) {
      insights.push(`You've saved LKR ${stats.totalMoneySaved.toFixed(0)} by choosing eco-friendly transport.`);
    }

    return insights;
  }

  // Update user statistics in storage
  async updateUserStats(trip) {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEYS.USER_STATS, JSON.stringify({
        lastUpdated: new Date().toISOString(),
        lastTrip: trip.id
      }));
    } catch (error) {
      console.error('Error updating user stats:', error);
    }
  }

  // Get achievements from storage
  async getAchievements() {
    try {
      const achievements = await AsyncStorage.getItem(this.STORAGE_KEYS.ACHIEVEMENTS);
      return achievements ? JSON.parse(achievements) : [];
    } catch (error) {
      console.error('Error getting achievements:', error);
      return [];
    }
  }

  // Save achievements to storage
  async saveAchievements(achievements) {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(achievements));
    } catch (error) {
      console.error('Error saving achievements:', error);
    }
  }

  // Get leaderboard (simulated with local data)
  async getLeaderboard(timeframe = 'month', metric = 'carbonSaved') {
    try {
      const stats = await this.getUserStats(timeframe);
      
      // Since we're local only, create a simulated leaderboard with the user
      const leaderboard = [{
        userId: 'local_user',
        firstName: 'You',
        lastName: '',
        profilePic: null,
        totalValue: this.getMetricValue(stats, metric),
        tripCount: stats.totalTrips,
        avgEcoScore: stats.avgEcoScore,
        rank: 1,
        badge: '🥇'
      }];

      return {
        success: true,
        timeframe,
        metric,
        leaderboard,
        totalUsers: 1
      };

    } catch (error) {
      console.error('Error getting leaderboard:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get metric value for leaderboard
  getMetricValue(stats, metric) {
    switch (metric) {
      case 'carbonSaved':
        return stats.totalCarbonSaved;
      case 'distance':
        return stats.totalDistance;
      case 'calories':
        return stats.totalCaloriesBurned;
      case 'ecoScore':
        return stats.avgEcoScore;
      default:
        return stats.totalCarbonSaved;
    }
  }

  // Update global statistics
  async updateGlobalStats(trip) {
    try {
      const existingGlobal = await AsyncStorage.getItem(this.STORAGE_KEYS.GLOBAL_STATS);
      const globalStats = existingGlobal ? JSON.parse(existingGlobal) : {
        uniqueUsers: 1,
        totalCarbonSaved: 0,
        totalDistance: 0,
        totalTrips: 0,
        totalCaloriesBurned: 0,
        totalFuelSaved: 0
      };

      // Update global stats
      globalStats.totalCarbonSaved += trip.carbonMetrics.totalCarbonSaved;
      globalStats.totalDistance += trip.tripDetails.distance;
      globalStats.totalTrips += 1;
      globalStats.totalCaloriesBurned += trip.healthMetrics.totalCaloriesBurned;
      globalStats.totalFuelSaved += trip.economicMetrics.fuelSaved;

      // Calculate environmental equivalents
      globalStats.treesPlanted = Math.round(globalStats.totalCarbonSaved / 21.77);
      globalStats.carsOffRoad = Math.round(globalStats.totalCarbonSaved / 4600);
      globalStats.homesEnergyEquivalent = Math.round(globalStats.totalCarbonSaved / 6000);

      await AsyncStorage.setItem(this.STORAGE_KEYS.GLOBAL_STATS, JSON.stringify(globalStats));

    } catch (error) {
      console.error('Error updating global stats:', error);
    }
  }

  // Get global environmental impact
  async getGlobalImpact() {
    try {
      const globalStats = await AsyncStorage.getItem(this.STORAGE_KEYS.GLOBAL_STATS);
      
      if (!globalStats) {
        return {
          success: true,
          globalImpact: {
            uniqueUsers: 0,
            totalCarbonSaved: 0,
            totalDistance: 0,
            totalTrips: 0,
            totalCaloriesBurned: 0,
            totalFuelSaved: 0,
            treesPlanted: 0,
            carsOffRoad: 0,
            homesEnergyEquivalent: 0
          },
          lastUpdated: new Date().toISOString()
        };
      }

      return {
        success: true,
        globalImpact: JSON.parse(globalStats),
        lastUpdated: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error getting global impact:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Clear all data (for testing/reset)
  async clearAllData() {
    try {
      await AsyncStorage.multiRemove(Object.values(this.STORAGE_KEYS));
      return { success: true };
    } catch (error) {
      console.error('Error clearing data:', error);
      return { success: false, error: error.message };
    }
  }

  // Export data for backup
  async exportData() {
    try {
      const data = {};
      for (const [key, storageKey] of Object.entries(this.STORAGE_KEYS)) {
        const value = await AsyncStorage.getItem(storageKey);
        data[key] = value ? JSON.parse(value) : null;
      }
      return { success: true, data };
    } catch (error) {
      console.error('Error exporting data:', error);
      return { success: false, error: error.message };
    }
  }

  // Import data from backup
  async importData(data) {
    try {
      for (const [key, storageKey] of Object.entries(this.STORAGE_KEYS)) {
        if (data[key]) {
          await AsyncStorage.setItem(storageKey, JSON.stringify(data[key]));
        }
      }
      return { success: true };
    } catch (error) {
      console.error('Error importing data:', error);
      return { success: false, error: error.message };
    }
  }
}

// Create singleton instance
export const carbonCalculator = new LocalCarbonFootprintCalculator();