import express from 'express';
import { generateTokenHandler, registerUserHandler, sendOtpForVerification, resendOtpForVerification } from '../../controllers/auth.controller.js'
import { 
  signUp, 
  signIn, 
  checkSuperAdminExists, 
  createSuperAdmin 
} from '../../controllers/staff.controller.js';
import validateToken from '../../middleware/validateTokenHandler.js';

const router = express.Router();

router.post('/token', generateTokenHandler);
router.post('/login', generateTokenHandler);
router.post('/register', registerUserHandler); 
router.post('/verify-otp', sendOtpForVerification);
router.post('/resend-otp', resendOtpForVerification);
router.post('/staffregister', signUp);
router.post('/stafflogin', signIn);

// Superadmin routes
router.get('/check-superadmin', checkSuperAdminExists);
router.post('/create-superadmin', createSuperAdmin);

// Add a token validation route
router.post('/validate-token', validateToken, (req, res) => {
  res.status(200).json({ 
    valid: true, 
    userId: req.user.id,
    message: 'Token is valid'
  });
});

export default router;
