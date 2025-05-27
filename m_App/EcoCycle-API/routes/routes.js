import express from 'express';
import roadSegmentRoutes from './roadSegment/roadSegmentRoutes.js';

// Routes
import authController from './auth/authRoutes.js';
import userController from './user/userRoutes.js';
import staffController from './staff/StaffRoutes.js';
import routeRoutes from './routes/routeRoutes.js';
import cyclingRouteRoutes from './routes/cyclingRouteRoutes.js';
import attractionRoutes from './attraction/attractionRoutes.js';
import uploadRoutes from './upload/uploadRoutes.js';
import segmentRoutes from './segment/segmentRoutes.js';
import rideRoutes from './ride/rideRoutes.js';



// Middleware Validation
import validateToken from '../middleware/validateTokenHandler.js';
import { getBpmDataInFirebase2 } from '../controllers/health.controller.js';
import carbonFootprintRoutes from './carbonFootprint/carbonFootprintRoutes.js';


const app = express.Router();

app.use('/public/get-health-data', getBpmDataInFirebase2);
app.use('/auth', authController);
app.use('/user', validateToken, userController);
app.use('/staff', validateToken, staffController);
app.use('/road-segments', roadSegmentRoutes);
app.use('/navigation', roadSegmentRoutes);
app.use('/segments', segmentRoutes);
app.use('/rides', rideRoutes);

app.use('/route', routeRoutes);
app.use('/cycling-routes', cyclingRouteRoutes);
app.use('/carbon-footprint', validateToken, carbonFootprintRoutes);

app.use('/attractions', attractionRoutes);
app.use('/upload', uploadRoutes);

app.use('/carbon-footprint', validateToken, carbonFootprintRoutes);


export default app;
