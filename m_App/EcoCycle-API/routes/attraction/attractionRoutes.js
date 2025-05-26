import express from 'express';
import {
  getAllAttractions,
  getPublishedAttractions,
  createAttraction,
  getAttractionById,
  updateAttraction,
  deleteAttraction,
  togglePublishStatus,
  getAttractionStats
} from '../../controllers/attraction.controller.js';
import validateToken from '../../middleware/validateTokenHandler.js';

const router = express.Router();

// Public routes (for mobile app)
router.get('/mobile', getPublishedAttractions);

// Protected routes (for admin)
router.use(validateToken); // All routes below require authentication

router.get('/stats', getAttractionStats);
router.get('/', getAllAttractions);
router.post('/', createAttraction);
router.get('/:id', getAttractionById);
router.put('/:id', updateAttraction);
router.delete('/:id', deleteAttraction);
router.patch('/:id/publish', togglePublishStatus);

export default router;