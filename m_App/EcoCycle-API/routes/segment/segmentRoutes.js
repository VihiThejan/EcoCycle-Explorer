import express from 'express';
import {
  createSegment,
  getSegmentsByRide,
  getSegmentsByUser,
  getUserSegmentStats
} from '../../controllers/segment.controller.js';
import validateToken from '../../middleware/validateTokenHandler.js';

const router = express.Router();

// Protected routes (require authentication)
router.post('/', validateToken, createSegment);
router.get('/ride/:rideId', validateToken, getSegmentsByRide);
router.get('/user/:userId', validateToken, getSegmentsByUser);
router.get('/stats/:userId', validateToken, getUserSegmentStats);

export default router;