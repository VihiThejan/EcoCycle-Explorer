import express from 'express';
import {
  createSegment,
  getSegmentsByRide,
  getSegmentsByUser,
  getUserSegmentStats,
  updateSegmentPrediction,
  batchPredictSegments,
  getUnpredictedSegments,
  testMLPrediction
} from '../../controllers/segment.controller.js';
import validateToken from '../../middleware/validateTokenHandler.js';

const router = express.Router();

// Protected routes (require authentication)
router.post('/', validateToken, createSegment);
router.get('/ride/:rideId', validateToken, getSegmentsByRide);
router.get('/user/:userId', validateToken, getSegmentsByUser);
router.get('/stats/:userId', validateToken, getUserSegmentStats);

// New ML prediction routes
router.put('/:segmentId/prediction', validateToken, updateSegmentPrediction);
router.post('/batch-predict', validateToken, batchPredictSegments);
router.get('/unpredicted', validateToken, getUnpredictedSegments);

// Add test route
router.post('/:segmentId/test-prediction', validateToken, testMLPrediction);

export default router;