// routes/cyclingRouteRoutes.js
import express from 'express';
import {
  getAllCyclingRoutes,
  getCyclingRouteById,
  createCyclingRoute,
  updateCyclingRoute,
  deleteCyclingRoute
} from '../../controllers/cyclingRouteController.js';
import {recommendRoutesML} from '../../controllers/mlController.js';

const router = express.Router();

// Get all cycling routes
router.get('/', getAllCyclingRoutes);

// Get a single cycling route
router.get('/:id', getCyclingRouteById);

// Create a new cycling route
router.post('/', createCyclingRoute);

// Update a cycling route
router.put('/:id', updateCyclingRoute);

// Delete a cycling route
router.delete('/:id', deleteCyclingRoute);

// Recommend routes using ML
router.post('/recommend-routes/ml-based', recommendRoutesML);

export default router;