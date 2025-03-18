import express from 'express';
import * as locationController from '../controllers/locationController.js';

const router = express.Router();

router.get('/', locationController.getAllLocations);
router.post('/', locationController.addLocation);

export default router;