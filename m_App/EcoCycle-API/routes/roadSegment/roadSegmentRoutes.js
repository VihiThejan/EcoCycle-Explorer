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


export default router;
