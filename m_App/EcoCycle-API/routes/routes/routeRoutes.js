// routes/routeRoutes.js
import express from 'express';
import { recommendRoutes } from '../../controllers/routeController.js';

const router = express.Router();

// Define the API endpoint
router.post('/recommend-routes', recommendRoutes);

export default router;