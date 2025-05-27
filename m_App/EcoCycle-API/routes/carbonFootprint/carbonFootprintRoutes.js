import express from 'express';
import { 
  calculateCarbonFootprint, 
  getUserCarbonStats, 
  getCarbonLeaderboard, 
  getEnvironmentalImpact 
} from '../../controllers/carbonFootprintController.js';

const router = express.Router();

// Calculate carbon footprint for a completed trip
router.post('/calculate', calculateCarbonFootprint);

// Get user's carbon footprint statistics
router.get('/user-stats', getUserCarbonStats);

// Get carbon footprint leaderboard
router.get('/leaderboard', getCarbonLeaderboard);

// Get overall environmental impact
router.get('/environmental-impact', getEnvironmentalImpact);

export default router;