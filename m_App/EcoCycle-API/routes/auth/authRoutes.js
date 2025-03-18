import express from 'express';
import { generateTokenHandler, registerUserHandler, sendOtpForVerification, resendOtpForVerification } from '../../controllers/auth.controller.js'
import { signUp, signIn } from '../../controllers/staff.controller.js';
import validateToken from '../../middleware/validateTokenHandler.js';

const router = express.Router();

// User authentication routes
router.post('/login', generateTokenHandler);
router.post('/register', registerUserHandler); 
router.post('/verify-otp', sendOtpForVerification);
router.post('/resend-otp', resendOtpForVerification);

// Staff authentication routes
router.post('/staffregister', signUp);
router.post('/stafflogin', signIn);

// Token validation route - still needed for API calls after login
router.post('/validate-token', validateToken, (req, res) => {
  res.status(200).json({ 
    valid: true, 
    userId: req.user.id,
    message: 'Token is valid'
  });
});

export default router;
