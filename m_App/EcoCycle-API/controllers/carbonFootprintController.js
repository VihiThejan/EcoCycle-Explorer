import express from 'express';
import expressAsyncHandler from 'express-async-handler';
import CarbonFootprint from '../Models/CarbonFootprintModel.js';
import UserModel from '../Models/UserModel.js';

// @POST("/calculate") - Calculate carbon footprint for a route
export const calculateCarbonFootprint = expressAsyncHandler(async (req, res) => {
  try {
    const { 
      startLocation, 
      endLocation, 
      distance, 
      duration, 
      transportModes,
      tripType,
      weatherConditions,
      notes 
    } = req.body;

    const userId = req.user.id;

    // Validate required fields
    if (!startLocation || !endLocation || !distance || !transportModes) {
      return res.status(400).json({ 
        message: 'Missing required fields: startLocation, endLocation, distance, transportModes' 
      });
    }

    // Create new carbon footprint record
    const carbonFootprint = new CarbonFootprint({
      userId,
      tripDetails: {
        startLocation,
        endLocation,
        distance,
        duration: duration || 0,
        date: new Date()
      },
      transportModes,
      weatherConditions: weatherConditions || {},
      tripType: tripType || 'leisure',
      notes: notes || null,
      isCompleted: true
    });

    // Save and calculate metrics automatically via pre-save middleware
    await carbonFootprint.save();

    // Check for achievements
    await checkAndAwardAchievements(userId, carbonFootprint);

    res.status(201).json({
      message: 'Carbon footprint calculated successfully',
      data: carbonFootprint,
      summary: {
        carbonSaved: carbonFootprint.carbonMetrics.totalCarbonSaved,
        caloriesBurned: carbonFootprint.healthMetrics.totalCaloriesBurned,
        moneySaved: carbonFootprint.economicMetrics.moneySaved,
        ecoScore: carbonFootprint.carbonMetrics.ecoScore
      }
    });

  } catch (error) {
    console.error('Error calculating carbon footprint:', error);
    res.status(500).json({ message: 'Failed to calculate carbon footprint', error: error.message });
  }
});

// @GET("/user-stats") - Get user's carbon footprint statistics
export const getUserCarbonStats = expressAsyncHandler(async (req, res) => {
  try {
    const userId = req.user.id;
    const { timeframe = 'month' } = req.query; // week, month, year, all

    // Calculate date range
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
        startDate = new Date(0); // All time
    }

    // Aggregate user's carbon footprint data
    const stats = await CarbonFootprint.aggregate([
      {
        $match: {
          userId: userId,
          'tripDetails.date': { $gte: startDate },
          isCompleted: true
        }
      },
      {
        $group: {
          _id: null,
          totalTrips: { $sum: 1 },
          totalDistance: { $sum: '$tripDetails.distance' },
          totalCarbonSaved: { $sum: '$carbonMetrics.totalCarbonSaved' },
          totalCaloriesBurned: { $sum: '$healthMetrics.totalCaloriesBurned' },
          totalMoneySaved: { $sum: '$economicMetrics.moneySaved' },
          totalFuelSaved: { $sum: '$economicMetrics.fuelSaved' },
          avgEcoScore: { $avg: '$carbonMetrics.ecoScore' },
          cyclingDistance: { $sum: '$transportModes.cycling.distance' },
          walkingDistance: { $sum: '$transportModes.walking.distance' },
          activeTransportTime: { $sum: '$healthMetrics.activeTime' }
        }
      }
    ]);

    // Get recent trips
    const recentTrips = await CarbonFootprint.find({
      userId: userId,
      isCompleted: true
    })
    .sort({ 'tripDetails.date': -1 })
    .limit(10)
    .select('tripDetails carbonMetrics healthMetrics economicMetrics tripType');

    // Get achievements
    const achievements = await CarbonFootprint.find({
      userId: userId,
      'achievements.0': { $exists: true }
    })
    .select('achievements')
    .sort({ 'achievements.earnedAt': -1 });

    const userStats = stats[0] || {
      totalTrips: 0,
      totalDistance: 0,
      totalCarbonSaved: 0,
      totalCaloriesBurned: 0,
      totalMoneySaved: 0,
      totalFuelSaved: 0,
      avgEcoScore: 0,
      cyclingDistance: 0,
      walkingDistance: 0,
      activeTransportTime: 0
    };

    // Calculate equivalent metrics
    const treesEquivalent = Math.round(userStats.totalCarbonSaved / 21.77); // 1 tree absorbs ~21.77 kg CO2/year
    const carsOffRoad = Math.round(userStats.totalCarbonSaved / 4600); // Average car emits 4.6 tons CO2/year

    res.status(200).json({
      message: 'User carbon stats retrieved successfully',
      timeframe,
      stats: {
        ...userStats,
        treesEquivalent,
        carsOffRoad,
        avgEcoScore: Math.round(userStats.avgEcoScore || 0)
      },
      recentTrips,
      achievements: achievements.flatMap(a => a.achievements),
      insights: generateInsights(userStats)
    });

  } catch (error) {
    console.error('Error getting user carbon stats:', error);
    res.status(500).json({ message: 'Failed to get carbon stats', error: error.message });
  }
});

