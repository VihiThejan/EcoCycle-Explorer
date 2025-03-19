import express from 'express';
import { 
  reportRoadCondition, 
  getRoadSegmentsAlongRoute,
  getNearbyRoadConditions,
  // New point-based endpoints
  reportPointCondition,
  getNearbyPointConditions,
  getRoutePointConditions
} from '../../controllers/roadSegment.controller.js';
import validateToken from '../../middleware/validateTokenHandler.js';
import axios from 'axios';

const router = express.Router();

// Protected routes (require authentication)
router.post('/report', validateToken, reportRoadCondition);
router.post('/route-segments', validateToken, getRoadSegmentsAlongRoute);

// New point-based routes
router.post('/report-point', validateToken, reportPointCondition);
router.get('/nearby-points', getNearbyPointConditions);
router.post('/route-points', validateToken, getRoutePointConditions);

// Public route
router.get('/nearby', getNearbyRoadConditions);
// Add a navigation-specific route
router.get('/navigation-conditions', getNearbyPointConditions);

// Add ML service status check
router.get('/ml-status', (req, res) => {
  res.status(200).json({
    available: global.mlServiceAvailable || false,
    message: global.mlServiceAvailable 
      ? 'ML service is operational' 
      : 'ML service is not available'
  });
});

// Add direct ML prediction endpoint
router.post('/predict', async (req, res) => {
  try {
    if (!global.mlServiceAvailable) {
      return res.status(503).json({ 
        message: 'ML service is not available',
        fallback_prediction: 'smooth_asphalt'
      });
    }
    
    const response = await axios.post(`${global.ML_SERVICE_URL}/predict`, req.body);
    res.status(200).json(response.data);
  } catch (error) {
    console.error('Error getting ML prediction:', error.message);
    res.status(500).json({ 
      message: 'Failed to get ML prediction',
      fallback_prediction: 'smooth_asphalt'
    });
  }
});

export default router;
