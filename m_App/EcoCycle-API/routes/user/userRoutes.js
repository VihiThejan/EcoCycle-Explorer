import express from 'express';

import { getUserDetails, editUserDetails, updateProfilePicturAndCover } from '../../controllers/user.controller.js'

const router = express.Router();

router.get('/user-details', getUserDetails);

router.patch('/edit-details', editUserDetails);

router.patch('/change-profile-and-cover', updateProfilePicturAndCover);

export default router;