// @GET("/leaderboard") - Get carbon footprint leaderboard
export const getCarbonLeaderboard = expressAsyncHandler(async (req, res) => {
  try {
    const { timeframe = 'month', metric = 'carbonSaved' } = req.query;

    // Calculate date range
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
        startDate = new Date(0); // All time
    }

    // Define metric field mapping
    const metricFields = {
      carbonSaved: '$carbonMetrics.totalCarbonSaved',
      distance: '$tripDetails.distance',
      calories: '$healthMetrics.totalCaloriesBurned',
      ecoScore: '$carbonMetrics.ecoScore'
    };

    const selectedMetric = metricFields[metric] || metricFields.carbonSaved;

    // Aggregate leaderboard data
    const leaderboard = await CarbonFootprint.aggregate([
      {
        $match: {
          'tripDetails.date': { $gte: startDate },
          isCompleted: true
        }
      },
      {
        $group: {
          _id: '$userId',
          totalValue: { $sum: selectedMetric },
          tripCount: { $sum: 1 },
          avgEcoScore: { $avg: '$carbonMetrics.ecoScore' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: 'userID',
          as: 'userInfo'
        }
      },
      {
        $unwind: '$userInfo'
      },
      {
        $project: {
          userId: '$_id',
          totalValue: { $round: ['$totalValue', 2] },
          tripCount: 1,
          avgEcoScore: { $round: ['$avgEcoScore', 0] },
          firstName: '$userInfo.firstName',
          lastName: '$userInfo.lastName',
          profilePic: '$userInfo.profile_pic'
        }
      },
      {
        $sort: { totalValue: -1 }
      },
      {
        $limit: 50
      }
    ]);

    // Add ranking
    const rankedLeaderboard = leaderboard.map((user, index) => ({
      ...user,
      rank: index + 1,
      badge: index < 3 ? ['🥇', '🥈', '🥉'][index] : null
    }));

    res.status(200).json({
      message: 'Leaderboard retrieved successfully',
      timeframe,
      metric,
      leaderboard: rankedLeaderboard,
      totalUsers: leaderboard.length
    });

  } catch (error) {
    console.error('Error getting leaderboard:', error);
    res.status(500).json({ message: 'Failed to get leaderboard', error: error.message });
  }
});

