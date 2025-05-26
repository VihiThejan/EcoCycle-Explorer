import express from 'express';
import {
  createRide,
  completeRide,
  getUserRides,
  getRideById
} from '../../controllers/ride.controller.js';
import validateToken from '../../middleware/validateTokenHandler.js';

const router = express.Router();

// Protected routes (require authentication)
router.post('/', validateToken, createRide);
router.put('/:rideId/complete', validateToken, completeRide);
router.get('/user/:userId', validateToken, getUserRides);
router.get('/:rideId', validateToken, getRideById);

export default router;