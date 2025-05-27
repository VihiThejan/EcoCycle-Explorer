import express from 'express';


import { submitFeedback } from '../controllers/feedback.controller.js';

const router = express.Router();

router.post('/', submitFeedback);

// Export the router as default
export default router;