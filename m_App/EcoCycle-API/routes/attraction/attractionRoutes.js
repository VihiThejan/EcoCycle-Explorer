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

// Public routes (for mobile app) - No authentication required
router.get('/mobile', getPublishedAttractions);
router.get('/mobile/featured', async (req, res, next) => {
  req.query.featured = 'true';
  next();
}, getPublishedAttractions);
router.get('/mobile/trending', async (req, res, next) => {
  req.query.trending = 'true';
  next();
}, getPublishedAttractions);
router.get('/mobile/category/:category', async (req, res, next) => {
  req.query.category = req.params.category;
  next();
}, getPublishedAttractions);

// Enhanced nearby attractions with filters
router.get('/mobile/nearby', async (req, res, next) => {
  req.query.enhanced = 'true';
  next();
}, getPublishedAttractions);

// Search attractions
router.get('/mobile/search', async (req, res, next) => {
  req.query.search = 'true';
  next();
}, getPublishedAttractions);

// Get attractions by multiple categories
router.post('/mobile/categories', async (req, res, next) => {
  req.body.categories = req.body.categories;
  next();
}, getPublishedAttractions);

// Protected routes (for admin) - Authentication required
router.use(validateToken);

router.get('/stats', getAttractionStats);
router.get('/', getAllAttractions);
router.post('/', createAttraction);
router.get('/:id', getAttractionById);
router.put('/:id', updateAttraction);
router.delete('/:id', deleteAttraction);
router.patch('/:id/publish', togglePublishStatus);

export default router;