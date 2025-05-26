import express from 'express';
import { 
  uploadSingleImage, 
  uploadMultipleImages, 
  uploadToCloudinary, 
  uploadMultipleToCloudinary,
  deleteFromCloudinary 
} from '../../controllers/upload.controller.js';
import validateToken from '../../middleware/validateTokenHandler.js';

const router = express.Router();

// All upload routes require authentication
router.use(validateToken);

// Single image upload
router.post('/single', uploadSingleImage, uploadToCloudinary);

// Multiple images upload
router.post('/multiple', uploadMultipleImages, uploadMultipleToCloudinary);

// Delete image
router.delete('/delete', deleteFromCloudinary);

export default router;