// @GET("/environmental-impact") - Get overall environmental impact
export const getEnvironmentalImpact = expressAsyncHandler(async (req, res) => {
  try {
    const overallStats = await CarbonFootprint.aggregate([
      {
        $match: { isCompleted: true }
      },
      {
        $group: {
          _id: null,
          totalUsers: { $addToSet: '$userId' },
          totalCarbonSaved: { $sum: '$carbonMetrics.totalCarbonSaved' },
          totalDistance: { $sum: '$tripDetails.distance' },
          totalTrips: { $sum: 1 },
          totalCaloriesBurned: { $sum: '$healthMetrics.totalCaloriesBurned' },
          totalFuelSaved: { $sum: '$economicMetrics.fuelSaved' }
        }
      },
      {
        $project: {
          uniqueUsers: { $size: '$totalUsers' },
          totalCarbonSaved: { $round: ['$totalCarbonSaved', 2] },
          totalDistance: { $round: ['$totalDistance', 2] },
          totalTrips: 1,
          totalCaloriesBurned: { $round: ['$totalCaloriesBurned', 0] },
          totalFuelSaved: { $round: ['$totalFuelSaved', 2] }
        }
      }
    ]);

    const stats = overallStats[0] || {
      uniqueUsers: 0,
      totalCarbonSaved: 0,
      totalDistance: 0,
      totalTrips: 0,
      totalCaloriesBurned: 0,
      totalFuelSaved: 0
    };

    // Calculate environmental equivalents
    const treesPlanted = Math.round(stats.totalCarbonSaved / 21.77);
    const carsOffRoad = Math.round(stats.totalCarbonSaved / 4600);
    const homesEnergyEquivalent = Math.round(stats.totalCarbonSaved / 6000); // Average home emits 6 tons CO2/year

    res.status(200).json({
      message: 'Environmental impact retrieved successfully',
      globalImpact: {
        ...stats,
        treesPlanted,
        carsOffRoad,
        homesEnergyEquivalent
      },
      lastUpdated: new Date()
    });

  } catch (error) {
    console.error('Error getting environmental impact:', error);
    res.status(500).json({ message: 'Failed to get environmental impact', error: error.message });
  }
});

// Helper function to check and award achievements
async function checkAndAwardAchievements(userId, carbonFootprint) {
  try {
    // Get user's total stats
    const userStats = await CarbonFootprint.aggregate([
      {
        $match: { userId: userId, isCompleted: true }
      },
      {
        $group: {
          _id: null,
          totalDistance: { $sum: '$tripDetails.distance' },
          totalCarbonSaved: { $sum: '$carbonMetrics.totalCarbonSaved' },
          totalCalories: { $sum: '$healthMetrics.totalCaloriesBurned' },
          tripCount: { $sum: 1 }
        }
      }
    ]);

    if (userStats.length === 0) return;

    const stats = userStats[0];
    const achievements = [];

    // Distance milestones
    if (stats.totalDistance >= 1000 && !await hasAchievement(userId, 'distance', 1000)) {
      achievements.push({
        type: 'distance',
        value: 1000,
        description: 'Cycled 1000km total distance!'
      });
    }

    // Carbon saved milestones
    if (stats.totalCarbonSaved >= 100 && !await hasAchievement(userId, 'carbon_saved', 100)) {
      achievements.push({
        type: 'carbon_saved',
        value: 100,
        description: 'Saved 100kg of CO2 emissions!'
      });
    }

    // Calories burned milestones
    if (stats.totalCalories >= 50000 && !await hasAchievement(userId, 'calories_burned', 50000)) {
      achievements.push({
        type: 'calories_burned',
        value: 50000,
        description: 'Burned 50,000 calories cycling!'
      });
    }

    // Add achievements to the current trip
    if (achievements.length > 0) {
      carbonFootprint.achievements = achievements;
      await carbonFootprint.save();
    }

  } catch (error) {
    console.error('Error checking achievements:', error);
  }
}

// Helper function to check if user already has an achievement
async function hasAchievement(userId, type, value) {
  const existing = await CarbonFootprint.findOne({
    userId: userId,
    'achievements.type': type,
    'achievements.value': value
  });
  return !!existing;
}

// Helper function to generate insights
function generateInsights(stats) {
  const insights = [];

  if (stats.totalCarbonSaved > 0) {
    insights.push(`You've saved ${stats.totalCarbonSaved.toFixed(1)}kg of CO2 - equivalent to planting ${Math.round(stats.totalCarbonSaved / 21.77)} trees!`);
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