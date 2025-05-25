import express from 'express';

import { getUserDetails, editUserDetails, updateProfilePicturAndCover, getUserStats } from '../../controllers/user.controller.js'
import { getBpmDataInFirebase } from '../../controllers/health.controller.js';

const router = express.Router();

router.get('/user-details', getUserDetails);

router.patch('/edit-details', editUserDetails);

router.patch('/change-profile-and-cover', updateProfilePicturAndCover);

router.get('/stats', getUserStats);

// MARK: Health Data

router.get('/health/bpm-readings',getBpmDataInFirebase)

export default router;