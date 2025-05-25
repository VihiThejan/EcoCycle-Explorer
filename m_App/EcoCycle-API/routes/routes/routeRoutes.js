// routes/routeRoutes.js
import express from 'express';
import { recommendRoutes } from '../../controllers/routeController.js';
import {recommendRoutesML} from '../../controllers/mlController.js';

const router = express.Router();

// Define the API endpoint
router.post('/recommend-routes', recommendRoutes);
router.post('/recommend-routes/ml-based', recommendRoutesML);

export default router;